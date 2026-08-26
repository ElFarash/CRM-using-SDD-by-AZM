import uuid

from fastapi import HTTPException, status
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.article import Article
from src.models.article_category import ArticleCategory
from src.models.user import User
from src.schemas.article import ArticleCreate, ArticleUpdate
from src.services import audit_service

_ARTICLE_LOAD_OPTIONS = (selectinload(Article.category), selectinload(Article.author))


async def create_article(
    session: AsyncSession, data: ArticleCreate, author: User | None = None
) -> Article:
    result = await session.execute(select(ArticleCategory).where(ArticleCategory.id == data.category_id))
    if result.scalar_one_or_none() is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    author_id = author.id if author is not None else None
    article = Article(
        title=data.title.strip(),
        body=data.body.strip(),
        category_id=data.category_id,
        tags=data.tags,
        author_id=author_id,
    )
    session.add(article)
    await session.flush()
    await audit_service.log(session, author, "kb_article", article.id, "create", None)
    await session.commit()
    return await get_article_by_id(session, article.id)


async def list_articles(session: AsyncSession, category_id: uuid.UUID | None = None) -> list[Article]:
    stmt = select(Article).options(*_ARTICLE_LOAD_OPTIONS).order_by(Article.created_at.desc())
    if category_id:
        stmt = stmt.where(Article.category_id == category_id)
    result = await session.execute(stmt)
    return list(result.scalars().all())


async def search_articles(
    session: AsyncSession, q: str, category_id: uuid.UUID | None = None
) -> list[Article]:
    """Full-text search: websearch_to_tsquery against the generated search_vector column,
    ranked title-first via ts_rank (research.md). A blank/stop-word-only query has an empty
    tsquery and correctly matches nothing, per the Edge Cases requirement."""
    sql = """
        SELECT id FROM articles
        WHERE search_vector @@ websearch_to_tsquery('english', :q)
        {category_filter}
        ORDER BY ts_rank(search_vector, websearch_to_tsquery('english', :q)) DESC
    """
    params: dict = {"q": q}
    category_filter = ""
    if category_id:
        category_filter = "AND category_id = :category_id"
        params["category_id"] = category_id

    result = await session.execute(text(sql.format(category_filter=category_filter)), params)
    article_ids = [row[0] for row in result.fetchall()]
    if not article_ids:
        return []

    articles_result = await session.execute(
        select(Article).options(*_ARTICLE_LOAD_OPTIONS).where(Article.id.in_(article_ids))
    )
    articles_by_id = {a.id: a for a in articles_result.scalars().all()}
    return [articles_by_id[aid] for aid in article_ids if aid in articles_by_id]


async def get_article_by_id(session: AsyncSession, article_id: uuid.UUID) -> Article:
    result = await session.execute(
        select(Article).options(*_ARTICLE_LOAD_OPTIONS).where(Article.id == article_id)
    )
    article = result.scalar_one_or_none()
    if article is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Article not found.")
    return article


async def update_article(
    session: AsyncSession, article_id: uuid.UUID, data: ArticleUpdate, actor: User | None = None
) -> Article:
    article = await get_article_by_id(session, article_id)

    update_dict = data.model_dump(exclude_unset=True)
    if "category_id" in update_dict and update_dict["category_id"] is not None:
        result = await session.execute(
            select(ArticleCategory).where(ArticleCategory.id == update_dict["category_id"])
        )
        if result.scalar_one_or_none() is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")

    changes: dict = {}
    for key, value in update_dict.items():
        if isinstance(value, str):
            value = value.strip()
        before = getattr(article, key)
        if before != value:
            changes[key] = {
                "before": str(before) if before is not None else None,
                "after": str(value) if value is not None else None,
            }
        setattr(article, key, value)

    if changes:
        await audit_service.log(session, actor, "kb_article", article.id, "update", changes)
    await session.commit()
    return await get_article_by_id(session, article_id)
