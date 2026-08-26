from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.db import get_db
from src.models.user import User
from src.routers.auth import get_current_user
from src.security.permissions import require_permission
from src.schemas.dashboard import DashboardResponse
from src.schemas.ticket import TicketOut
from src.services import dashboard_service

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("", response_model=DashboardResponse)
async def get_dashboard(
    current_user: User = Depends(require_permission("tickets:read")),
    db: AsyncSession = Depends(get_db),
) -> DashboardResponse:
    data = await dashboard_service.get_dashboard(db, current_user.id)
    return DashboardResponse(
        tickets=[TicketOut.model_validate(t) for t in data["tickets"]],
        counts_by_status=data["counts_by_status"],
        counts_by_priority=data["counts_by_priority"],
    )
