from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass
class ChannelMessageDraft:
    """Normalized shape every adapter's `receive` produces, regardless of provider payload."""

    sender_identifier: str
    sender_name: str | None
    body: str
    external_message_id: str
    thread_ticket_id: str | None  # resolved ticket id to append to, or None to create a new one


@dataclass
class DeliveryResult:
    status: str  # "sent" | "failed" | "logged"
    external_message_id: str | None = None


class ChannelAdapter(ABC):
    """Shared interface every channel (real or stubbed) implements, per Constitution VI:
    'every new channel/integration adapter implements a shared internal interface so
    providers can be swapped without touching core ticket/customer logic.'
    """

    channel_type: str

    @abstractmethod
    async def receive(self, raw_payload: dict) -> ChannelMessageDraft:
        """Normalize a provider-specific inbound payload into a ChannelMessageDraft."""

    @abstractmethod
    async def send(self, to_identifier: str, subject: str, body: str) -> DeliveryResult:
        """Attempt delivery of an outbound reply; return its resulting status."""
