import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.quick_reply import QuickReply
from src.schemas.quick_reply import QuickReplyUpdate


async def create_quick_reply(
    session: AsyncSession, title: str, body: str, owner_id: uuid.UUID
) -> QuickReply:
    quick_reply = QuickReply(title=title.strip(), body=body.strip(), owner_id=owner_id)
    session.add(quick_reply)
    await session.commit()
    await session.refresh(quick_reply)
    return quick_reply


async def list_quick_replies(
    session: AsyncSession, owner_id: uuid.UUID, include_inactive: bool = False
) -> list[QuickReply]:
    stmt = select(QuickReply).where(QuickReply.owner_id == owner_id)
    if not include_inactive:
        stmt = stmt.where(QuickReply.is_active.is_(True))
    stmt = stmt.order_by(QuickReply.created_at.desc())
    result = await session.execute(stmt)
    return list(result.scalars().all())


async def delete_quick_reply(session: AsyncSession, quick_reply_id: uuid.UUID, owner_id: uuid.UUID) -> None:
    result = await session.execute(
        select(QuickReply).where(QuickReply.id == quick_reply_id, QuickReply.owner_id == owner_id)
    )
    quick_reply = result.scalar_one_or_none()
    if quick_reply is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quick reply not found.")
    await session.delete(quick_reply)
    await session.commit()


async def update_quick_reply(
    session: AsyncSession, quick_reply_id: uuid.UUID, data: QuickReplyUpdate
) -> QuickReply:
    result = await session.execute(select(QuickReply).where(QuickReply.id == quick_reply_id))
    quick_reply = result.scalar_one_or_none()
    if quick_reply is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quick reply not found.")

    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(quick_reply, key, value)

    await session.commit()
    await session.refresh(quick_reply)
    return quick_reply
