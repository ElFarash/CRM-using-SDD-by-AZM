import uuid
from fastapi import HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.customer import Customer
from src.models.user import User
from src.schemas.customer import CustomerCreate, CustomerUpdate
from src.services import audit_service
from src.services.search_utils import escape_like


def _normalize_email(email: str) -> str:
    return email.strip().lower()


async def create_customer(
    session: AsyncSession, data: CustomerCreate, actor: User | None = None
) -> Customer:
    normalized_email = _normalize_email(data.email) if data.email else None

    # Optional pre-check for email duplicate to yield clean 409
    if normalized_email:
        existing = await session.execute(
            select(Customer).where(Customer.email == normalized_email)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A customer with this email already exists.",
            )

    customer = Customer(
        name=data.name.strip(),
        email=normalized_email,
        phone=data.phone.strip() if data.phone else None,
        company=data.company.strip() if data.company else None,
        department_id=data.department_id,
        branch_id=data.branch_id,
    )
    session.add(customer)
    try:
        await session.flush()
        await audit_service.log(session, actor, "customer", customer.id, "create", None)
        await session.commit()
        await session.refresh(customer)
        return customer
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A customer with this email already exists.",
        )


async def list_customers(
    session: AsyncSession,
    q: str | None = None,
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
) -> list[Customer]:
    stmt = select(Customer).order_by(Customer.created_at.desc())
    if q and q.strip():
        term = f"%{escape_like(q.strip())}%"
        stmt = stmt.where(
            or_(
                Customer.name.ilike(term, escape="\\"),
                Customer.email.ilike(term, escape="\\"),
                Customer.phone.ilike(term, escape="\\"),
                Customer.company.ilike(term, escape="\\"),
            )
        )
    if department_id:
        stmt = stmt.where(Customer.department_id == department_id)
    if branch_id:
        stmt = stmt.where(Customer.branch_id == branch_id)
    result = await session.execute(stmt)
    return list(result.scalars().all())


async def get_customer_by_id(session: AsyncSession, customer_id: uuid.UUID) -> Customer:
    result = await session.execute(select(Customer).where(Customer.id == customer_id))
    customer = result.scalar_one_or_none()
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found.",
        )
    return customer


async def update_customer(
    session: AsyncSession, customer_id: uuid.UUID, data: CustomerUpdate, actor: User | None = None
) -> Customer:
    customer = await get_customer_by_id(session, customer_id)

    update_dict = data.model_dump(exclude_unset=True)

    if "email" in update_dict and update_dict["email"] is not None:
        new_email = _normalize_email(update_dict["email"])
        if new_email and new_email != (customer.email or ""):
            existing = await session.execute(
                select(Customer).where(Customer.email == new_email, Customer.id != customer_id)
            )
            if existing.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Another customer already uses this email.",
                )
        update_dict["email"] = new_email or None

    changes: dict = {}
    for key, value in update_dict.items():
        if isinstance(value, str):
            value = value.strip() or None
        before = getattr(customer, key)
        if before != value:
            changes[key] = {
                "before": str(before) if before is not None else None,
                "after": str(value) if value is not None else None,
            }
        setattr(customer, key, value)

    try:
        if changes:
            await audit_service.log(session, actor, "customer", customer.id, "update", changes)
        await session.commit()
        await session.refresh(customer)
        return customer
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Another customer already uses this email.",
        )
