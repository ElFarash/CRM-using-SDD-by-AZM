from src.services.channel_adapters.base import ChannelAdapter, ChannelMessageDraft, DeliveryResult


class LiveChatAdapter(ChannelAdapter):
    """Stubbed per PLAN.md: webhook intake works like a real channel; outbound is logged only."""

    channel_type = "live_chat"

    async def receive(self, raw_payload: dict) -> ChannelMessageDraft:
        return ChannelMessageDraft(
            sender_identifier=raw_payload["sender"],
            sender_name=None,
            body=raw_payload["body"],
            external_message_id=raw_payload["external_message_id"],
            thread_ticket_id=raw_payload.get("thread_ticket_id"),
        )

    async def send(self, to_identifier: str, subject: str, body: str) -> DeliveryResult:
        return DeliveryResult(status="logged")
