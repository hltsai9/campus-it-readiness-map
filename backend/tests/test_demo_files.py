"""Every file in demomap/ and demosop/ loads and validates, and survives a save unchanged."""
import json

from app.config import REPO_ROOT
from app.migrate import MAP_SCHEMA
from app.models import CampusMap, Template


def _files(folder: str) -> list[str]:
    return json.loads((REPO_ROOT / folder / "index.json").read_text())


def test_every_demo_map_validates_and_round_trips() -> None:
    for f in _files("demomap"):
        raw = json.loads((REPO_ROOT / "demomap" / f).read_text())
        m = CampusMap.model_validate(raw)
        assert m.schemaVersion == MAP_SCHEMA
        assert len(m.buildings) == len(raw["buildings"])
        assert len(m.roads) == len(raw.get("roads", []))
        again = CampusMap.model_validate(m.model_dump(mode="json"))
        assert again.model_dump(mode="json") == m.model_dump(mode="json"), f


def test_every_demo_template_validates() -> None:
    for f in _files("demosop"):
        raw = json.loads((REPO_ROOT / "demosop" / f).read_text())
        t = Template.model_validate(raw)
        assert t.id == raw["id"]
        assert len(t.steps) == len(raw["steps"])


def test_old_pos_move_to_the_building_phase() -> None:
    raw = {
        "id": "m", "name": "Old",
        "phases": [{"id": "ph1", "name": "Phase 1", "leadId": "b1"}],
        "buildings": [
            {"id": "b1", "phaseId": "ph1", "budget": {"pos": [{"id": "po1", "ref": "PO-1", "amount": 100, "paid": 10}]}},
            {"id": "b2", "phaseId": "gone", "budget": {"pos": [{"id": "po2", "ref": "PO-2", "amount": 7}]}},
        ],
    }
    m = CampusMap.model_validate(raw)
    assert [b.phaseIds for b in m.buildings] == [["ph1"], []]
    assert [(o.id, o.phaseId, [(x.id, x.share) for x in o.buildings]) for o in m.pos] == [
        ("po1", "ph1", [("b1", None)]),
        ("po2", "", [("b2", None)]),
    ]
    dumped = m.model_dump(mode="json")
    assert "budget" not in dumped["buildings"][0] and "phaseId" not in dumped["buildings"][0]
    assert m.phases[0].leadId == "b1"


def test_links_to_missing_things_are_dropped() -> None:
    m = CampusMap.model_validate({
        "schemaVersion": 2, "id": "m",
        "phases": [{"id": "ph1"}],
        "buildings": [{"id": "b1", "phaseIds": ["ph1", "ph1", "nope"]}],
        "pos": [{"id": "x", "phaseId": "nope", "buildings": [{"id": "b1", "share": 60}, {"id": "zz"}]}],
    })
    assert m.buildings[0].phaseIds == ["ph1"]
    assert m.pos[0].phaseId == ""
    assert [b.id for b in m.pos[0].buildings] == ["b1"]
