"""The data schema, written down once. The browser's TypeScript types are generated from these
models through the API's OpenAPI schema (see frontend/scripts/gen-api.mjs).

Map layout (roads, greenery, movers, traffic) is kept as loose JSON objects, because it is always
loaded and saved whole. Buildings, templates, phases and POs are checked field by field.
Unknown fields are kept, so a newer front end doesn't lose data on an older server.
"""
from __future__ import annotations

from typing import Any, Literal, Optional, Union

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .migrate import MAP_SCHEMA, migrate_map


# Numbers keep their JSON form: 4 stays 4, 2.5 stays 2.5.
Num = Union[int, float]


class Loose(BaseModel):
    model_config = ConfigDict(extra="allow")


class Link(Loose):
    id: str
    label: str = ""
    url: str = ""


class Stage(Loose):
    id: str
    name: str = ""


class Step(Loose):
    id: str
    name: str = ""
    stageId: str = ""
    links: list[Link] = Field(default_factory=list)


class Template(Loose):
    """A construction (SOP) template: one file per template in demosop/."""

    id: str = Field(min_length=1)
    name: str = "Untitled template"
    stages: list[Stage] = Field(default_factory=list)
    steps: list[Step] = Field(default_factory=list)


class Part(Loose):
    id: str
    name: str = ""
    done: list[str] = Field(default_factory=list)


class Milestone(Loose):
    id: str
    name: str = ""
    date: str = ""
    stepId: str = ""
    done: bool = False


class Building(Loose):
    id: str = Field(min_length=1)
    code: str = ""
    name: str = ""
    type: str = "Office"
    x: Num = 200
    y: Num = 200
    w: Num = 120
    d: Num = 90
    floors: Num = 2
    target: str = ""
    owner: str = ""
    blocked: bool = False
    blockNote: str = ""
    bstate: Literal["construction", "built", "operation"] = "built"
    nonIT: bool = False
    phaseIds: list[str] = Field(default_factory=list, description="Every funding phase that pays for this building.")
    templateId: str = ""
    splitDir: Literal["ew", "ns"] = "ew"
    stages: list[Stage] = Field(default_factory=list)
    steps: list[Step] = Field(default_factory=list)
    parts: list[Part] = Field(default_factory=list)
    milestones: list[Milestone] = Field(default_factory=list)
    logos: list[dict[str, Any]] = Field(default_factory=list)
    updatedAt: str = ""


class Tranche(Loose):
    id: str
    months: Num = 12
    amount: Num = Field(default=0, ge=0)
    received: bool = False
    gateStepId: str = ""


class Phase(Loose):
    """A funding phase: the money, paid in tranches, for one or more buildings."""

    id: str = Field(min_length=1)
    name: str = "Untitled phase"
    leadId: str = ""
    tranches: list[Tranche] = Field(default_factory=list)


class PoBuilding(BaseModel):
    id: str
    share: Optional[Num] = Field(default=None, ge=0, le=100, description="Percent of the PO for this building. null = an even split of what the given shares leave.")


class PurchaseOrder(Loose):
    """A PO is paid by one funding phase and serves one or more buildings."""

    id: str = Field(min_length=1)
    ref: str = ""
    desc: str = ""
    amount: Num = Field(default=0, ge=0)
    paid: Num = Field(default=0, ge=0)
    source: str = ""
    owner: str = ""
    supplier: str = ""
    notes: str = ""
    phaseId: str = ""
    buildings: list[PoBuilding] = Field(default_factory=list)


class LayoutItem(Loose):
    id: str


class CampusMap(Loose):
    """One map: one file per map in demomap/."""

    schemaVersion: int = MAP_SCHEMA
    id: str = Field(min_length=1)
    name: str = "Untitled map"
    mapW: Num = 1400
    mapD: Num = 900
    buildings: list[Building] = Field(default_factory=list)
    roads: list[LayoutItem] = Field(default_factory=list)
    greens: list[LayoutItem] = Field(default_factory=list)
    skybridges: list[LayoutItem] = Field(default_factory=list)
    movers: list[LayoutItem] = Field(default_factory=list)
    phases: list[Phase] = Field(default_factory=list)
    pos: list[PurchaseOrder] = Field(default_factory=list)
    traffic: Optional[dict[str, Any]] = None
    createdBy: str = ""
    updatedBy: str = ""
    updatedAt: str = ""

    @model_validator(mode="before")
    @classmethod
    def _migrate(cls, data: Any) -> Any:
        return migrate_map(data) if isinstance(data, dict) else data

    @model_validator(mode="after")
    def _links(self) -> "CampusMap":
        """Drop links to phases and buildings that aren't on this map."""
        phases = {p.id for p in self.phases}
        buildings = {b.id for b in self.buildings}
        for b in self.buildings:
            seen: set[str] = set()
            b.phaseIds = [p for p in b.phaseIds if p in phases and not (p in seen or seen.add(p))]
        for p in self.phases:
            lead = next((b for b in self.buildings if b.id == p.leadId), None)
            if lead is None or p.id not in lead.phaseIds:
                p.leadId = ""
        for o in self.pos:
            if o.phaseId not in phases:
                o.phaseId = ""
            seen = set()
            o.buildings = [x for x in o.buildings if x.id in buildings and not (x.id in seen or seen.add(x.id))]
        return self


class AppData(Loose):
    """Everything: the same JSON as the page's Export / Import."""

    sample: bool = False
    updatedAt: str = ""
    activeMapId: Optional[str] = None
    templates: list[Template] = Field(default_factory=list)
    maps: list[CampusMap] = Field(default_factory=list)


class LogoItem(BaseModel):
    file: str
    name: str
    url: str


class ChangeEntry(BaseModel):
    """One saved change. before / after hold the whole map or template, so any change can be undone."""

    id: str
    at: str
    user: str
    action: Literal["create", "update", "delete", "undo", "import"]
    kind: Literal["map", "template", "logo"]
    key: str
    name: str = ""
    file: str = ""
    undoOf: str = ""


class ChangeDetail(ChangeEntry):
    before: Optional[dict[str, Any]] = None
    after: Optional[dict[str, Any]] = None


class Health(BaseModel):
    ok: bool
    storage: Literal["folders"]
    user: str
    version: str


class SaveResult(BaseModel):
    ok: bool
    change: Optional[ChangeEntry] = None


class ImportResult(BaseModel):
    maps: int
    templates: int
    changes: list[ChangeEntry]
