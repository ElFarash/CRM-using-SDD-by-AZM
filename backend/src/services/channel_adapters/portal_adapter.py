from src.services.channel_adapters.base import ChannelAdapter, ChannelMessageDraft, DeliveryResult


class PortalAdapter(ChannelAdapter):
    """Customer portal messages are created directly by the authenticated portal router, not a
    webhook, so `receive` is never invoked; it exists only to satisfy the shared interface
    (Constitution VI). `send` has no external transport — the customer sees new messages the
    next time they load the portal thread — so delivery is simply logged, matching the stub
    pattern used by the other channels with no outbound provider (see live_chat_adapter.py).
    """

    channel_type = "portal"

    async def receive(self, raw_payload: dict) -> ChannelMessageDraft:
        raise NotImplementedError("Portal messages are created via the authenticated portal router.")

    async def send(self, to_identifier: str, subject: str, body: str) -> DeliveryResult:
        return DeliveryResult(status="logged")
