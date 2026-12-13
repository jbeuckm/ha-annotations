"""The brand icon Home Assistant shows for the integration (Settings →
Updates, Devices & services): custom_components/<domain>/brand/icon.png,
served by HA's brands integration since 2026.3."""

from __future__ import annotations

import struct
from pathlib import Path

BRAND = Path(__file__).parent.parent / "custom_components" / "annotations" / "brand"


def _png_size(path: Path) -> tuple[int, int]:
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    assert data[12:16] == b"IHDR"
    return struct.unpack(">II", data[16:24])


def it_ships_a_square_icon_at_both_sizes():
    assert _png_size(BRAND / "icon.png") == (256, 256)
    assert _png_size(BRAND / "icon@2x.png") == (512, 512)
