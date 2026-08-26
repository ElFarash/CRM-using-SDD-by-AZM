import asyncio
import os
import uuid
from pathlib import Path
from typing import BinaryIO

STORAGE_DIR = Path(os.getenv("ATTACHMENT_STORAGE_DIR", "/app/attachments"))

ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
}

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


def validate_file(content_type: str | None, size_bytes: int) -> None:
    if size_bytes <= 0 or size_bytes > MAX_FILE_SIZE_BYTES:
        raise ValueError("File is empty or exceeds the maximum allowed size of 10 MB.")
    if not content_type or content_type not in ALLOWED_CONTENT_TYPES:
        raise ValueError("File content type is not allowed.")


def save_attachment_file_sync(content: bytes) -> str:
    STORAGE_DIR.mkdir(parents=True, exist_ok=True)
    key = f"{uuid.uuid4().hex}"
    file_path = STORAGE_DIR / key
    file_path.write_bytes(content)
    return key


async def save_attachment_file(content: bytes) -> str:
    return await asyncio.to_thread(save_attachment_file_sync, content)


def get_attachment_file_path(key: str) -> Path:
    file_path = STORAGE_DIR / key
    if not file_path.exists():
        raise FileNotFoundError("Attachment file not found on storage.")
    return file_path
