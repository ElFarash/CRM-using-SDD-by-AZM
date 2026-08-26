import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.routers.auth import get_current_user
from src.security.permissions import require_permission
from src.schemas.article import (
    ArticleCategoryCreate,
    ArticleCategoryListResponse,
    ArticleCategoryOut,
    ArticleCreate,
    ArticleListResponse,
    ArticleOut,
    ArticleUpdate,
)
from src.services import article_category_service, article_service

router = APIRouter(tags=["knowledge-base"])


# --- Article Categories ---

@router.get("/api/kb/categories", response_model=ArticleCategoryListResponse)
async def list_kb_categories(
    _: User = Depends(require_permission("kb:read")), db: AsyncSession = Depends(get_db)
) -> ArticleCategoryListResponse:
    categories = await article_category_service.list_categories(db)
    return ArticleCategoryListResponse(items=[ArticleCategoryOut.model_validate(c) for c in categories])


@router.post("/api/kb/categories", response_model=ArticleCategoryOut, status_code=201)
async def create_kb_category(
    data: ArticleCategoryCreate,
    _: User = Depends(require_permission("kb:create")),
    db: AsyncSession = Depends(get_db),
) -> ArticleCategoryOut:
    category = await article_category_service.create_category(db, data.name, data.code)
    return ArticleCategoryOut.model_validate(category)


# --- Articles ---

@router.post("/api/kb/articles", response_model=ArticleOut, status_code=201)
async def create_article(
    data: ArticleCreate,
    current_user: User = Depends(require_permission("kb:create")),
    db: AsyncSession = Depends(get_db),
) -> ArticleOut:
    article = await article_service.create_article(db, data, current_user)
    return ArticleOut.model_validate(article)


@router.get("/api/kb/articles", response_model=ArticleListResponse)
async def list_articles(
    q: str | None = None,
    category_id: uuid.UUID | None = None,
    _: User = Depends(require_permission("kb:read")),
    db: AsyncSession = Depends(get_db),
) -> ArticleListResponse:
    if q and q.strip():
        articles = await article_service.search_articles(db, q.strip(), category_id=category_id)
    else:
        articles = await article_service.list_articles(db, category_id=category_id)
    return ArticleListResponse(items=[ArticleOut.model_validate(a) for a in articles])


@router.get("/api/kb/articles/{article_id}", response_model=ArticleOut)
async def get_article(
    article_id: uuid.UUID,
    _: User = Depends(require_permission("kb:read")),
    db: AsyncSession = Depends(get_db),
) -> ArticleOut:
    article = await article_service.get_article_by_id(db, article_id)
    return ArticleOut.model_validate(article)


@router.patch("/api/kb/articles/{article_id}", response_model=ArticleOut)
async def update_article(
    article_id: uuid.UUID,
    data: ArticleUpdate,
    current_user: User = Depends(require_permission("kb:update")),
    db: AsyncSession = Depends(get_db),
) -> ArticleOut:
    article = await article_service.update_article(db, article_id, data, current_user)
    return ArticleOut.model_validate(article)
