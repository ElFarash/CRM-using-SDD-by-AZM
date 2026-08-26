import mimetypes

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.schemas.branding import BrandingOut
from src.security.permissions import require_permission
from src.services import branding_service

router = APIRouter(prefix="/api/branding", tags=["branding"])


def _to_branding_out(config) -> BrandingOut:
    logo_url = "/api/branding/logo" if config.logo_path else None
    return BrandingOut(
        logo_url=logo_url,
        primary_color_hex=config.primary_color_hex,
        updated_at=config.updated_at,
    )


@router.get("", response_model=BrandingOut)
async def get_branding(db: AsyncSession = Depends(get_db)) -> BrandingOut:
    """Deliberately public/unauthenticated (research.md) — the login screen and public
    customer portal need branding before any authentication exists. No Depends(get_current_user)
    or Depends(require_permission(...)) here by design."""
    config = await branding_service.get_active(db)
    return _to_branding_out(config)


@router.get("/logo")
async def get_branding_logo(db: AsyncSession = Depends(get_db)):
    """Serves the configured logo file bytes. Public, same rationale as GET /api/branding —
    an <img src="/api/branding/logo"> must be loadable pre-authentication."""
    config = await branding_service.get_active(db)
    if not config.logo_path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No logo configured.")

    file_path = branding_service.get_logo_file_path(config.logo_path)
    media_type, _ = mimetypes.guess_type(str(file_path))
    return FileResponse(path=file_path, media_type=media_type or "application/octet-stream")


@router.patch("", response_model=BrandingOut)
async def update_branding(
    logo: UploadFile | None = File(default=None),
    primary_color_hex: str | None = Form(default=None),
    remove_logo: bool = Form(default=False),
    remove_color: bool = Form(default=False),
    current_user: User = Depends(require_permission("config:manage")),
    db: AsyncSession = Depends(get_db),
) -> BrandingOut:
    try:
        config = await branding_service.update(
            db,
            logo_file=logo,
            primary_color_hex=primary_color_hex,
            remove_logo=remove_logo,
            remove_color=remove_color,
            actor=current_user,
        )
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(e))

    return _to_branding_out(config)
