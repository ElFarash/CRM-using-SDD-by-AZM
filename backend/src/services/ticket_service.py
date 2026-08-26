import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.customer import Customer
from src.models.ticket import Ticket
from src.models.ticket_category import TicketCategory
from src.models.ticket_priority import TicketPriority
from src.models.user import User
from src.schemas.ticket import TicketCreate
from src.services import (
    assignment_service,
    audit_service,
    sla_service,
    ticket_event_service,
    webhook_service,
)
from src.services.search_utils import escape_like

_TICKET_LOAD_OPTIONS = (
    selectinload(Ticket.category),
    selectinload(Ticket.priority),
    selectinload(Ticket.customer),
    selectinload(Ticket.assignee),
)

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "open": {"in_progress"},
    "in_progress": {"resolved"},
    "resolved": {"closed", "in_progress"},
    "closed": {"in_progress"},
}


async def _get_or_404(session: AsyncSession, model, entity_id: uuid.UUID, label: str):
    result = await session.execute(select(model).where(model.id == entity_id))
    obj = result.scalar_one_or_none()
    if obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{label} not found.")
    return obj


async def _actor_or_none(session: AsyncSession, actor_id: uuid.UUID | None) -> User | None:
    if actor_id is None:
        return None
    result = await session.execute(select(User).where(User.id == actor_id))
    return result.scalar_one_or_none()


async def create_ticket(session: AsyncSession, data: TicketCreate, actor_id: uuid.UUID) -> Ticket:
    await _get_or_404(session, TicketCategory, data.category_id, "Category")
    await _get_or_404(session, TicketPriority, data.priority_id, "Priority")
    await _get_or_404(session, Customer, data.customer_id, "Customer")

    now = datetime.now(timezone.utc)
    policy = await sla_service.get_matching_policy(session, data.priority_id, data.category_id)
    response_due_at, resolution_due_at = sla_service.calculate_due_times(now, policy)

    # No manual assignee can be specified at creation (Phase 2's TicketCreate has no such
    # field — assignment only ever happens via the separate assign endpoint, after creation).
    # Every ticket with a department is therefore eligible for auto-assignment (FR-006/FR-007).
    final_assignee_id = None
    if data.department_id is not None:
        final_assignee_id = await assignment_service.pick_next_agent(session, data.department_id)

    ticket = Ticket(
        title=data.title.strip(),
        description=data.description.strip() if data.description else None,
        status="open",
        is_escalated=False,
        category_id=data.category_id,
        priority_id=data.priority_id,
        customer_id=data.customer_id,
        department_id=data.department_id,
        branch_id=data.branch_id,
        assignee_id=final_assignee_id,
        response_due_at=response_due_at,
        resolution_due_at=resolution_due_at,
    )
    session.add(ticket)
    await session.flush()

    await ticket_event_service.record_event(
        session, ticket, "created", "Ticket created.", actor_id
    )
    if final_assignee_id:
        await ticket_event_service.record_event(
            session, ticket, "assigned", "Automatically assigned via round-robin.", actor_id
        )

    actor = await _actor_or_none(session, actor_id)
    await audit_service.log(session, actor, "ticket", ticket.id, "create", None)
    await webhook_service.enqueue_delivery(session, "ticket.created", ticket)
    await session.commit()

    if final_assignee_id:
        from src.services import notification_service  # avoid import cycle

        await notification_service.create(
            session,
            recipient_id=final_assignee_id,
            type_="assignment",
            message=f"You were assigned ticket: {ticket.title}",
            ticket_id=ticket.id,
        )

    return await get_ticket_by_id(session, ticket.id)


async def list_tickets(
    session: AsyncSession,
    q: str | None = None,
    ticket_status: str | None = None,
    category_id: uuid.UUID | None = None,
    priority_id: uuid.UUID | None = None,
    assignee_id: uuid.UUID | None = None,
    customer_id: uuid.UUID | None = None,
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
) -> list[Ticket]:
    stmt = select(Ticket).options(*_TICKET_LOAD_OPTIONS).order_by(Ticket.created_at.desc())

    if q and q.strip():
        term = f"%{escape_like(q.strip())}%"
        stmt = stmt.where(
            or_(Ticket.title.ilike(term, escape="\\"), Ticket.description.ilike(term, escape="\\"))
        )
    if ticket_status:
        stmt = stmt.where(Ticket.status == ticket_status)
    if category_id:
        stmt = stmt.where(Ticket.category_id == category_id)
    if priority_id:
        stmt = stmt.where(Ticket.priority_id == priority_id)
    if assignee_id:
        stmt = stmt.where(Ticket.assignee_id == assignee_id)
    if customer_id:
        stmt = stmt.where(Ticket.customer_id == customer_id)
    if department_id:
        stmt = stmt.where(Ticket.department_id == department_id)
    if branch_id:
        stmt = stmt.where(Ticket.branch_id == branch_id)

    result = await session.execute(stmt)
    return list(result.scalars().all())


async def get_ticket_by_id(session: AsyncSession, ticket_id: uuid.UUID) -> Ticket:
    result = await session.execute(
        select(Ticket).options(*_TICKET_LOAD_OPTIONS).where(Ticket.id == ticket_id)
    )
    ticket = result.scalar_one_or_none()
    if ticket is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Ticket not found.")
    return ticket


async def assign_ticket(
    session: AsyncSession, ticket_id: uuid.UUID, assignee_id: uuid.UUID, actor_id: uuid.UUID
) -> Ticket:
    ticket = await get_ticket_by_id(session, ticket_id)

    result = await session.execute(select(User).where(User.id == assignee_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="Cannot assign to an inactive user."
        )

    old_assignee_id = ticket.assignee_id
    ticket.assignee_id = user.id
    await ticket_event_service.record_event(
        session, ticket, "assigned", f"Assigned to {user.full_name}.", actor_id
    )

    actor = await _actor_or_none(session, actor_id)
    await audit_service.log(
        session,
        actor,
        "ticket",
        ticket.id,
        "update",
        {"assignee_id": {"before": str(old_assignee_id) if old_assignee_id else None, "after": str(user.id)}},
    )
    await session.commit()

    from src.services import notification_service  # avoid import cycle

    await notification_service.create(
        session,
        recipient_id=user.id,
        type_="assignment",
        message=f"You were assigned ticket: {ticket.title}",
        ticket_id=ticket.id,
    )

    return await get_ticket_by_id(session, ticket_id)


async def change_status(
    session: AsyncSession, ticket_id: uuid.UUID, new_status: str, actor_id: uuid.UUID
) -> Ticket:
    ticket = await get_ticket_by_id(session, ticket_id)

    allowed = ALLOWED_TRANSITIONS.get(ticket.status, set())
    if new_status not in allowed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot move a ticket from '{ticket.status}' to '{new_status}'.",
        )

    old_status = ticket.status
    ticket.status = new_status
    if new_status == "closed" and old_status != "closed" and ticket.csat_submitted_at is not None:
        # Re-closing after a reopen makes the ticket eligible for a fresh CSAT rating
        # (spec.md edge case) — the prior rating is superseded, not retained.
        ticket.csat_rating = None
        ticket.csat_comment = None
        ticket.csat_submitted_at = None
    await ticket_event_service.record_event(
        session, ticket, "status_changed", f"Status changed from {old_status} to {new_status}.", actor_id
    )

    actor = await _actor_or_none(session, actor_id)
    await audit_service.log(
        session,
        actor,
        "ticket",
        ticket.id,
        "update",
        {"status": {"before": old_status, "after": new_status}},
    )
    if new_status == "closed" and old_status != "closed":
        await webhook_service.enqueue_delivery(session, "ticket.closed", ticket)
    await session.commit()
    return await get_ticket_by_id(session, ticket_id)


async def set_escalation(
    session: AsyncSession, ticket_id: uuid.UUID, is_escalated: bool
) -> Ticket:
    ticket = await get_ticket_by_id(session, ticket_id)
    was_escalated = ticket.is_escalated
    ticket.is_escalated = is_escalated
    if is_escalated and not was_escalated:
        await webhook_service.enqueue_delivery(session, "ticket.escalated", ticket)
    await session.commit()
    return await get_ticket_by_id(session, ticket_id)


async def change_priority(
    session: AsyncSession, ticket_id: uuid.UUID, new_priority_id: uuid.UUID, actor_id: uuid.UUID
) -> Ticket:
    ticket = await get_ticket_by_id(session, ticket_id)
    new_priority = await _get_or_404(session, TicketPriority, new_priority_id, "Priority")

    old_priority_name = ticket.priority.name
    ticket.priority_id = new_priority_id
    # Changing the FK doesn't auto-refresh the already-loaded `priority` relationship object
    # (expire_on_commit=False) — without this, callers keep seeing the old priority's name.
    session.expire(ticket, ["priority"])

    policy = await sla_service.get_matching_policy(session, new_priority_id, ticket.category_id)
    ticket.response_due_at, ticket.resolution_due_at = sla_service.calculate_due_times(
        ticket.created_at, policy
    )

    await ticket_event_service.record_event(
        session,
        ticket,
        "priority_changed",
        f"Priority changed from {old_priority_name} to {new_priority.name}.",
        actor_id,
    )

    actor = await _actor_or_none(session, actor_id)
    await audit_service.log(
        session,
        actor,
        "ticket",
        ticket.id,
        "update",
        {"priority": {"before": old_priority_name, "after": new_priority.name}},
    )
    await session.commit()
    return await get_ticket_by_id(session, ticket_id)
