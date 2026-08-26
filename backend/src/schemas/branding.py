from datetime import datetime

from pydantic import BaseModel


class BrandingOut(BaseModel):
    logo_url: str | None
    primary_color_hex: str | None
    updated_at: datetime

    model_config = {"from_attributes": True}


class BrandingUpdate(BaseModel):
    """Form fields accompanying the PATCH /api/branding multipart request. The optional
    `logo` UploadFile itself is a separate form part, handled directly in the router (not
    part of this schema, consistent with how customers.py's attachment upload endpoint
    accepts `UploadFile = File(...)` outside of any Pydantic body schema)."""

    primary_color_hex: str | None = None
    remove_logo: bool = False
    remove_color: bool = False
