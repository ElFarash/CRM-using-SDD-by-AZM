import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.models.task import Task
from src.schemas.task import TaskCreate

_TASK_LOAD_OPTIONS = (selectinload(Task.ticket), selectinload(Task.customer))


async def create_task(session: AsyncSession, data: TaskCreate, owner_id: uuid.UUID) -> Task:
    task = Task(
        title=data.title.strip(),
        due_date=data.due_date,
        is_complete=False,
        owner_id=owner_id,
        ticket_id=data.ticket_id,
        customer_id=data.customer_id,
    )
    session.add(task)
    await session.commit()
    return await get_task_by_id(session, task.id, owner_id)


async def list_tasks(session: AsyncSession, owner_id: uuid.UUID) -> list[Task]:
    result = await session.execute(
        select(Task)
        .options(*_TASK_LOAD_OPTIONS)
        .where(Task.owner_id == owner_id)
        .order_by(Task.due_date.asc())
    )
    return list(result.scalars().all())


async def get_task_by_id(session: AsyncSession, task_id: uuid.UUID, owner_id: uuid.UUID) -> Task:
    result = await session.execute(
        select(Task)
        .options(*_TASK_LOAD_OPTIONS)
        .where(Task.id == task_id, Task.owner_id == owner_id)
    )
    task = result.scalar_one_or_none()
    if task is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found.")
    return task


async def set_completion(
    session: AsyncSession, task_id: uuid.UUID, owner_id: uuid.UUID, is_complete: bool
) -> Task:
    task = await get_task_by_id(session, task_id, owner_id)
    task.is_complete = is_complete
    await session.commit()
    return await get_task_by_id(session, task_id, owner_id)
