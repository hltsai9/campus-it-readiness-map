import json
from pathlib import Path

from fastapi.testclient import TestClient


def test_health_names_the_owner(client: TestClient) -> None:
    r = client.get("/api/health").json()
    assert r == {"ok": True, "storage": "folders", "user": "tester", "version": r["version"]}


def test_state_has_every_demo_map_and_template(client: TestClient, data_dir: Path) -> None:
    s = client.get("/api/state").json()
    files = json.loads((data_dir / "demomap" / "index.json").read_text())
    assert len(s["maps"]) == len(files)
    assert {t["id"] for t in s["templates"]} >= {"t-dc", "t-fab"}
    assert all(m["schemaVersion"] == 2 for m in s["maps"])


def test_saving_a_map_writes_its_own_file_and_logs_it(client: TestClient, data_dir: Path) -> None:
    m = client.get("/api/maps/m1").json()
    m["buildings"][0]["name"] = "Renamed by test"
    r = client.put("/api/maps/m1", json=m).json()
    assert r["change"]["action"] == "update" and r["change"]["user"] == "tester"
    disk = json.loads((data_dir / "demomap" / "main-campus.json").read_text())
    assert disk["buildings"][0]["name"] == "Renamed by test"
    assert disk["updatedBy"] == "tester" and disk["createdBy"] == "tester"
    assert "templates" not in disk
    # Saving the same content again records nothing
    again = client.put("/api/maps/m1", json=client.get("/api/maps/m1").json()).json()
    assert again["change"] is None


def test_quick_repeat_saves_merge_into_one_change(client: TestClient) -> None:
    m = client.get("/api/maps/m1").json()
    for i in range(3):
        m["buildings"][0]["floors"] = 10 + i
        client.put("/api/maps/m1", json=m)
    ch = client.get("/api/changes", params={"key": "m1"}).json()
    assert len(ch) == 1
    detail = client.get(f"/api/changes/{ch[0]['id']}").json()
    assert detail["before"]["buildings"][0]["floors"] == 4
    assert detail["after"]["buildings"][0]["floors"] == 12


def test_undo_puts_the_map_back(client: TestClient) -> None:
    m = client.get("/api/maps/m1").json()
    old = m["buildings"][0]["name"]
    m["buildings"][0]["name"] = "Oops"
    cid = client.put("/api/maps/m1", json=m).json()["change"]["id"]
    u = client.post(f"/api/changes/{cid}/undo").json()
    assert u["action"] == "undo" and u["undoOf"] == cid
    assert client.get("/api/maps/m1").json()["buildings"][0]["name"] == old


def test_new_map_gets_a_file_and_an_index_entry_and_delete_can_be_undone(client: TestClient, data_dir: Path) -> None:
    new = {"id": "m-north", "name": "North campus", "buildings": [], "phases": [], "pos": []}
    r = client.put("/api/maps/m-north", json=new).json()
    assert r["change"]["action"] == "create"
    idx = json.loads((data_dir / "demomap" / "index.json").read_text())
    assert "north-campus.json" in idx
    d = client.delete("/api/maps/m-north").json()["change"]
    assert not (data_dir / "demomap" / "north-campus.json").exists()
    assert "north-campus.json" not in json.loads((data_dir / "demomap" / "index.json").read_text())
    client.post(f"/api/changes/{d['id']}/undo")
    assert client.get("/api/maps/m-north").json()["name"] == "North campus"
    assert "north-campus.json" in json.loads((data_dir / "demomap" / "index.json").read_text())


def test_bad_data_is_refused(client: TestClient) -> None:
    m = client.get("/api/maps/m1").json()
    m["pos"] = [{"id": "x", "amount": -5}]
    assert client.put("/api/maps/m1", json=m).status_code == 422
    m["pos"] = [{"id": "x", "amount": 5, "buildings": [{"id": "b1", "share": 140}]}]
    assert client.put("/api/maps/m1", json=m).status_code == 422
    m["pos"] = []
    assert client.put("/api/maps/other", json=m).status_code == 400


def test_templates_save_to_demosop(client: TestClient, data_dir: Path) -> None:
    t = client.get("/api/templates/t-dc").json()
    t["name"] = "Data center v2"
    client.put("/api/templates/t-dc", json=t)
    assert json.loads((data_dir / "demosop" / "data-center.json").read_text())["name"] == "Data center v2"


def test_import_adds_browser_maps(client: TestClient) -> None:
    body = {"templates": [], "maps": [{"id": "m-browser", "name": "From my browser", "buildings": [{"id": "b1", "phaseId": "", "budget": {"pos": []}}]}]}
    r = client.post("/api/import", json=body).json()
    assert r["maps"] == 1 and r["changes"][0]["action"] == "create"
    assert client.get("/api/maps/m-browser").json()["buildings"][0]["phaseIds"] == []


def test_logo_upload_lands_in_demologo(client: TestClient, data_dir: Path) -> None:
    svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'
    r = client.post("/api/logos", files={"file": ("North Campus.svg", svg, "image/svg+xml")}, data={"name": "North"}).json()
    assert r == {"file": "north-campus.svg", "name": "North", "url": "demologo/north-campus.svg"}
    assert (data_dir / "demologo" / "north-campus.svg").read_bytes() == svg
    assert any(x["file"] == "north-campus.svg" for x in client.get("/api/logos").json())
    assert client.get("/demologo/north-campus.svg").status_code == 200
    bad = client.post("/api/logos", files={"file": ("x.exe", b"MZ", "application/octet-stream")})
    assert bad.status_code == 400


def test_demo_folders_are_served(client: TestClient) -> None:
    assert client.get("/demomap/index.json").status_code == 200
    assert client.get("/demosop/data-center.json").json()["id"] == "t-dc"
