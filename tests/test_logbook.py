from datetime import UTC

from custom_components.annotations.logbook import message

H = 3_600_000


class DescribeLogbookMessage:
    def it_says_what_was_annotated(self):
        data = {
            "action": "create",
            "label": "shower",
            "entity_ids": ["sensor.water", "sensor.gas"],
            "start": 7 * H,
            "end": 7 * H + 15 * 60_000,
        }
        names = {"sensor.water": "Water meter", "sensor.gas": "Gas meter"}
        assert message(data, names, UTC) == (
            "created “shower” on Water meter and Gas meter, 07:00–07:15"
        )

    def it_describes_a_moment_and_a_deletion(self):
        data = {
            "action": "delete",
            "label": "window open",
            "entity_ids": ["sensor.office"],
            "start": 10 * H,
            "end": None,
        }
        assert message(data, {}, UTC) == "deleted “window open” on sensor.office, 10:00"

    def it_leaves_out_changes_without_an_annotation(self):
        assert message({"action": "library"}, {}, UTC) is None
