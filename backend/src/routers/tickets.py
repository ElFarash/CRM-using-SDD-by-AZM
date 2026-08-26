import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.security.permissions import require_permission
from src.schemas.article import (
    TicketSuggestedResourceCreate,
    TicketSuggestedResourceListResponse,
    TicketSuggestedResourceOut,
)
from src.schemas.channel_message import ChannelMessageListResponse, ChannelMessageOut, TicketReplyCreate
from src.schemas.ticket import (
    TicketAssignmentUpdate,
    TicketCategoryCreate,
    TicketCategoryListResponse,
    TicketCategoryOut,
    TicketCategoryUpdate,
    TicketCommentCreate,
    TicketCommentListResponse,
    TicketCommentOut,
    TicketCreate,
    TicketEscalationUpdate,
    TicketEventListResponse,
    TicketEventOut,
    TicketListResponse,
    TicketOut,
    TicketPriorityCreate,
    TicketPriorityListResponse,
    TicketPriorityOut,
    TicketPriorityUpdateAdmin,
    TicketStatus,
    TicketPriorityUpdate,
    TicketStatusUpdate,
)
from src.services import (
    channel_message_service,
    intake_service,
    ticket_comment_service,
    ticket_event_service,
    ticket_lookup_service,
    ticket_resource_link_service,
    ticket_service,
)

router = APIRouter(prefix="/api/tickets", tags=["tickets"])
lookups_router = APIRouter(tags=["ticket-lookups"])


# --- Tickets ---

@router.post("", response_model=TicketOut, status_code=201)
async def create_ticket(
    data: TicketCreate,
    current_user: User = Depends(require_permission("tickets:create")),
    db: AsyncSession = Depends(get_db),
) -> TicketOut:
    ticket = await ticket_service.create_ticket(db, data, current_user.id)
    return TicketOut.model_validate(ticket)


@router.get("", response_model=TicketListResponse)
async def list_tickets(
    q: str | None = None,
    status: TicketStatus | None = None,
    category_id: uuid.UUID | None = None,
    priority_id: uuid.UUID | None = None,
    assignee_id: uuid.UUID | None = None,
    customer_id: uuid.UUID | None = None,
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
    _: User = Depends(require_permission("tickets:read")),
    db: AsyncSession = Depends(get_db),
) -> TicketListResponse:
    tickets = await ticket_service.list_tickets(
        db, q=q, ticket_status=status, category_id=category_id,
        priority_id=priority_id, assignee_id=assignee_id, customer_id=customer_id,
        department_id=department_id, branch_id=branch_id,
    )
    return TicketListResponse(items=[TicketOut.model_validate(t) for t in tickets])


@router.get("/{ticket_id}", response_model=TicketOut)
async def get_ticket(
    ticket_id: uuid.UUID,
    _: User = Depends(require_permission("tickets:read")),
    db: AsyncSession = Depends(get_db),
) -> TicketOut:
    ticket = await ticket_service.get_ticket_by_id(db, ticket_id)
    return TicketOut.model_validate(ticket)


@router.patch("/{ticket_id}/assignment", response_model=TicketOut)
async def assign_ticket(
    ticket_id: uuid.UUID,
    data: TicketAssignmentUpdate,
    current_user: User = Depends(require_permission("tickets:assign")),
    db: AsyncSession = Depends(get_db),
) -> TicketOut:
    ticket = await ticket_service.assign_ticket(db, ticket_id, data.assignee_id, current_user.id)
    return TicketOut.model_validate(ticket)


@router.patch("/{ticket_id}/status", response_model=TicketOut)
async def change_ticket_status(
    ticket_id: uuid.UUID,
    data: TicketStatusUpdate,
    current_user: User = Depends(require_permission("tickets:update")),
    db: AsyncSession = Depends(get_db),
) -> TicketOut:
    ticket = await ticket_service.change_status(db, ticket_id, data.status, current_user.id)
    return TicketOut.model_validate(ticket)


@router.patch("/{ticket_id}/priority", response_model=TicketOut)
async def change_ticket_priority(
    ticket_id: uuid.UUID,
    data: TicketPriorityUpdate,
    current_user: User = Depends(require_permission("tickets:update")),
    db: AsyncSession = Depends(get_db),
) -> TicketOut:
    ticket = await ticket_service.change_priority(db, ticket_id, data.priority_id, current_user.id)
    return TicketOut.model_validate(ticket)


@router.patch("/{ticket_id}/escalation", response_model=TicketOut)
async def set_ticket_escalation(
    ticket_id: uuid.UUID,
    data: TicketEscalationUpdate,
    _: User = Depends(require_permission("tickets:update")),
    db: AsyncSession = Depends(get_db),
) -> TicketOut:
    ticket = await ticket_service.set_escalation(db, ticket_id, data.is_escalated)
    return TicketOut.model_validate(ticket)


# --- Ticket Events (history) ---

@router.get("/{ticket_id}/events", response_model=TicketEventListResponse)
async def list_ticket_events(
    ticket_id: uuid.UUID,
    _: User = Depends(require_permission("tickets:read")),
    db: AsyncSession = Depends(get_db),
) -> TicketEventListResponse:
    await ticket_service.get_ticket_by_id(db, ticket_id)  # 404 if ticket doesn't exist
    events = await ticket_event_service.list_events(db, ticket_id)
    return TicketEventListResponse(items=[TicketEventOut.model_validate(e) for e in events])


# --- Unified Communication Thread & Reply (channel messages) ---

@router.get("/{ticket_id}/thread", response_model=ChannelMessageListResponse)
async def get_ticket_thread(
    ticket_id: uuid.UUID,
    _: User = Depends(require_permission("tickets:read")),
    db: AsyncSession = Depends(get_db),
) -> ChannelMessageListResponse:
    await ticket_service.get_ticket_by_id(db, ticket_id)  # 404 if ticket doesn't exist
    messages = await channel_message_service.list_thread(db, ticket_id)
    return ChannelMessageListResponse(items=[ChannelMessageOut.model_validate(m) for m in messages])


@router.post("/{ticket_id}/reply", response_model=ChannelMessageOut, status_code=201)
async def reply_to_ticket(
    ticket_id: uuid.UUID,
    data: TicketReplyCreate,
    current_user: User = Depends(require_permission("tickets:update")),
    db: AsyncSession = Depends(get_db),
) -> ChannelMessageOut:
    message = await intake_service.send_reply(db, ticket_id, data.body, current_user.id)
    return ChannelMessageOut.model_validate(message)


# --- Internal Ticket Comments (agent-only, distinct from TicketEvent history) ---

@router.post("/{ticket_id}/comments", response_model=TicketCommentOut, status_code=201)
async def add_ticket_comment(
    ticket_id: uuid.UUID,
    data: TicketCommentCreate,
    current_user: User = Depends(require_permission("tickets:update")),
    db: AsyncSession = Depends(get_db),
) -> TicketCommentOut:
    comment = await ticket_comment_service.add_comment(db, ticket_id, data.text, current_user.id)
    return TicketCommentOut.model_validate(comment)


@router.get("/{ticket_id}/comments", response_model=TicketCommentListResponse)
async def list_ticket_comments(
    ticket_id: uuid.UUID,
    _: User = Depends(require_permission("tickets:read")),
    db: AsyncSession = Depends(get_db),
) -> TicketCommentListResponse:
    comments = await ticket_comment_service.list_comments(db, ticket_id)
    return TicketCommentListResponse(items=[TicketCommentOut.model_validate(c) for c in comments])


# --- Suggested Resources (linked KB articles) ---

@router.post("/{ticket_id}/resources", response_model=TicketSuggestedResourceOut, status_code=201)
async def link_ticket_resource(
    ticket_id: uuid.UUID,
    data: TicketSuggestedResourceCreate,
    current_user: User = Depends(require_permission("tickets:update")),
    db: AsyncSession = Depends(get_db),
) -> TicketSuggestedResourceOut:
    resource = await ticket_resource_link_service.link(db, ticket_id, data.article_id, current_user.id)
    return TicketSuggestedResourceOut.model_validate(resource)


@router.get("/{ticket_id}/resources", response_model=TicketSuggestedResourceListResponse)
async def list_ticket_resources(
    ticket_id: uuid.UUID,
    _: User = Depends(require_permission("tickets:read")),
    db: AsyncSession = Depends(get_db),
) -> TicketSuggestedResourceListResponse:
    resources = await ticket_resource_link_service.list_for_ticket(db, ticket_id)
    return TicketSuggestedResourceListResponse(
        items=[TicketSuggestedResourceOut.model_validate(r) for r in resources]
    )


@router.delete("/{ticket_id}/resources/{resource_id}", status_code=204)
async def unlink_ticket_resource(
    ticket_id: uuid.UUID,
    resource_id: uuid.UUID,
    _: User = Depends(require_permission("tickets:update")),
    db: AsyncSession = Depends(get_db),
) -> None:
    await ticket_resource_link_service.unlink(db, ticket_id, resource_id)


# --- Ticket Categories & Priorities (admin-editable lookups) ---

@lookups_router.get("/api/ticket-categories", response_model=TicketCategoryListResponse)
async def list_ticket_categories(
    include_inactive: bool = False,
    _: User = Depends(require_permission("config:view")),
    db: AsyncSession = Depends(get_db),
) -> TicketCategoryListResponse:
    categories = await ticket_lookup_service.list_categories(db, include_inactive=include_inactive)
    return TicketCategoryListResponse(items=[TicketCategoryOut.model_validate(c) for c in categories])


@lookups_router.post("/api/ticket-categories", response_model=TicketCategoryOut, status_code=201)
async def create_ticket_category(
    data: TicketCategoryCreate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> TicketCategoryOut:
    category = await ticket_lookup_service.create_category(db, data.name, data.code)
    return TicketCategoryOut.model_validate(category)


@lookups_router.patch("/api/ticket-categories/{category_id}", response_model=TicketCategoryOut)
async def update_ticket_category(
    category_id: uuid.UUID,
    data: TicketCategoryUpdate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> TicketCategoryOut:
    category = await ticket_lookup_service.update_category(db, category_id, data)
    return TicketCategoryOut.model_validate(category)


@lookups_router.delete("/api/ticket-categories/{category_id}", status_code=204)
async def delete_ticket_category(
    category_id: uuid.UUID,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> None:
    await ticket_lookup_service.delete_category(db, category_id)


@lookups_router.get("/api/ticket-priorities", response_model=TicketPriorityListResponse)
async def list_ticket_priorities(
    include_inactive: bool = False,
    _: User = Depends(require_permission("config:view")),
    db: AsyncSession = Depends(get_db),
) -> TicketPriorityListResponse:
    priorities = await ticket_lookup_service.list_priorities(db, include_inactive=include_inactive)
    return TicketPriorityListResponse(items=[TicketPriorityOut.model_validate(p) for p in priorities])


@lookups_router.post("/api/ticket-priorities", response_model=TicketPriorityOut, status_code=201)
async def create_ticket_priority(
    data: TicketPriorityCreate,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> TicketPriorityOut:
    priority = await ticket_lookup_service.create_priority(db, data.name, data.code, data.sort_order)
    return TicketPriorityOut.model_validate(priority)


@lookups_router.patch("/api/ticket-priorities/{priority_id}", response_model=TicketPriorityOut)
async def update_ticket_priority(
    priority_id: uuid.UUID,
    data: TicketPriorityUpdateAdmin,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> TicketPriorityOut:
    priority = await ticket_lookup_service.update_priority(db, priority_id, data)
    return TicketPriorityOut.model_validate(priority)


@lookups_router.delete("/api/ticket-priorities/{priority_id}", status_code=204)
async def delete_ticket_priority(
    priority_id: uuid.UUID,
    _: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> None:
    await ticket_lookup_service.delete_priority(db, priority_id)
