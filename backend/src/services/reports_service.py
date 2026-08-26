import uuid
from datetime import date, datetime, time, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.ticket import Ticket
from src.models.user import User

ALL_STATUSES = ("open", "in_progress", "resolved", "closed")

_LEFT_OPEN_AT_SQL = text(
    """
    SELECT DISTINCT ON (ticket_id) ticket_id, created_at
    FROM ticket_events
    WHERE event_type = 'status_changed' AND description LIKE '%to in_progress.'
    ORDER BY ticket_id, created_at ASC
    """
)

_RESOLVED_OR_CLOSED_AT_SQL = text(
    """
    SELECT DISTINCT ON (ticket_id) ticket_id, created_at
    FROM ticket_events
    WHERE event_type = 'status_changed'
      AND (description LIKE '%to resolved.' OR description LIKE '%to closed.')
    ORDER BY ticket_id, created_at DESC
    """
)


async def _left_open_at_map(session: AsyncSession) -> dict[uuid.UUID, datetime]:
    result = await session.execute(_LEFT_OPEN_AT_SQL)
    return {row[0]: row[1] for row in result.fetchall()}


async def _resolved_or_closed_at_map(session: AsyncSession) -> dict[uuid.UUID, datetime]:
    result = await session.execute(_RESOLVED_OR_CLOSED_AT_SQL)
    return {row[0]: row[1] for row in result.fetchall()}


def parse_period(from_: date | None, to_: date | None) -> tuple[datetime, datetime]:
    today = datetime.now(timezone.utc).date()
    to_date = to_ or today
    from_date = from_ or (to_date - timedelta(days=30))
    if from_date > to_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="'from' date must not be after 'to' date.",
        )
    from_dt = datetime.combine(from_date, time.min, tzinfo=timezone.utc)
    to_dt = datetime.combine(to_date, time.max, tzinfo=timezone.utc)
    return from_dt, to_dt


def _pct(met: int, breached: int) -> float | None:
    total = met + breached
    return round(met / total * 100, 2) if total else None


def _avg(minutes: list[float]) -> float | None:
    return round(sum(minutes) / len(minutes), 2) if minutes else None


def _apply_org_filters(
    stmt,
    department_id: uuid.UUID | None,
    branch_id: uuid.UUID | None,
):
    if department_id:
        stmt = stmt.where(Ticket.department_id == department_id)
    if branch_id:
        stmt = stmt.where(Ticket.branch_id == branch_id)
    return stmt


async def ticket_volume(
    session: AsyncSession,
    from_dt: datetime,
    to_dt: datetime,
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
) -> dict:
    stmt = (
        select(Ticket)
        .options(selectinload(Ticket.category), selectinload(Ticket.priority))
        .where(Ticket.created_at >= from_dt, Ticket.created_at <= to_dt)
    )
    stmt = _apply_org_filters(stmt, department_id, branch_id)
    result = await session.execute(stmt)
    tickets = list(result.scalars().all())

    by_status = {s: 0 for s in ALL_STATUSES}
    by_category: dict[uuid.UUID, dict] = {}
    by_priority: dict[uuid.UUID, dict] = {}
    for ticket in tickets:
        by_status[ticket.status] = by_status.get(ticket.status, 0) + 1

        cat = by_category.setdefault(
            ticket.category_id,
            {"category_id": ticket.category_id, "name": ticket.category.name, "count": 0},
        )
        cat["count"] += 1

        pri = by_priority.setdefault(
            ticket.priority_id,
            {"priority_id": ticket.priority_id, "name": ticket.priority.name, "count": 0},
        )
        pri["count"] += 1

    return {
        "total": len(tickets),
        "by_status": by_status,
        "by_category": list(by_category.values()),
        "by_priority": list(by_priority.values()),
    }


async def sla_performance(
    session: AsyncSession,
    from_dt: datetime,
    to_dt: datetime,
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
) -> dict:
    left_open = await _left_open_at_map(session)
    resolved = await _resolved_or_closed_at_map(session)

    stmt = select(Ticket).where(Ticket.created_at >= from_dt, Ticket.created_at <= to_dt)
    stmt = _apply_org_filters(stmt, department_id, branch_id)
    result = await session.execute(stmt)
    tickets = list(result.scalars().all())
    now = datetime.now(timezone.utc)

    resp_met = resp_breached = resp_undetermined = 0
    resp_met_minutes: list[float] = []
    res_met = res_breached = res_undetermined = 0
    res_met_minutes: list[float] = []

    for ticket in tickets:
        # Tickets with no recorded due time (e.g. seeded directly, bypassing SLA calculation)
        # can never be judged met or breached — undetermined by definition.
        if ticket.response_due_at is None:
            resp_undetermined += 1
        else:
            left_open_at = left_open.get(ticket.id)
            if left_open_at is not None and left_open_at <= ticket.response_due_at:
                resp_met += 1
                resp_met_minutes.append((left_open_at - ticket.created_at).total_seconds() / 60)
            elif left_open_at is not None and left_open_at > ticket.response_due_at:
                resp_breached += 1
            elif left_open_at is None and now > ticket.response_due_at:
                resp_breached += 1
            else:
                resp_undetermined += 1

        if ticket.resolution_due_at is None:
            res_undetermined += 1
        else:
            resolved_at = resolved.get(ticket.id)
            if resolved_at is not None and resolved_at <= ticket.resolution_due_at:
                res_met += 1
                res_met_minutes.append((resolved_at - ticket.created_at).total_seconds() / 60)
            elif resolved_at is not None and resolved_at > ticket.resolution_due_at:
                res_breached += 1
            elif resolved_at is None and now > ticket.resolution_due_at:
                res_breached += 1
            else:
                res_undetermined += 1

    return {
        "response": {
            "met": resp_met,
            "breached": resp_breached,
            "undetermined": resp_undetermined,
            "met_pct": _pct(resp_met, resp_breached),
            "avg_minutes": _avg(resp_met_minutes),
        },
        "resolution": {
            "met": res_met,
            "breached": res_breached,
            "undetermined": res_undetermined,
            "met_pct": _pct(res_met, res_breached),
            "avg_minutes": _avg(res_met_minutes),
        },
    }


async def agent_performance(
    session: AsyncSession,
    from_dt: datetime,
    to_dt: datetime,
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
) -> dict:
    resolved = await _resolved_or_closed_at_map(session)

    users_result = await session.execute(select(User))
    users = list(users_result.scalars().all())

    tickets_stmt = _apply_org_filters(select(Ticket), department_id, branch_id)
    tickets_result = await session.execute(tickets_stmt)
    all_tickets = list(tickets_result.scalars().all())

    assigned_agent_ids = {t.assignee_id for t in all_tickets if t.assignee_id}

    agents_out = []
    for user in users:
        if user.id not in assigned_agent_ids:
            continue

        closed_in_period = [
            t
            for t in all_tickets
            if t.assignee_id == user.id
            and t.status == "closed"
            and resolved.get(t.id) is not None
            and from_dt <= resolved[t.id] <= to_dt
        ]
        tickets_closed = len(closed_in_period)

        if tickets_closed:
            handle_times = [
                (resolved[t.id] - t.created_at).total_seconds() / 60 for t in closed_in_period
            ]
            avg_handle_time_minutes = round(sum(handle_times) / len(handle_times), 2)

            judged = [t for t in closed_in_period if t.resolution_due_at is not None]
            if judged:
                met = sum(1 for t in judged if resolved[t.id] <= t.resolution_due_at)
                sla_compliance_pct = round(met / len(judged) * 100, 2)
            else:
                sla_compliance_pct = None
        else:
            avg_handle_time_minutes = None
            sla_compliance_pct = None

        agents_out.append(
            {
                "agent_id": user.id,
                "agent_name": user.full_name,
                "is_active": user.is_active,
                "tickets_closed": tickets_closed,
                "avg_handle_time_minutes": avg_handle_time_minutes,
                "sla_compliance_pct": sla_compliance_pct,
            }
        )

    return {"agents": agents_out}


async def csat_report(
    session: AsyncSession,
    from_dt: datetime,
    to_dt: datetime,
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
) -> dict:
    ratings_stmt = select(Ticket.csat_rating).where(
        Ticket.csat_submitted_at.isnot(None),
        Ticket.csat_submitted_at >= from_dt,
        Ticket.csat_submitted_at <= to_dt,
    )
    ratings_stmt = _apply_org_filters(ratings_stmt, department_id, branch_id)
    result = await session.execute(ratings_stmt)
    ratings = [row[0] for row in result.fetchall()]
    total = len(ratings)
    average_rating = round(sum(ratings) / total, 2) if total else None

    trend_sql = """
            SELECT date_trunc('week', csat_submitted_at) AS period_start,
                   AVG(csat_rating) AS avg_rating, COUNT(*) AS cnt
            FROM tickets
            WHERE csat_submitted_at IS NOT NULL
              AND csat_submitted_at BETWEEN :from_dt AND :to_dt
    """
    trend_params: dict = {"from_dt": from_dt, "to_dt": to_dt}
    if department_id:
        trend_sql += " AND department_id = :department_id"
        trend_params["department_id"] = department_id
    if branch_id:
        trend_sql += " AND branch_id = :branch_id"
        trend_params["branch_id"] = branch_id
    trend_sql += " GROUP BY period_start ORDER BY period_start"

    trend_result = await session.execute(text(trend_sql), trend_params)
    trend = [
        {
            "period_label": row[0].date().isoformat(),
            "average_rating": round(float(row[1]), 2),
            "count": row[2],
        }
        for row in trend_result.fetchall()
    ]

    return {"average_rating": average_rating, "total_ratings": total, "trend": trend}
