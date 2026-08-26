import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.api_key import ApiKey
from src.models.customer import Customer
from src.models.ticket import Ticket
from src.models.ticket_category import TicketCategory
from src.models.ticket_priority import TicketPriority
from src.schemas.customer import CustomerCreate
from src.schemas.integrations import (
    PublicApiCustomerCreate,
    PublicApiCustomerListResponse,
    PublicApiCustomerOut,
    PublicApiTicketCreate,
    PublicApiTicketListResponse,
    PublicApiTicketOut,
)
from src.schemas.ticket import TicketCreate
from src.security.api_key_auth import require_api_key
from src.services import customer_service, intake_service, ticket_service

router = APIRouter(prefix="/api/integrations/v1", tags=["integrations-public-api"])


def _to_public_ticket_out(ticket: Ticket) -> PublicApiTicketOut:
    return PublicApiTicketOut(
        id=ticket.id,
        title=ticket.title,
        status=ticket.status,
        category=ticket.category.code,
        priority=ticket.priority.code,
        customer_id=ticket.customer_id,
        created_at=ticket.created_at,
    )


async def _resolve_category_id(session: AsyncSession, code: str) -> uuid.UUID:
    result = await session.execute(select(TicketCategory).where(TicketCategory.code == code))
    category = result.scalar_one_or_none()
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unknown category_code '{code}'.",
        )
    return category.id


async def _resolve_priority_id(session: AsyncSession, code: str) -> uuid.UUID:
    result = await session.execute(select(TicketPriority).where(TicketPriority.code == code))
    priority = result.scalar_one_or_none()
    if priority is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unknown priority_code '{code}'.",
        )
    return priority.id


# --- Tickets ---


@router.post("/tickets", response_model=PublicApiTicketOut, status_code=status.HTTP_201_CREATED)
async def create_ticket(
    data: PublicApiTicketCreate,
    _api_key: ApiKey = Depends(require_api_key),
    db: AsyncSession = Depends(get_db),
) -> PublicApiTicketOut:
    category_id = await _resolve_category_id(db, data.category_code)
    priority_id = await _resolve_priority_id(db, data.priority_code)

    if data.customer_id is not None:
        customer = await customer_service.get_customer_by_id(db, data.customer_id)
        customer_id = customer.id
    else:
        customer = await customer_service.create_customer(
            db,
            CustomerCreate(
                name=data.customer.name,
                email=data.customer.email,
                phone=data.customer.phone,
                company=data.customer.company,
            ),
            actor=None,
        )
        customer_id = customer.id

    system_user_id = await intake_service.get_system_user_id(db)
    ticket = await ticket_service.create_ticket(
        db,
        TicketCreate(
            title=data.title,
            description=data.description,
            category_id=category_id,
            priority_id=priority_id,
            customer_id=customer_id,
        ),
        system_user_id,
    )
    return _to_public_ticket_out(ticket)


@router.get("/tickets/{ticket_id}", response_model=PublicApiTicketOut)
async def get_ticket(
    ticket_id: uuid.UUID,
    _api_key: ApiKey = Depends(require_api_key),
    db: AsyncSession = Depends(get_db),
) -> PublicApiTicketOut:
    ticket = await ticket_service.get_ticket_by_id(db, ticket_id)
    return _to_public_ticket_out(ticket)


@router.get("/tickets", response_model=PublicApiTicketListResponse)
async def list_tickets(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    _api_key: ApiKey = Depends(require_api_key),
    db: AsyncSession = Depends(get_db),
) -> PublicApiTicketListResponse:
    all_tickets = await ticket_service.list_tickets(db)
    total = len(all_tickets)
    start = (page - 1) * page_size
    page_items = all_tickets[start : start + page_size]
    return PublicApiTicketListResponse(
        items=[_to_public_ticket_out(t) for t in page_items], total=total
    )


# --- Customers ---


@router.post("/customers", response_model=PublicApiCustomerOut, status_code=status.HTTP_201_CREATED)
async def create_customer(
    data: PublicApiCustomerCreate,
    _api_key: ApiKey = Depends(require_api_key),
    db: AsyncSession = Depends(get_db),
) -> PublicApiCustomerOut:
    customer = await customer_service.create_customer(
        db,
        CustomerCreate(name=data.name, email=data.email, phone=data.phone, company=data.company),
        actor=None,
    )
    return PublicApiCustomerOut.model_validate(customer)


@router.get("/customers/{customer_id}", response_model=PublicApiCustomerOut)
async def get_customer(
    customer_id: uuid.UUID,
    _api_key: ApiKey = Depends(require_api_key),
    db: AsyncSession = Depends(get_db),
) -> PublicApiCustomerOut:
    customer = await customer_service.get_customer_by_id(db, customer_id)
    return PublicApiCustomerOut.model_validate(customer)


@router.get("/customers", response_model=PublicApiCustomerListResponse)
async def list_customers(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=200),
    _api_key: ApiKey = Depends(require_api_key),
    db: AsyncSession = Depends(get_db),
) -> PublicApiCustomerListResponse:
    count_result = await db.execute(select(func.count()).select_from(Customer))
    total = count_result.scalar_one()

    stmt = (
        select(Customer)
        .order_by(Customer.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await db.execute(stmt)
    customers = list(result.scalars().all())
    return PublicApiCustomerListResponse(
        items=[PublicApiCustomerOut.model_validate(c) for c in customers], total=total
    )
