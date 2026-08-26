import uuid
from datetime import datetime, timezone

import httpx
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.config import settings
from src.db import async_session_factory
from src.models.customer import Customer
from src.models.erp_sync_run import ErpSyncRun
from src.models.user import User
from src.services import audit_service

FETCH_TIMEOUT_SECONDS = 15.0


async def _get_run_or_404(session: AsyncSession, run_id: uuid.UUID) -> ErpSyncRun | None:
    result = await session.execute(select(ErpSyncRun).where(ErpSyncRun.id == run_id))
    return result.scalar_one_or_none()


async def start_run(session: AsyncSession, triggered_by: User | None) -> ErpSyncRun:
    """Creates the ErpSyncRun row synchronously so the admin endpoint can return it (with
    status='running') before the background task begins fetching (contracts/admin-api.md's
    202 response)."""
    run = ErpSyncRun(
        status="running",
        started_at=datetime.now(timezone.utc),
        triggered_by_user_id=triggered_by.id if triggered_by is not None else None,
    )
    session.add(run)
    await session.flush()
    await audit_service.log(session, triggered_by, "erp_sync_job", run.id, "create", None)
    await session.commit()
    await session.refresh(run)
    return run


def _validate_record(record: dict) -> str | None:
    """Returns an error reason string if the record is invalid, else None."""
    if not record.get("id"):
        return "Missing required field 'id'."
    if not record.get("name") or not str(record.get("name")).strip():
        return "Missing required field 'name'."
    return None


async def _upsert_record(session: AsyncSession, record: dict) -> str:
    """Upserts one ERP source record by external_source_id (FR-009). Returns 'created' or
    'updated'. Flushes (not commits) — caller commits per-record so a later failure never
    rolls back already-processed records in the same run (FR-012)."""
    source_id = str(record["id"])
    result = await session.execute(
        select(Customer).where(Customer.external_source_id == source_id)
    )
    customer = result.scalar_one_or_none()

    now = datetime.now(timezone.utc)
    name = str(record["name"]).strip()
    email = (record.get("email") or "").strip() or None
    phone = (record.get("phone") or "").strip() or None
    company = (record.get("company") or "").strip() or None

    if customer is None:
        customer = Customer(
            name=name,
            email=email.lower() if email else None,
            phone=phone,
            company=company,
            external_source_id=source_id,
            last_synced_at=now,
        )
        session.add(customer)
        await session.flush()
        return "created"
    else:
        # ERP is the system of record for the fields it owns — sync overwrites any manual
        # edit made between runs (spec.md Assumptions).
        customer.name = name
        customer.email = email.lower() if email else customer.email
        customer.phone = phone or customer.phone
        customer.company = company
        customer.last_synced_at = now
        await session.flush()
        return "updated"


async def run_sync(run_id: uuid.UUID) -> None:
    """Executes one ERP sync run as a background task (FR-008). Opens its own session (the
    request-scoped session is closed by the time this background task runs) — same pattern
    as escalation_service.run_check using async_session_factory directly.

    Per-record failures are caught individually and recorded in `errors`/`skipped_count`
    without rolling back already-committed records earlier in the same run (FR-012). A
    failure to reach the ERP source at all fails the whole run cleanly, leaving existing
    customer data untouched (spec.md edge case)."""
    async with async_session_factory() as session:
        run = await _get_run_or_404(session, run_id)
        if run is None:
            return

        if not settings.erp_source_url:
            run.status = "failed"
            run.finished_at = datetime.now(timezone.utc)
            run.errors = [{"source_record_id": None, "reason": "erp_source_url is not configured."}]
            await session.commit()
            return

        try:
            async with httpx.AsyncClient(timeout=FETCH_TIMEOUT_SECONDS) as client:
                response = await client.get(settings.erp_source_url)
                response.raise_for_status()
                records = response.json()
        except Exception as exc:
            run.status = "failed"
            run.finished_at = datetime.now(timezone.utc)
            run.errors = [{"source_record_id": None, "reason": f"Failed to fetch ERP source: {exc}"}]
            await session.commit()
            return

        if not isinstance(records, list):
            run.status = "failed"
            run.finished_at = datetime.now(timezone.utc)
            run.errors = [{"source_record_id": None, "reason": "ERP source did not return a JSON array."}]
            await session.commit()
            return

        created_count = 0
        updated_count = 0
        skipped_count = 0
        errors: list[dict] = []

        for record in records:
            if not isinstance(record, dict):
                skipped_count += 1
                errors.append({"source_record_id": None, "reason": "Record is not a JSON object."})
                continue

            error_reason = _validate_record(record)
            if error_reason is not None:
                skipped_count += 1
                errors.append({"source_record_id": record.get("id"), "reason": error_reason})
                continue

            try:
                outcome = await _upsert_record(session, record)
                await session.commit()
                if outcome == "created":
                    created_count += 1
                else:
                    updated_count += 1
            except Exception as exc:
                await session.rollback()
                skipped_count += 1
                errors.append({"source_record_id": record.get("id"), "reason": str(exc)})

        run = await _get_run_or_404(session, run_id)
        run.status = "succeeded"
        run.finished_at = datetime.now(timezone.utc)
        run.created_count = created_count
        run.updated_count = updated_count
        run.skipped_count = skipped_count
        run.errors = errors or None
        await session.commit()


async def list_runs(session: AsyncSession, page: int = 1, page_size: int = 50) -> tuple[list[ErpSyncRun], int]:
    count_result = await session.execute(select(func.count()).select_from(ErpSyncRun))
    total = count_result.scalar_one()

    stmt = (
        select(ErpSyncRun)
        .order_by(ErpSyncRun.started_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    result = await session.execute(stmt)
    return list(result.scalars().all()), total


async def get_run_by_id(session: AsyncSession, run_id: uuid.UUID) -> ErpSyncRun:
    run = await _get_run_or_404(session, run_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sync run not found.")
    return run
