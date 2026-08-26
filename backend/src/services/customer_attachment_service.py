import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.customer_attachment import CustomerAttachment
from src.services.attachment_storage import (
    get_attachment_file_path,
    save_attachment_file,
    validate_file,
)
from src.services.customer_service import get_customer_by_id


async def upload_attachment(
    session: AsyncSession,
    customer_id: uuid.UUID,
    file: UploadFile,
    uploader_id: uuid.UUID,
) -> CustomerAttachment:
    await get_customer_by_id(session, customer_id)

    content = await file.read()
    size_bytes = len(content)

    try:
        validate_file(file.content_type, size_bytes)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="File is empty, too large, or not an allowed type.",
        )

    storage_key = await save_attachment_file(content)

    attachment = CustomerAttachment(
        customer_id=customer_id,
        original_filename=file.filename or "attachment",
        storage_key=storage_key,
        content_type=file.content_type or "application/octet-stream",
        size_bytes=size_bytes,
        uploader_id=uploader_id,
    )
    session.add(attachment)
    await session.commit()

    result = await session.execute(
        select(CustomerAttachment)
        .options(selectinload(CustomerAttachment.uploader))
        .where(CustomerAttachment.id == attachment.id)
    )
    return result.scalar_one()


async def list_attachments(
    session: AsyncSession, customer_id: uuid.UUID
) -> list[CustomerAttachment]:
    await get_customer_by_id(session, customer_id)

    result = await session.execute(
        select(CustomerAttachment)
        .options(selectinload(CustomerAttachment.uploader))
        .where(CustomerAttachment.customer_id == customer_id)
        .order_by(CustomerAttachment.created_at.desc())
    )
    return list(result.scalars().all())


async def get_attachment_download(
    session: AsyncSession, customer_id: uuid.UUID, attachment_id: uuid.UUID
) -> tuple[CustomerAttachment, Path]:
    await get_customer_by_id(session, customer_id)

    result = await session.execute(
        select(CustomerAttachment).where(
            CustomerAttachment.id == attachment_id,
            CustomerAttachment.customer_id == customer_id,
        )
    )
    attachment = result.scalar_one_or_none()
    if not attachment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attachment not found.",
        )

    try:
        file_path = get_attachment_file_path(attachment.storage_key)
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attachment not found.",
        )

    return attachment, file_path
