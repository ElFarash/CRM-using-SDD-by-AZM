from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.user import User


async def list_users(session: AsyncSession, active_only: bool = True) -> list[User]:
    stmt = select(User).order_by(User.full_name)
    if active_only:
        stmt = stmt.where(User.is_active.is_(True))
    result = await session.execute(stmt)
    return list(result.scalars().all())
