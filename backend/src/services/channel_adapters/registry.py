from src.services.channel_adapters.base import ChannelAdapter
from src.services.channel_adapters.email_adapter import EmailAdapter
from src.services.channel_adapters.live_chat_adapter import LiveChatAdapter
from src.services.channel_adapters.portal_adapter import PortalAdapter
from src.services.channel_adapters.sms_adapter import SmsAdapter
from src.services.channel_adapters.whatsapp_adapter import WhatsAppAdapter

ADAPTERS: dict[str, ChannelAdapter] = {
    "email": EmailAdapter(),
    "whatsapp": WhatsAppAdapter(),
    "sms": SmsAdapter(),
    "live_chat": LiveChatAdapter(),
    "portal": PortalAdapter(),
}


def get_adapter(channel_type: str) -> ChannelAdapter:
    adapter = ADAPTERS.get(channel_type)
    if adapter is None:
        raise KeyError(f"No adapter registered for channel_type={channel_type!r}")
    return adapter
