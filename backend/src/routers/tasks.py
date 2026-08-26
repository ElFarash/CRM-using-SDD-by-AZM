import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.routers.auth import get_current_user
from src.security.permissions import require_permission
from src.schemas.task import TaskCompletionUpdate, TaskCreate, TaskListResponse, TaskOut
from src.services import task_service

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.post("", response_model=TaskOut, status_code=201)
async def create_task(
    data: TaskCreate,
    current_user: User = Depends(require_permission("tasks:manage")),
    db: AsyncSession = Depends(get_db),
) -> TaskOut:
    task = await task_service.create_task(db, data, current_user.id)
    return TaskOut.model_validate(task)


@router.get("", response_model=TaskListResponse)
async def list_tasks(
    current_user: User = Depends(require_permission("tasks:read")),
    db: AsyncSession = Depends(get_db),
) -> TaskListResponse:
    tasks = await task_service.list_tasks(db, current_user.id)
    return TaskListResponse(items=[TaskOut.model_validate(t) for t in tasks])


@router.patch("/{task_id}/completion", response_model=TaskOut)
async def set_task_completion(
    task_id: uuid.UUID,
    data: TaskCompletionUpdate,
    current_user: User = Depends(require_permission("tasks:manage")),
    db: AsyncSession = Depends(get_db),
) -> TaskOut:
    task = await task_service.set_completion(db, task_id, current_user.id, data.is_complete)
    return TaskOut.model_validate(task)
