import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { getTicketThread, replyToTicket, type ChannelMessage, type DeliveryStatus } from './api';
import { QuickReplyPicker } from './QuickReplyPicker';

interface Props {
  ticketId: string;
}

function StatusBadge({ status, t }: { status: DeliveryStatus; t: (key: string) => string }) {
  const colors: Record<DeliveryStatus, string> = {
    sent: 'bg-green-50 text-green-700 border-green-200',
    failed: 'bg-red-50 text-red-700 border-red-200',
    logged: 'bg-gray-100 text-gray-600 border-gray-200',
    received: 'bg-blue-50 text-blue-700 border-blue-200',
  };
  return (
    <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${colors[status]}`}>
      {t(`tickets.thread.status.${status}`)}
    </span>
  );
}

export function ChannelThread({ ticketId }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [messages, setMessages] = useState<ChannelMessage[]>([]);
  const [replyBody, setReplyBody] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchThread = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await getTicketThread(token, ticketId);
      setMessages(res.items);
    } catch (err: any) {
      setError(err.message || t('tickets.thread.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchThread();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, ticketId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !replyBody.trim()) return;
    setIsSending(true);
    setError(null);
    try {
      const sent = await replyToTicket(token, ticketId, replyBody.trim());
      setMessages([...messages, sent]);
      setReplyBody('');
    } catch (err: any) {
      setError(err.message || t('tickets.thread.replyError'));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-bold text-gray-900">{t('tickets.thread.title')}</h3>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-6 text-center text-gray-500">{t('tickets.thread.loading')}</div>
      ) : messages.length === 0 ? (
        <div className="mb-4 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-gray-500">
          {t('tickets.thread.empty')}
        </div>
      ) : (
        <div className="mb-4 flex flex-col gap-3">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`rounded-lg border p-3.5 ${
                message.direction === 'outbound'
                  ? 'border-blue-100 bg-blue-50/40'
                  : 'border-gray-200 bg-gray-50'
              }`}
            >
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase text-gray-500">
                  {t(`tickets.thread.channel.${message.channel_type}`)}
                </span>
                <span className="text-xs text-gray-400">
                  {t(`tickets.thread.direction.${message.direction}`)}
                </span>
                <StatusBadge status={message.delivery_status} t={t} />
                {message.actor && (
                  <span className="text-xs text-gray-400">— {message.actor.full_name}</span>
                )}
                <span className="ms-auto text-xs text-gray-400">
                  {new Date(message.created_at).toLocaleString()}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-gray-800">{message.body}</p>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSend} className="border-t border-gray-100 pt-4">
        <textarea
          rows={3}
          value={replyBody}
          onChange={(e) => setReplyBody(e.target.value)}
          placeholder={t('tickets.thread.replyPlaceholder')}
          className="mb-3 w-full resize-y rounded-md border border-gray-300 p-2.5 font-sans text-sm"
        />
        <div className="mb-3">
          <QuickReplyPicker onInsert={(body) => setReplyBody((prev) => (prev ? `${prev}\n${body}` : body))} />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSending || !replyBody.trim()}
            className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSending ? t('tickets.thread.replySending') : t('tickets.thread.replySend')}
          </button>
        </div>
      </form>
    </div>
  );
}
