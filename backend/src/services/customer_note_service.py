import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.customer_note import CustomerNote
from src.services.customer_service import get_customer_by_id


async def add_note(
    session: AsyncSession, customer_id: uuid.UUID, text: str, author_id: uuid.UUID
) -> CustomerNote:
    await get_customer_by_id(session, customer_id)

    note = CustomerNote(
        customer_id=customer_id,
        text=text.strip(),
        author_id=author_id,
    )
    session.add(note)
    await session.commit()

    # Query with author loaded for response
    result = await session.execute(
        select(CustomerNote)
        .options(selectinload(CustomerNote.author))
        .where(CustomerNote.id == note.id)
    )
    return result.scalar_one()


async def list_notes(session: AsyncSession, customer_id: uuid.UUID) -> list[CustomerNote]:
    await get_customer_by_id(session, customer_id)

    result = await session.execute(
        select(CustomerNote)
        .options(selectinload(CustomerNote.author))
        .where(CustomerNote.customer_id == customer_id)
        .order_by(CustomerNote.created_at.desc())
    )
    return list(result.scalars().all())
