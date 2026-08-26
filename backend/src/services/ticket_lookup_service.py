import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.ticket import Ticket
from src.models.ticket_category import TicketCategory
from src.models.ticket_priority import TicketPriority
from src.schemas.ticket import TicketCategoryUpdate, TicketPriorityUpdateAdmin


async def list_categories(session: AsyncSession, include_inactive: bool = False) -> list[TicketCategory]:
    stmt = select(TicketCategory).order_by(TicketCategory.name)
    if not include_inactive:
        stmt = stmt.where(TicketCategory.is_active.is_(True))
    result = await session.execute(stmt)
    return list(result.scalars().all())


async def create_category(session: AsyncSession, name: str, code: str) -> TicketCategory:
    category = TicketCategory(name=name.strip(), code=code.strip())
    session.add(category)
    try:
        await session.commit()
        await session.refresh(category)
        return category
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this name or code already exists.",
        )


async def _get_category_or_404(session: AsyncSession, category_id: uuid.UUID) -> TicketCategory:
    result = await session.execute(select(TicketCategory).where(TicketCategory.id == category_id))
    category = result.scalar_one_or_none()
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    return category


async def update_category(
    session: AsyncSession, category_id: uuid.UUID, data: TicketCategoryUpdate
) -> TicketCategory:
    category = await _get_category_or_404(session, category_id)
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(category, key, value)
    try:
        await session.commit()
        await session.refresh(category)
        return category
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A category with this name or code already exists.",
        )


async def delete_category(session: AsyncSession, category_id: uuid.UUID) -> None:
    result = await session.execute(select(TicketCategory).where(TicketCategory.id == category_id))
    category = result.scalar_one_or_none()
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    count_result = await session.execute(
        select(func.count()).select_from(Ticket).where(Ticket.category_id == category_id)
    )
    in_use_count = count_result.scalar_one()
    if in_use_count > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot remove a category used by {in_use_count} ticket(s).",
        )

    await session.delete(category)
    await session.commit()


async def list_priorities(session: AsyncSession, include_inactive: bool = False) -> list[TicketPriority]:
    stmt = select(TicketPriority).order_by(TicketPriority.sort_order)
    if not include_inactive:
        stmt = stmt.where(TicketPriority.is_active.is_(True))
    result = await session.execute(stmt)
    return list(result.scalars().all())


async def create_priority(
    session: AsyncSession, name: str, code: str, sort_order: int
) -> TicketPriority:
    priority = TicketPriority(name=name.strip(), code=code.strip(), sort_order=sort_order)
    session.add(priority)
    try:
        await session.commit()
        await session.refresh(priority)
        return priority
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A priority with this name, code, or sort order already exists.",
        )


async def _get_priority_or_404(session: AsyncSession, priority_id: uuid.UUID) -> TicketPriority:
    result = await session.execute(select(TicketPriority).where(TicketPriority.id == priority_id))
    priority = result.scalar_one_or_none()
    if priority is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Priority not found.")
    return priority


async def update_priority(
    session: AsyncSession, priority_id: uuid.UUID, data: TicketPriorityUpdateAdmin
) -> TicketPriority:
    priority = await _get_priority_or_404(session, priority_id)
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(priority, key, value)
    try:
        await session.commit()
        await session.refresh(priority)
        return priority
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A priority with this name, code, or sort order already exists.",
        )


async def delete_priority(session: AsyncSession, priority_id: uuid.UUID) -> None:
    result = await session.execute(select(TicketPriority).where(TicketPriority.id == priority_id))
    priority = result.scalar_one_or_none()
    if priority is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Priority not found.")

    count_result = await session.execute(
        select(func.count()).select_from(Ticket).where(Ticket.priority_id == priority_id)
    )
    in_use_count = count_result.scalar_one()
    if in_use_count > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot remove a priority used by {in_use_count} ticket(s).",
        )

    await session.delete(priority)
    await session.commit()
