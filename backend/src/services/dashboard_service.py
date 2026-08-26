import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from src.services import ticket_lookup_service, ticket_service

ALL_STATUSES = ("open", "in_progress", "resolved", "closed")


async def get_dashboard(session: AsyncSession, agent_id: uuid.UUID) -> dict:
    tickets = await ticket_service.list_tickets(session, assignee_id=agent_id)

    counts_by_status: dict[str, int] = {status: 0 for status in ALL_STATUSES}
    for ticket in tickets:
        counts_by_status[ticket.status] = counts_by_status.get(ticket.status, 0) + 1

    priorities = await ticket_lookup_service.list_priorities(session)
    counts_by_priority: dict[str, dict] = {
        str(priority.id): {"name": priority.name, "count": 0} for priority in priorities
    }
    for ticket in tickets:
        key = str(ticket.priority_id)
        if key not in counts_by_priority:
            counts_by_priority[key] = {"name": ticket.priority.name, "count": 0}
        counts_by_priority[key]["count"] += 1

    return {
        "tickets": tickets,
        "counts_by_status": counts_by_status,
        "counts_by_priority": counts_by_priority,
    }
