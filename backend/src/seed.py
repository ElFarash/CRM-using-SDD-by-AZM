from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.config import settings
from src.models.branch import Branch
from src.models.branding_configuration import BrandingConfiguration
from src.models.department import Department
from src.models.rbac import Permission, Role
from src.models.user import User
from src.security.hashing import hash_password

# Seeded permission codes, per research.md's "Decision: Permission granularity" section.
PERMISSIONS: list[tuple[str, str]] = [
    ("tickets:read", "View tickets"),
    ("tickets:create", "Create tickets"),
    ("tickets:update", "Update tickets"),
    ("tickets:delete", "Delete tickets"),
    ("tickets:assign", "Assign tickets to agents"),
    ("customers:read", "View customers"),
    ("customers:create", "Create customers"),
    ("customers:update", "Update customers"),
    ("customers:delete", "Delete customers"),
    ("users:read", "View users"),
    ("users:create", "Create users"),
    ("users:update", "Update users"),
    ("users:deactivate", "Deactivate users"),
    ("kb:read", "View knowledge-base articles"),
    ("kb:create", "Create knowledge-base articles"),
    ("kb:update", "Update knowledge-base articles"),
    ("kb:delete", "Delete knowledge-base articles"),
    ("tasks:read", "View tasks"),
    ("tasks:manage", "Create, update, and manage tasks"),
    ("reports:view", "View reports"),
    ("config:view", "View system configuration (categories, priorities, SLA policies, canned replies, departments, branches)"),
    ("config:manage", "Manage system configuration (categories, priorities, SLA policies, canned replies, departments, branches)"),
    ("roles:manage", "Manage roles, permissions, and user-role assignments"),
    ("audit:view", "View the audit log"),
    ("integrations:manage", "Manage API keys, webhooks, and ERP sync (Integrations)"),
    ("integrations:read", "View API keys, webhooks, and ERP sync history (Integrations)"),
]

# Agent gets the day-to-day operational set: tickets:* except delete, customers:* except
# delete, kb:read, tasks:read, config:view (research.md).
AGENT_PERMISSION_CODES = {
    "tickets:read", "tickets:create", "tickets:update", "tickets:assign",
    "customers:read", "customers:create", "customers:update",
    "kb:read",
    "tasks:read",
    "config:view",
}

# Supervisor gets everything Agent gets, plus tasks:manage, audit:view, reports:view,
# config:view, and users:read (research.md).
SUPERVISOR_PERMISSION_CODES = AGENT_PERMISSION_CODES | {
    "tasks:manage",
    "audit:view",
    "reports:view",
    "users:read",
}

# Admin gets every permission including roles:manage (research.md).
ADMIN_PERMISSION_CODES = {code for code, _ in PERMISSIONS}


async def seed_permissions_and_roles(session: AsyncSession) -> None:
    """Seed the static permission table and the default Admin/Supervisor/Agent roles.
    Idempotent — safe to call on every startup."""
    existing_codes_result = await session.execute(select(Permission.code))
    existing_codes = set(existing_codes_result.scalars().all())

    for code, description in PERMISSIONS:
        if code not in existing_codes:
            session.add(Permission(code=code, description=description))
    await session.commit()

    all_permissions_result = await session.execute(select(Permission))
    permissions_by_code = {p.code: p for p in all_permissions_result.scalars().all()}

    async def _ensure_role(name: str, description: str, codes: set[str]) -> None:
        result = await session.execute(
            select(Role).options(selectinload(Role.permissions)).where(Role.name == name)
        )
        role = result.scalar_one_or_none()
        if role is None:
            role = Role(name=name, description=description, is_active=True)
            session.add(role)
        role.permissions = [permissions_by_code[c] for c in codes if c in permissions_by_code]

    await _ensure_role("Admin", "Full system access, including role and permission management.", ADMIN_PERMISSION_CODES)
    await _ensure_role("Supervisor", "Operational oversight: tasks, reports, audit log, and user visibility.", SUPERVISOR_PERMISSION_CODES)
    await _ensure_role("Agent", "Day-to-day ticket and customer handling.", AGENT_PERMISSION_CODES)
    await session.commit()


async def seed_admin_user(session: AsyncSession) -> None:
    await seed_permissions_and_roles(session)

    result = await session.execute(select(User).where(User.email == settings.seed_admin_email))
    admin = result.scalar_one_or_none()

    if admin is None:
        admin = User(
            email=settings.seed_admin_email,
            full_name="Administrator",
            password_hash=hash_password(settings.seed_admin_password),
            is_active=True,
            preferred_language="en",
        )
        session.add(admin)
        await session.commit()
        await session.refresh(admin)

    # The seeded admin user MUST be assigned the Admin role, so the system is never
    # bootstrapped into a state with no usable Admin account (research.md).
    admin_role_result = await session.execute(select(Role).where(Role.name == "Admin"))
    admin_role = admin_role_result.scalar_one_or_none()
    if admin_role is not None:
        user_roles_result = await session.execute(
            select(User).options(selectinload(User.roles)).where(User.id == admin.id)
        )
        admin_with_roles = user_roles_result.scalar_one()
        if admin_role.id not in {r.id for r in admin_with_roles.roles}:
            admin_with_roles.roles.append(admin_role)
            await session.commit()


async def seed_sample_org_data(session: AsyncSession) -> None:
    """Populate a few sample Departments/Branches for manual quickstart validation."""
    existing = await session.execute(select(Department))
    if existing.scalars().first() is not None:
        return

    session.add_all(
        [
            Department(name="Customer Support", code="CS"),
            Department(name="Sales", code="SALES"),
            Branch(name="Head Office", code="HQ"),
            Branch(name="Downtown Branch", code="DT"),
        ]
    )
    await session.commit()


async def seed_branding_configuration(session: AsyncSession) -> None:
    """Seed the single default BrandingConfiguration row (no logo, default color).
    Idempotent — only inserts if no row exists yet (research.md singleton pattern)."""
    existing = await session.execute(select(BrandingConfiguration))
    if existing.scalars().first() is not None:
        return

    session.add(BrandingConfiguration(logo_path=None, primary_color_hex=None))
    await session.commit()
