import uuid
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.customer_interaction import CustomerInteraction
from src.services.customer_service import get_customer_by_id


async def add_interaction(
    session: AsyncSession, customer_id: uuid.UUID, description: str, author_id: uuid.UUID
) -> CustomerInteraction:
    await get_customer_by_id(session, customer_id)

    interaction = CustomerInteraction(
        customer_id=customer_id,
        description=description.strip(),
        author_id=author_id,
    )
    session.add(interaction)
    await session.commit()

    result = await session.execute(
        select(CustomerInteraction)
        .options(selectinload(CustomerInteraction.author))
        .where(CustomerInteraction.id == interaction.id)
    )
    return result.scalar_one()


async def list_interactions(
    session: AsyncSession, customer_id: uuid.UUID
) -> list[CustomerInteraction]:
    await get_customer_by_id(session, customer_id)

    result = await session.execute(
        select(CustomerInteraction)
        .options(selectinload(CustomerInteraction.author))
        .where(CustomerInteraction.customer_id == customer_id)
        .order_by(CustomerInteraction.created_at.asc())
    )
    return list(result.scalars().all())
