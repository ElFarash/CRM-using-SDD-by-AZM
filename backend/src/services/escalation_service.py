import asyncio
import logging
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import async_session_factory
from src.models.ticket import Ticket
from src.models.user import User
from src.services import intake_service, notification_service, ticket_event_service, webhook_service

logger = logging.getLogger("escalation_service")

CHECK_INTERVAL_SECONDS = 300  # 5 minutes


async def _notify_escalation(session: AsyncSession, ticket: Ticket) -> None:
    if ticket.assignee_id:
        recipients = [ticket.assignee_id]
    else:
        result = await session.execute(select(User.id).where(User.is_active.is_(True)))
        recipients = list(result.scalars().all())

    for recipient_id in recipients:
        await notification_service.create(
            session,
            recipient_id=recipient_id,
            type_="escalation",
            message=f"Ticket escalated (SLA breached): {ticket.title}",
            ticket_id=ticket.id,
        )


async def run_check() -> None:
    async with async_session_factory() as session:
        now = datetime.now(timezone.utc)

        # is_escalated = false is both the "what's overdue" filter and the idempotency guard
        # (research.md): once a ticket is flagged, it's excluded from every future pass.
        result = await session.execute(
            select(Ticket).where(
                Ticket.is_escalated.is_(False),
                Ticket.status.notin_(["resolved", "closed"]),
            )
        )
        candidates = result.scalars().all()
        if not candidates:
            return

        system_user_id = await intake_service.get_system_user_id(session)

        for ticket in candidates:
            response_breach = ticket.status == "open" and ticket.response_due_at and now > ticket.response_due_at
            resolution_breach = ticket.resolution_due_at and now > ticket.resolution_due_at
            if not (response_breach or resolution_breach):
                continue

            ticket.is_escalated = True
            await ticket_event_service.record_event(
                session,
                ticket,
                "escalated",
                "Ticket automatically escalated: SLA target breached.",
                system_user_id,
            )
            await webhook_service.enqueue_delivery(session, "ticket.escalated", ticket)
            await session.commit()

            await _notify_escalation(session, ticket)


async def run_forever() -> None:
    while True:
        try:
            await run_check()
        except Exception:
            logger.exception("Escalation check cycle failed")
        await asyncio.sleep(CHECK_INTERVAL_SECONDS)
