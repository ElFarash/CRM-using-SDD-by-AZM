import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.models.branch import Branch
from src.models.department import Department
from src.models.ticket import Ticket
from src.models.user import User
from src.schemas.org import OrgItemUpdate

_CLOSED_STATUS = "closed"


async def _department_assigned_user_count(session: AsyncSession, department_id: uuid.UUID) -> int:
    result = await session.execute(
        select(func.count())
        .select_from(User)
        .where(User.department_id == department_id, User.is_active.is_(True))
    )
    return result.scalar_one()


async def _department_open_ticket_count(session: AsyncSession, department_id: uuid.UUID) -> int:
    result = await session.execute(
        select(func.count())
        .select_from(Ticket)
        .where(Ticket.department_id == department_id, Ticket.status != _CLOSED_STATUS)
    )
    return result.scalar_one()


async def _branch_assigned_user_count(session: AsyncSession, branch_id: uuid.UUID) -> int:
    result = await session.execute(
        select(func.count())
        .select_from(User)
        .where(User.branch_id == branch_id, User.is_active.is_(True))
    )
    return result.scalar_one()


async def _branch_open_ticket_count(session: AsyncSession, branch_id: uuid.UUID) -> int:
    result = await session.execute(
        select(func.count())
        .select_from(Ticket)
        .where(Ticket.branch_id == branch_id, Ticket.status != _CLOSED_STATUS)
    )
    return result.scalar_one()


async def department_assignment_summary(session: AsyncSession, department_id: uuid.UUID) -> dict:
    return {
        "assigned_user_count": await _department_assigned_user_count(session, department_id),
        "open_ticket_count": await _department_open_ticket_count(session, department_id),
    }


async def branch_assignment_summary(session: AsyncSession, branch_id: uuid.UUID) -> dict:
    return {
        "assigned_user_count": await _branch_assigned_user_count(session, branch_id),
        "open_ticket_count": await _branch_open_ticket_count(session, branch_id),
    }


async def list_departments(session: AsyncSession, include_inactive: bool = False) -> list[dict]:
    stmt = select(Department).order_by(Department.name)
    if not include_inactive:
        stmt = stmt.where(Department.is_active.is_(True))
    result = await session.execute(stmt)
    departments = list(result.scalars().all())

    items = []
    for department in departments:
        summary = await department_assignment_summary(session, department.id)
        items.append(
            {
                "id": department.id,
                "name": department.name,
                "code": department.code,
                "is_active": department.is_active,
                "assigned_user_count": summary["assigned_user_count"],
                "open_ticket_count": summary["open_ticket_count"],
                "warning": None,
            }
        )
    return items


async def list_branches(session: AsyncSession, include_inactive: bool = False) -> list[dict]:
    stmt = select(Branch).order_by(Branch.name)
    if not include_inactive:
        stmt = stmt.where(Branch.is_active.is_(True))
    result = await session.execute(stmt)
    branches = list(result.scalars().all())

    items = []
    for branch in branches:
        summary = await branch_assignment_summary(session, branch.id)
        items.append(
            {
                "id": branch.id,
                "name": branch.name,
                "code": branch.code,
                "is_active": branch.is_active,
                "assigned_user_count": summary["assigned_user_count"],
                "open_ticket_count": summary["open_ticket_count"],
                "warning": None,
            }
        )
    return items


async def create_department(session: AsyncSession, name: str, code: str) -> dict:
    department = Department(name=name.strip(), code=code.strip())
    session.add(department)
    try:
        await session.commit()
        await session.refresh(department)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A department with this name or code already exists.",
        )
    return {
        "id": department.id,
        "name": department.name,
        "code": department.code,
        "is_active": department.is_active,
        "assigned_user_count": 0,
        "open_ticket_count": 0,
        "warning": None,
    }


async def _get_department_or_404(session: AsyncSession, department_id: uuid.UUID) -> Department:
    result = await session.execute(select(Department).where(Department.id == department_id))
    department = result.scalar_one_or_none()
    if department is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found.")
    return department


async def update_department(
    session: AsyncSession, department_id: uuid.UUID, data: OrgItemUpdate
) -> dict:
    department = await _get_department_or_404(session, department_id)
    update_dict = data.model_dump(exclude_unset=True)

    # FR-011: compute the assignment summary BEFORE applying the update, so a deactivation
    # (is_active: False) can be judged against the assignments that existed at the moment of
    # the request — the deactivation itself does not clear these assignments.
    summary = await department_assignment_summary(session, department_id)
    is_deactivating = "is_active" in update_dict and update_dict["is_active"] is False
    warning = None
    if is_deactivating and (summary["assigned_user_count"] > 0 or summary["open_ticket_count"] > 0):
        warning = summary

    for key, value in update_dict.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(department, key, value)
    try:
        await session.commit()
        await session.refresh(department)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A department with this name or code already exists.",
        )

    post_summary = await department_assignment_summary(session, department_id)
    return {
        "id": department.id,
        "name": department.name,
        "code": department.code,
        "is_active": department.is_active,
        "assigned_user_count": post_summary["assigned_user_count"],
        "open_ticket_count": post_summary["open_ticket_count"],
        "warning": warning,
    }


async def create_branch(session: AsyncSession, name: str, code: str) -> dict:
    branch = Branch(name=name.strip(), code=code.strip())
    session.add(branch)
    try:
        await session.commit()
        await session.refresh(branch)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A branch with this name or code already exists.",
        )
    return {
        "id": branch.id,
        "name": branch.name,
        "code": branch.code,
        "is_active": branch.is_active,
        "assigned_user_count": 0,
        "open_ticket_count": 0,
        "warning": None,
    }


async def _get_branch_or_404(session: AsyncSession, branch_id: uuid.UUID) -> Branch:
    result = await session.execute(select(Branch).where(Branch.id == branch_id))
    branch = result.scalar_one_or_none()
    if branch is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Branch not found.")
    return branch


async def update_branch(session: AsyncSession, branch_id: uuid.UUID, data: OrgItemUpdate) -> dict:
    branch = await _get_branch_or_404(session, branch_id)
    update_dict = data.model_dump(exclude_unset=True)

    summary = await branch_assignment_summary(session, branch_id)
    is_deactivating = "is_active" in update_dict and update_dict["is_active"] is False
    warning = None
    if is_deactivating and (summary["assigned_user_count"] > 0 or summary["open_ticket_count"] > 0):
        warning = summary

    for key, value in update_dict.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(branch, key, value)
    try:
        await session.commit()
        await session.refresh(branch)
    except IntegrityError:
        await session.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A branch with this name or code already exists.",
        )

    post_summary = await branch_assignment_summary(session, branch_id)
    return {
        "id": branch.id,
        "name": branch.name,
        "code": branch.code,
        "is_active": branch.is_active,
        "assigned_user_count": post_summary["assigned_user_count"],
        "open_ticket_count": post_summary["open_ticket_count"],
        "warning": warning,
    }
