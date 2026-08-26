from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.article_category import ArticleCategory


async def list_categories(session: AsyncSession) -> list[ArticleCategory]:
    result = await session.execute(select(ArticleCategory).order_by(ArticleCategory.name))
    return list(result.scalars().all())


async def create_category(session: AsyncSession, name: str, code: str) -> ArticleCategory:
    category = ArticleCategory(name=name.strip(), code=code.strip())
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
