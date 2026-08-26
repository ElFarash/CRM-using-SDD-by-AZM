from pydantic import BaseModel

from src.schemas.ticket import TicketOut


class PriorityCount(BaseModel):
    name: str
    count: int


class DashboardResponse(BaseModel):
    tickets: list[TicketOut]
    counts_by_status: dict[str, int]
    counts_by_priority: dict[str, PriorityCount]
