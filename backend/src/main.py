import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.db import async_session_factory
from src.routers import (
    audit_log,
    auth,
    branding,
    channels,
    customers,
    dashboard,
    integrations_admin,
    integrations_api,
    kb_articles,
    notifications,
    org,
    portal,
    public,
    quick_replies,
    reports,
    roles,
    sla_policies,
    tasks,
    tickets,
    users,
)

from src.seed import seed_admin_user, seed_branding_configuration, seed_sample_org_data
from src.services.email_service import poll_forever
from src.services.escalation_service import run_forever as run_escalation_forever
from src.services.webhook_service import run_forever as run_webhook_forever


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with async_session_factory() as session:
        await seed_admin_user(session)
        await seed_sample_org_data(session)
        await seed_branding_configuration(session)

    poll_task = asyncio.create_task(poll_forever())
    escalation_task = asyncio.create_task(run_escalation_forever())
    webhook_task = asyncio.create_task(run_webhook_forever())
    yield
    for task in (poll_task, escalation_task, webhook_task):
        task.cancel()
    for task in (poll_task, escalation_task, webhook_task):
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(title="Customer Support CRM API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5732"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router)
app.include_router(org.router)
app.include_router(customers.router)
app.include_router(tickets.router)
app.include_router(tickets.lookups_router)
app.include_router(users.router)
app.include_router(dashboard.router)
app.include_router(tasks.router)
app.include_router(quick_replies.router)
app.include_router(public.router)
app.include_router(channels.router)
app.include_router(sla_policies.router)
app.include_router(notifications.router)
app.include_router(kb_articles.router)
app.include_router(portal.router)
app.include_router(reports.router)
app.include_router(roles.router)
app.include_router(audit_log.router)
app.include_router(integrations_admin.router)
app.include_router(integrations_api.router)
app.include_router(branding.router)



@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
