import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.department import Department
from src.models.user import User


async def pick_next_agent(session: AsyncSession, department_id: uuid.UUID) -> uuid.UUID | None:
    """Round-robin: returns the next active agent in this department's rotation, updating the
    department's cursor. Returns None if the department has no active agents (FR-009)."""
    result = await session.execute(
        select(User)
        .where(User.department_id == department_id, User.is_active.is_(True))
        .order_by(User.id)
    )
    active_agents = list(result.scalars().all())
    if not active_agents:
        return None

    dept_result = await session.execute(select(Department).where(Department.id == department_id))
    department = dept_result.scalar_one_or_none()
    if department is None:
        return None

    next_index = 0
    if department.last_round_robin_user_id:
        agent_ids = [agent.id for agent in active_agents]
        try:
            last_index = agent_ids.index(department.last_round_robin_user_id)
            next_index = (last_index + 1) % len(active_agents)
        except ValueError:
            next_index = 0  # last-assigned agent no longer active; restart the cycle

    next_agent = active_agents[next_index]
    department.last_round_robin_user_id = next_agent.id
    return next_agent.id
