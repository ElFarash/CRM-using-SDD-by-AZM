from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+asyncpg://crm:crm@postgres:5432/crm"
    jwt_secret: str
    jwt_expire_minutes: int = 30
    seed_admin_email: str
    seed_admin_password: str

    imap_host: str | None = None
    imap_port: int = 993
    imap_user: str | None = None
    imap_password: str | None = None

    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_user: str | None = None
    smtp_password: str | None = None
    smtp_from_address: str = "support@example.com"

    erp_source_url: str | None = None
    webhook_max_retries: int = 5
    webhook_retry_base_seconds: int = 30
    api_key_rate_limit_per_minute: int = 60


settings = Settings()
