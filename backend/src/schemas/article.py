import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from src.schemas.customer import AuthorOut


class ArticleCategoryOut(BaseModel):
    id: uuid.UUID
    name: str
    code: str

    model_config = {"from_attributes": True}


class ArticleCategoryCreate(BaseModel):
    name: str = Field(..., min_length=1)
    code: str = Field(..., min_length=1)


class ArticleCategoryListResponse(BaseModel):
    items: list[ArticleCategoryOut]


class ArticleCreate(BaseModel):
    title: str = Field(..., min_length=1)
    body: str = Field(..., min_length=1)
    category_id: uuid.UUID
    tags: list[str] = Field(default_factory=list)


class ArticleUpdate(BaseModel):
    title: str | None = None
    body: str | None = None
    category_id: uuid.UUID | None = None
    tags: list[str] | None = None


class ArticleOut(BaseModel):
    id: uuid.UUID
    title: str
    body: str
    category: ArticleCategoryOut
    tags: list[str]
    author: AuthorOut
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ArticleListResponse(BaseModel):
    items: list[ArticleOut]


class ArticleRefOut(BaseModel):
    id: uuid.UUID
    title: str

    model_config = {"from_attributes": True}


class TicketSuggestedResourceCreate(BaseModel):
    article_id: uuid.UUID


class TicketSuggestedResourceOut(BaseModel):
    id: uuid.UUID
    ticket_id: uuid.UUID
    article: ArticleRefOut
    linked_by: AuthorOut
    linked_at: datetime

    model_config = {"from_attributes": True}


class TicketSuggestedResourceListResponse(BaseModel):
    items: list[TicketSuggestedResourceOut]
