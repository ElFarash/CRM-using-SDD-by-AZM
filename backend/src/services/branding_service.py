import asyncio
import uuid
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.branding_configuration import BrandingConfiguration
from src.models.user import User
from src.services import audit_service
from src.services.attachment_storage import STORAGE_DIR

BRANDING_SUBDIR = "branding"

ALLOWED_LOGO_CONTENT_TYPES = {"image/png", "image/jpeg", "image/svg+xml"}
MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024  # 2 MB


def _validate_logo_file(content_type: str | None, size_bytes: int) -> None:
    if size_bytes <= 0 or size_bytes > MAX_LOGO_SIZE_BYTES:
        raise ValueError("Logo file is empty or exceeds the maximum allowed size of 2 MB.")
    if not content_type or content_type not in ALLOWED_LOGO_CONTENT_TYPES:
        raise ValueError("Logo file type is not allowed. Supported types: PNG, JPEG, SVG.")


_EXTENSION_BY_CONTENT_TYPE = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/svg+xml": ".svg",
}


def _save_logo_file_sync(content: bytes, content_type: str) -> str:
    branding_dir = STORAGE_DIR / BRANDING_SUBDIR
    branding_dir.mkdir(parents=True, exist_ok=True)
    extension = _EXTENSION_BY_CONTENT_TYPE[content_type]
    key = f"{BRANDING_SUBDIR}/{uuid.uuid4().hex}{extension}"
    file_path = STORAGE_DIR / key
    file_path.write_bytes(content)
    return key


async def _save_logo_file(content: bytes, content_type: str) -> str:
    return await asyncio.to_thread(_save_logo_file_sync, content, content_type)


def get_logo_file_path(logo_path: str) -> Path:
    file_path = STORAGE_DIR / logo_path
    if not file_path.exists():
        raise FileNotFoundError("Logo file not found on storage.")
    return file_path


async def get_active(session: AsyncSession) -> BrandingConfiguration:
    """Returns the single seeded branding_configuration row. There is exactly one row in
    this table by construction (seeded once in seed.py; update() never inserts)."""
    result = await session.execute(select(BrandingConfiguration).limit(1))
    config = result.scalar_one_or_none()
    if config is None:
        # Defensive fallback in case seeding hasn't run yet (e.g. a fresh test DB) — create
        # the singleton row on first access rather than erroring, since GET /api/branding is
        # public and must never 500 for an unconfigured instance.
        config = BrandingConfiguration(logo_path=None, primary_color_hex=None)
        session.add(config)
        await session.commit()
        await session.refresh(config)
    return config


async def update(
    session: AsyncSession,
    logo_file: UploadFile | None,
    primary_color_hex: str | None,
    remove_logo: bool,
    remove_color: bool,
    actor: User,
) -> BrandingConfiguration:
    config = await get_active(session)

    changes: dict = {}

    if logo_file is not None:
        content = await logo_file.read()
        size_bytes = len(content)
        _validate_logo_file(logo_file.content_type, size_bytes)
        new_logo_path = await _save_logo_file(content, logo_file.content_type)
        changes["logo_path"] = {"old": config.logo_path, "new": new_logo_path}
        config.logo_path = new_logo_path
    elif remove_logo and config.logo_path is not None:
        changes["logo_path"] = {"old": config.logo_path, "new": None}
        config.logo_path = None

    if primary_color_hex is not None:
        changes["primary_color_hex"] = {"old": config.primary_color_hex, "new": primary_color_hex}
        config.primary_color_hex = primary_color_hex
    elif remove_color and config.primary_color_hex is not None:
        changes["primary_color_hex"] = {"old": config.primary_color_hex, "new": None}
        config.primary_color_hex = None

    config.updated_by_user_id = actor.id

    await audit_service.log(session, actor, "branding_configuration", config.id, "update", changes or None)

    await session.commit()
    await session.refresh(config)
    return config
