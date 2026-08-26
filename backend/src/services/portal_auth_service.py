import uuid
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.customer import Customer
from src.security.hashing import hash_password, verify_password
from src.security.jwt import create_access_token


class InvalidCredentialsError(Exception):
    pass


async def signup(session: AsyncSession, email: str, password: str, name: str) -> tuple[str, int, Customer]:
    email = email.strip().lower()
    result = await session.execute(select(Customer).where(Customer.email == email))
    customer = result.scalar_one_or_none()

    if customer is not None and customer.portal_password_hash is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    if customer is None:
        customer = Customer(name=name, email=email)
        session.add(customer)

    customer.portal_password_hash = hash_password(password)
    customer.portal_account_created_at = datetime.now(timezone.utc)
    await session.commit()
    await session.refresh(customer)

    token, expires_in = create_access_token(subject=str(customer.id), extra_claims={"typ": "customer"})
    return token, expires_in, customer


async def authenticate(session: AsyncSession, email: str, password: str) -> tuple[str, int, Customer]:
    email = email.strip().lower()
    result = await session.execute(select(Customer).where(Customer.email == email))
    customer = result.scalar_one_or_none()

    if (
        customer is None
        or customer.portal_password_hash is None
        or not verify_password(password, customer.portal_password_hash)
    ):
        raise InvalidCredentialsError()

    token, expires_in = create_access_token(subject=str(customer.id), extra_claims={"typ": "customer"})
    return token, expires_in, customer


async def get_customer_by_id(session: AsyncSession, customer_id: str) -> Customer | None:
    try:
        parsed_id = uuid.UUID(customer_id)
    except (ValueError, TypeError):
        return None
    result = await session.execute(select(Customer).where(Customer.id == parsed_id))
    return result.scalar_one_or_none()
