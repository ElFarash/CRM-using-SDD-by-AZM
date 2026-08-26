import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.customer import Customer
from src.schemas.portal import (
    PortalArticleListResponse,
    PortalArticleOut,
    PortalCustomerOut,
    PortalLoginRequest,
    PortalRatingCreate,
    PortalReplyCreate,
    PortalSignupRequest,
    PortalTicketCreate,
    PortalTicketListResponse,
    PortalTicketOut,
    PortalChannelMessageOut,
    TokenResponse,
)
from src.security.jwt import decode_access_token_claims
from src.services import article_service, channel_message_service, csat_service, portal_auth_service, portal_ticket_service
from src.services.portal_auth_service import InvalidCredentialsError

router = APIRouter(prefix="/api/portal", tags=["portal"])
_bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_customer(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> Customer:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated.")

    claims = decode_access_token_claims(credentials.credentials)
    if claims is None or claims.get("typ") != "customer":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated.")

    customer = await portal_auth_service.get_customer_by_id(db, claims.get("sub"))
    if customer is None or customer.portal_password_hash is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated.")

    return customer


def _to_thread_out(messages) -> list[PortalChannelMessageOut]:
    return [
        PortalChannelMessageOut(
            id=m.id,
            direction=m.direction,
            body=m.body,
            author="You" if m.actor_id is None else m.actor.full_name,
            created_at=m.created_at,
        )
        for m in messages
    ]


async def _to_ticket_out(session: AsyncSession, ticket) -> PortalTicketOut:
    thread = await channel_message_service.list_thread(session, ticket.id)
    return PortalTicketOut(
        id=ticket.id,
        title=ticket.title,
        description=ticket.description,
        status=ticket.status,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
        thread=_to_thread_out(thread),
        csat_rating=ticket.csat_rating,
        csat_comment=ticket.csat_comment,
        csat_submitted_at=ticket.csat_submitted_at,
    )


@router.post("/auth/signup", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def signup(body: PortalSignupRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    token, expires_in, customer = await portal_auth_service.signup(
        db, body.email, body.password, body.name
    )
    return TokenResponse(
        access_token=token, expires_in=expires_in, customer=PortalCustomerOut.model_validate(customer)
    )


@router.post("/auth/login", response_model=TokenResponse)
async def login(body: PortalLoginRequest, db: AsyncSession = Depends(get_db)) -> TokenResponse:
    try:
        token, expires_in, customer = await portal_auth_service.authenticate(
            db, body.email, body.password
        )
    except InvalidCredentialsError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password."
        )

    return TokenResponse(
        access_token=token, expires_in=expires_in, customer=PortalCustomerOut.model_validate(customer)
    )


@router.post("/auth/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(_: Customer = Depends(get_current_customer)) -> None:
    return None


@router.get("/auth/me", response_model=PortalCustomerOut)
async def me(current_customer: Customer = Depends(get_current_customer)) -> PortalCustomerOut:
    return PortalCustomerOut.model_validate(current_customer)


@router.post("/tickets", response_model=PortalTicketOut, status_code=status.HTTP_201_CREATED)
async def submit_ticket(
    body: PortalTicketCreate,
    current_customer: Customer = Depends(get_current_customer),
    db: AsyncSession = Depends(get_db),
) -> PortalTicketOut:
    ticket = await portal_ticket_service.submit_ticket(db, current_customer, body.title, body.description)
    return await _to_ticket_out(db, ticket)


@router.get("/tickets", response_model=PortalTicketListResponse)
async def list_my_tickets(
    current_customer: Customer = Depends(get_current_customer),
    db: AsyncSession = Depends(get_db),
) -> PortalTicketListResponse:
    tickets = await portal_ticket_service.list_my_tickets(db, current_customer)
    return PortalTicketListResponse(items=tickets)


@router.get("/tickets/{ticket_id}", response_model=PortalTicketOut)
async def get_my_ticket(
    ticket_id: uuid.UUID,
    current_customer: Customer = Depends(get_current_customer),
    db: AsyncSession = Depends(get_db),
) -> PortalTicketOut:
    ticket = await portal_ticket_service.get_my_ticket(db, current_customer, ticket_id)
    return await _to_ticket_out(db, ticket)


@router.post(
    "/tickets/{ticket_id}/reply", response_model=PortalTicketOut, status_code=status.HTTP_201_CREATED
)
async def reply_to_ticket(
    ticket_id: uuid.UUID,
    body: PortalReplyCreate,
    current_customer: Customer = Depends(get_current_customer),
    db: AsyncSession = Depends(get_db),
) -> PortalTicketOut:
    ticket = await portal_ticket_service.reply_to_my_ticket(db, current_customer, ticket_id, body.body)
    return await _to_ticket_out(db, ticket)


@router.post(
    "/tickets/{ticket_id}/rating", response_model=PortalTicketOut, status_code=status.HTTP_201_CREATED
)
async def submit_rating(
    ticket_id: uuid.UUID,
    body: PortalRatingCreate,
    current_customer: Customer = Depends(get_current_customer),
    db: AsyncSession = Depends(get_db),
) -> PortalTicketOut:
    ticket = await csat_service.submit_rating(
        db, current_customer, ticket_id, body.rating, body.comment
    )
    return await _to_ticket_out(db, ticket)


@router.get("/kb/articles", response_model=PortalArticleListResponse)
async def list_kb_articles(
    q: str | None = Query(default=None),
    _: Customer = Depends(get_current_customer),
    db: AsyncSession = Depends(get_db),
) -> PortalArticleListResponse:
    if q and q.strip():
        articles = await article_service.search_articles(db, q.strip())
    else:
        articles = await article_service.list_articles(db)
    return PortalArticleListResponse(items=articles)


@router.get("/kb/articles/{article_id}", response_model=PortalArticleOut)
async def get_kb_article(
    article_id: uuid.UUID,
    _: Customer = Depends(get_current_customer),
    db: AsyncSession = Depends(get_db),
) -> PortalArticleOut:
    article = await article_service.get_article_by_id(db, article_id)
    return PortalArticleOut.model_validate(article)
