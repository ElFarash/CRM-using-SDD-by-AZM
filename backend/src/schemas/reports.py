import uuid
from datetime import date

from pydantic import BaseModel, Field

TicketStatus = str


class PeriodOut(BaseModel):
    from_: date = Field(serialization_alias="from")
    to: date

    model_config = {"populate_by_name": True}


class TicketVolumeByCategoryOut(BaseModel):
    category_id: uuid.UUID
    name: str
    count: int


class TicketVolumeByPriorityOut(BaseModel):
    priority_id: uuid.UUID
    name: str
    count: int


class TicketVolumeReportOut(BaseModel):
    period: PeriodOut
    total: int
    by_status: dict[str, int]
    by_category: list[TicketVolumeByCategoryOut]
    by_priority: list[TicketVolumeByPriorityOut]


class SlaBucketOut(BaseModel):
    met: int
    breached: int
    undetermined: int
    met_pct: float | None
    avg_minutes: float | None


class SlaPerformanceReportOut(BaseModel):
    period: PeriodOut
    response: SlaBucketOut
    resolution: SlaBucketOut


class AgentPerformanceRowOut(BaseModel):
    agent_id: uuid.UUID
    agent_name: str
    is_active: bool
    tickets_closed: int
    avg_handle_time_minutes: float | None
    sla_compliance_pct: float | None


class AgentPerformanceReportOut(BaseModel):
    period: PeriodOut
    agents: list[AgentPerformanceRowOut]


class CsatTrendPointOut(BaseModel):
    period_label: str
    average_rating: float
    count: int


class CsatReportOut(BaseModel):
    period: PeriodOut
    average_rating: float | None
    total_ratings: int
    trend: list[CsatTrendPointOut]
