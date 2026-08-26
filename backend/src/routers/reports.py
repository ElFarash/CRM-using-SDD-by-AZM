import uuid
from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.routers.auth import get_current_user
from src.security.permissions import require_permission
from src.schemas.reports import (
    AgentPerformanceReportOut,
    CsatReportOut,
    PeriodOut,
    SlaPerformanceReportOut,
    TicketVolumeReportOut,
)
from src.services import reports_service

router = APIRouter(prefix="/api/reports", tags=["reports"])


def _period_out(from_dt, to_dt) -> PeriodOut:
    return PeriodOut(from_=from_dt.date(), to=to_dt.date())


@router.get("/ticket-volume", response_model=TicketVolumeReportOut)
async def get_ticket_volume(
    from_: date | None = Query(default=None, alias="from"),
    to: date | None = Query(default=None),
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
    _: User = Depends(require_permission("reports:view")),
    db: AsyncSession = Depends(get_db),
) -> TicketVolumeReportOut:
    from_dt, to_dt = reports_service.parse_period(from_, to)
    data = await reports_service.ticket_volume(
        db, from_dt, to_dt, department_id=department_id, branch_id=branch_id
    )
    return TicketVolumeReportOut(period=_period_out(from_dt, to_dt), **data)


@router.get("/sla-performance", response_model=SlaPerformanceReportOut)
async def get_sla_performance(
    from_: date | None = Query(default=None, alias="from"),
    to: date | None = Query(default=None),
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
    _: User = Depends(require_permission("reports:view")),
    db: AsyncSession = Depends(get_db),
) -> SlaPerformanceReportOut:
    from_dt, to_dt = reports_service.parse_period(from_, to)
    data = await reports_service.sla_performance(
        db, from_dt, to_dt, department_id=department_id, branch_id=branch_id
    )
    return SlaPerformanceReportOut(period=_period_out(from_dt, to_dt), **data)


@router.get("/agent-performance", response_model=AgentPerformanceReportOut)
async def get_agent_performance(
    from_: date | None = Query(default=None, alias="from"),
    to: date | None = Query(default=None),
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
    _: User = Depends(require_permission("reports:view")),
    db: AsyncSession = Depends(get_db),
) -> AgentPerformanceReportOut:
    from_dt, to_dt = reports_service.parse_period(from_, to)
    data = await reports_service.agent_performance(
        db, from_dt, to_dt, department_id=department_id, branch_id=branch_id
    )
    return AgentPerformanceReportOut(period=_period_out(from_dt, to_dt), **data)


@router.get("/csat", response_model=CsatReportOut)
async def get_csat_report(
    from_: date | None = Query(default=None, alias="from"),
    to: date | None = Query(default=None),
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
    _: User = Depends(require_permission("reports:view")),
    db: AsyncSession = Depends(get_db),
) -> CsatReportOut:
    from_dt, to_dt = reports_service.parse_period(from_, to)
    data = await reports_service.csat_report(
        db, from_dt, to_dt, department_id=department_id, branch_id=branch_id
    )
    return CsatReportOut(period=_period_out(from_dt, to_dt), **data)
