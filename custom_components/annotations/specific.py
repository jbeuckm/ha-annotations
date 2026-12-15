"""Which meter on an annotation prices it: the most specific one.

An EV charge annotated on the EV charger and on grid import is priced from
the EV charger; a heat-cable note on the cable's power sensor and on House
power from the cable. Pure: no Home Assistant imports.

How specific a meter is comes from the Energy dashboard's preferences (read,
never written):

- **whole house**: a source's meter (grid import, gas, water), its power
  (`stat_rate`) or cost (`stat_cost`), and anything on the same device or
  integrating it (a Riemann sum's `source`);
- **devices** ("Individual devices": `device_consumption` and its gas and
  water lists), each inside the meter its `included_in_stat` names. A
  device with others inside it is a **circuit**, less specific than them;
- anything else (a plug, a sub-meter's power sensor) is a device too,
  unless its name says it is the whole house ("House power", "Home
  consumption", a solar gateway) or a circuit ("Kitchen circuit").

Per energy carrier (electricity, gas, water) one meter counts: a label's
chosen meter ("priced from") when it is on the annotation, else the most
specific, then one with its own price, then the largest.
"""

from __future__ import annotations

import re
from collections.abc import Callable
from typing import Any

HOUSE = "house"
CIRCUIT = "circuit"
DEVICE = "device"

# Device lists in the Energy preferences, by what they meter.
DEVICE_LISTS = {
    "device_consumption": "electricity",
    "device_consumption_gas": "gas",
    "device_consumption_water": "water",
}
_HOUSE_WORDS = re.compile(
    r"(?:^|[^a-z])(house|home|whole|total|main|mains|grid|building|gateway|"
    r"utility|premises)(?:[^a-z]|$)",
    re.IGNORECASE,
)
_CIRCUIT_WORDS = re.compile(
    r"(?:^|[^a-z])(circuit|subpanel|sub-panel|panel|breaker)(?:[^a-z]|$)",
    re.IGNORECASE,
)


def energy_tree(prefs: dict[str, Any] | None) -> dict[str, Any]:
    """{house: the whole-house meters, devices: {stat: {kind, name, parent,
    rate}}} from the Energy preferences."""
    house: set[str] = set()
    for source in (prefs or {}).get("energy_sources") or []:
        flows = [source]
        for key in ("flow_from", "flow_to"):
            if isinstance(source.get(key), list):
                flows += source[key]
        if isinstance(source.get("power_config"), dict):
            flows.append(source["power_config"])
        for flow in flows:
            if not isinstance(flow, dict):
                continue
            for key in (
                "stat_energy_from",
                "stat_energy_to",
                "stat_rate",
                "stat_rate_from",
                "stat_rate_to",
                "stat_cost",
            ):
                value = flow.get(key)
                if isinstance(value, str) and value:
                    house.add(value)
    devices: dict[str, dict[str, Any]] = {}
    for key, kind in DEVICE_LISTS.items():
        for item in (prefs or {}).get(key) or []:
            stat = item.get("stat_consumption") if isinstance(item, dict) else None
            if not isinstance(stat, str) or not stat:
                continue
            devices[stat] = {
                "kind": kind,
                "name": item.get("name"),
                "parent": item.get("included_in_stat"),
                "rate": item.get("stat_rate"),
            }
    return {"house": house, "devices": devices}


def _depth(stat: str, devices: dict[str, dict[str, Any]]) -> int:
    """1 for a device in the whole house, 2 for one inside it, and so on."""
    depth, seen, parent = 1, {stat}, devices[stat].get("parent")
    while parent in devices and parent not in seen:
        seen.add(parent)
        depth += 1
        parent = devices[parent].get("parent")
    return depth


def _linked(
    entity_id: str,
    meter: str,
    attributes: Callable[[str], dict[str, Any]],
    device: Callable[[str], str | None],
) -> bool:
    """The same meter's other sensor: on its device, or integrating it."""
    own = device(entity_id)
    if own and device(meter) == own:
        return True
    return (
        attributes(entity_id).get("source") == meter
        or attributes(meter).get("source") == entity_id
    )


def node_of(
    entity_id: str,
    tree: dict[str, Any],
    attributes: Callable[[str], dict[str, Any]],
    device: Callable[[str], str | None],
) -> tuple[str | None, str | None]:
    """Where an entity is in the Energy preferences: (HOUSE, None),
    (DEVICE, its device's stat), or (None, None) when it isn't there."""
    devices: dict[str, dict[str, Any]] = tree["devices"]
    if entity_id in devices:
        return DEVICE, entity_id
    for stat, item in devices.items():
        if item.get("rate") == entity_id:
            return DEVICE, stat
    if entity_id in tree["house"]:
        return HOUSE, None
    for stat in devices:
        if _linked(entity_id, stat, attributes, device):
            return DEVICE, stat
    for meter in tree["house"]:
        if _linked(entity_id, meter, attributes, device):
            return HOUSE, None
    return None, None


def specificity(
    entity_id: str,
    tree: dict[str, Any],
    attributes: Callable[[str], dict[str, Any]],
    device: Callable[[str], str | None],
    cost_meter: bool = False,
) -> dict[str, Any]:
    """{level: house | circuit | device, depth, configured}: how specific a
    meter is. depth is 0 for the whole house, 1 for something in it, 2 for
    something inside that."""
    if cost_meter:
        return {"level": HOUSE, "depth": 0, "configured": True}
    kind, stat = node_of(entity_id, tree, attributes, device)
    if kind == HOUSE:
        return {"level": HOUSE, "depth": 0, "configured": True}
    devices = tree["devices"]
    if kind == DEVICE and stat is not None:
        inner = any(d.get("parent") == stat for d in devices.values())
        return {
            "level": CIRCUIT if inner else DEVICE,
            "depth": _depth(stat, devices),
            "configured": True,
        }
    name = f"{entity_id.split('.', 1)[-1]} {attributes(entity_id).get('friendly_name') or ''}"
    if _HOUSE_WORDS.search(name.replace("_", " ")):
        return {"level": HOUSE, "depth": 0, "configured": False}
    if _CIRCUIT_WORDS.search(name.replace("_", " ")):
        return {"level": CIRCUIT, "depth": 1, "configured": False}
    return {"level": DEVICE, "depth": 1, "configured": False}


def device_kind(
    entity_id: str,
    tree: dict[str, Any],
    attributes: Callable[[str], dict[str, Any]],
    device: Callable[[str], str | None],
) -> str | None:
    """ "gas" or "water" for an Energy gas or water device's meter: priced at
    that source's price. None otherwise."""
    kind, stat = node_of(entity_id, tree, attributes, device)
    if kind != DEVICE or stat is None:
        return None
    found = tree["devices"][stat]["kind"]
    return found if found in ("gas", "water") else None


def rank(item: dict[str, Any], chosen: str | None = None) -> tuple:
    """Which of a carrier's figures counts, highest first: the label's
    chosen meter; then the most specific (a device inside a circuit before
    the circuit, a device or circuit before the whole house); then one in
    the Energy dashboard; then, in the whole house, a cost meter's, the
    Energy source meter's, one at its own price; then the largest."""
    spec = item.get("specific") or {}
    level = spec.get("level", HOUSE)
    return (
        chosen is not None and item.get("entity_id") == chosen,
        spec.get("depth", 0),
        level == DEVICE,
        bool(spec.get("configured")),
        item.get("via") == "cost_meter" or bool(item.get("cost_meter")),
        bool(item.get("source_meter")),
        not item.get("grid_price"),
        item.get("cost") or item.get("amount") or 0.0,
    )


def pick(items: list[dict[str, Any]], chosen: str | None = None) -> dict[str, Any]:
    """The item that counts (see `rank`)."""
    return max(items, key=lambda i: rank(i, chosen))


def label_meter(
    entity_ids: list[str],
    tree: dict[str, Any],
    attributes: Callable[[str], dict[str, Any]],
    device: Callable[[str], str | None],
    uses: dict[str, int] | None = None,
) -> str | None:
    """A label's meter when left automatic, for the Library: the most
    specific of its meters, then the one most of its annotations are on."""
    if not entity_ids:
        return None
    items = [
        {
            "entity_id": e,
            "specific": specificity(e, tree, attributes, device),
            "amount": (uses or {}).get(e, 0),
        }
        for e in entity_ids
    ]
    return pick(items)["entity_id"]
