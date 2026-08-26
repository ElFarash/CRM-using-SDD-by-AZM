import uuid
from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.security.permissions import require_permission
from src.schemas.customer import (
    CustomerAttachmentListResponse,
    CustomerAttachmentOut,
    CustomerCreate,
    CustomerInteractionCreate,
    CustomerInteractionListResponse,
    CustomerInteractionOut,
    CustomerListResponse,
    CustomerNoteCreate,
    CustomerNoteListResponse,
    CustomerNoteOut,
    CustomerOut,
    CustomerUpdate,
)
from src.services import (
    customer_attachment_service,
    customer_interaction_service,
    customer_note_service,
    customer_service,
)

router = APIRouter(prefix="/api/customers", tags=["customers"])


# --- Customer CRUD ---

@router.post("", response_model=CustomerOut, status_code=status.HTTP_201_CREATED)
async def create_customer(
    data: CustomerCreate,
    current_user: User = Depends(require_permission("customers:create")),
    db: AsyncSession = Depends(get_db),
) -> CustomerOut:
    customer = await customer_service.create_customer(db, data, current_user)
    return CustomerOut.model_validate(customer)


@router.get("", response_model=CustomerListResponse)
async def list_customers(
    q: str | None = None,
    department_id: uuid.UUID | None = None,
    branch_id: uuid.UUID | None = None,
    _: User = Depends(require_permission("customers:read")),
    db: AsyncSession = Depends(get_db),
) -> CustomerListResponse:
    customers = await customer_service.list_customers(
        db, q=q, department_id=department_id, branch_id=branch_id
    )
    return CustomerListResponse(items=[CustomerOut.model_validate(c) for c in customers])


@router.get("/{customer_id}", response_model=CustomerOut)
async def get_customer(
    customer_id: uuid.UUID,
    _: User = Depends(require_permission("customers:read")),
    db: AsyncSession = Depends(get_db),
) -> CustomerOut:
    customer = await customer_service.get_customer_by_id(db, customer_id)
    return CustomerOut.model_validate(customer)


@router.patch("/{customer_id}", response_model=CustomerOut)
async def update_customer(
    customer_id: uuid.UUID,
    data: CustomerUpdate,
    current_user: User = Depends(require_permission("customers:update")),
    db: AsyncSession = Depends(get_db),
) -> CustomerOut:
    customer = await customer_service.update_customer(db, customer_id, data, current_user)
    return CustomerOut.model_validate(customer)


# --- Customer Notes ---

@router.post("/{customer_id}/notes", response_model=CustomerNoteOut, status_code=status.HTTP_201_CREATED)
async def add_customer_note(
    customer_id: uuid.UUID,
    data: CustomerNoteCreate,
    current_user: User = Depends(require_permission("customers:update")),
    db: AsyncSession = Depends(get_db),
) -> CustomerNoteOut:
    note = await customer_note_service.add_note(db, customer_id, data.text, current_user.id)
    return CustomerNoteOut.model_validate(note)


@router.get("/{customer_id}/notes", response_model=CustomerNoteListResponse)
async def list_customer_notes(
    customer_id: uuid.UUID,
    _: User = Depends(require_permission("customers:read")),
    db: AsyncSession = Depends(get_db),
) -> CustomerNoteListResponse:
    notes = await customer_note_service.list_notes(db, customer_id)
    return CustomerNoteListResponse(items=[CustomerNoteOut.model_validate(n) for n in notes])


# --- Customer Attachments ---

@router.post("/{customer_id}/attachments", response_model=CustomerAttachmentOut, status_code=status.HTTP_201_CREATED)
async def upload_customer_attachment(
    customer_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(require_permission("customers:update")),
    db: AsyncSession = Depends(get_db),
) -> CustomerAttachmentOut:
    attachment = await customer_attachment_service.upload_attachment(
        db, customer_id, file, current_user.id
    )
    return CustomerAttachmentOut.model_validate(attachment)


@router.get("/{customer_id}/attachments", response_model=CustomerAttachmentListResponse)
async def list_customer_attachments(
    customer_id: uuid.UUID,
    _: User = Depends(require_permission("customers:read")),
    db: AsyncSession = Depends(get_db),
) -> CustomerAttachmentListResponse:
    attachments = await customer_attachment_service.list_attachments(db, customer_id)
    return CustomerAttachmentListResponse(
        items=[CustomerAttachmentOut.model_validate(a) for a in attachments]
    )


@router.get("/{customer_id}/attachments/{attachment_id}/download")
async def download_customer_attachment(
    customer_id: uuid.UUID,
    attachment_id: uuid.UUID,
    _: User = Depends(require_permission("customers:read")),
    db: AsyncSession = Depends(get_db),
):
    attachment, file_path = await customer_attachment_service.get_attachment_download(
        db, customer_id, attachment_id
    )
    return FileResponse(
        path=file_path,
        media_type=attachment.content_type,
        filename=attachment.original_filename,
    )


# --- Customer Interactions ---

@router.post("/{customer_id}/interactions", response_model=CustomerInteractionOut, status_code=status.HTTP_201_CREATED)
async def add_customer_interaction(
    customer_id: uuid.UUID,
    data: CustomerInteractionCreate,
    current_user: User = Depends(require_permission("customers:update")),
    db: AsyncSession = Depends(get_db),
) -> CustomerInteractionOut:
    interaction = await customer_interaction_service.add_interaction(
        db, customer_id, data.description, current_user.id
    )
    return CustomerInteractionOut.model_validate(interaction)


@router.get("/{customer_id}/interactions", response_model=CustomerInteractionListResponse)
async def list_customer_interactions(
    customer_id: uuid.UUID,
    _: User = Depends(require_permission("customers:read")),
    db: AsyncSession = Depends(get_db),
) -> CustomerInteractionListResponse:
    interactions = await customer_interaction_service.list_interactions(db, customer_id)
    return CustomerInteractionListResponse(
        items=[CustomerInteractionOut.model_validate(i) for i in interactions]
    )
