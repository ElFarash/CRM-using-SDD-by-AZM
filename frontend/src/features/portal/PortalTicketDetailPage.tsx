import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { getMyTicket, replyToTicket, submitRating, type PortalTicket } from './api';
import { usePortalAuth } from './PortalAuthContext';
import { CsatRatingForm } from './CsatRatingForm';

export function PortalTicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { token } = usePortalAuth();

  const [ticket, setTicket] = useState<PortalTicket | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [replying, setReplying] = useState(false);

  const fetchTicket = async () => {
    if (!token || !id) return;
    setIsLoading(true);
    setError(null);
    try {
      setTicket(await getMyTicket(token, id));
    } catch (err: any) {
      setError(err.message || t('portal.tickets.loadDetailError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, id]);

  const handleReply = async () => {
    if (!token || !id || !replyBody.trim()) return;
    setReplying(true);
    try {
      const updated = await replyToTicket(token, id, replyBody);
      setTicket(updated);
      setReplyBody('');
    } catch (err: any) {
      setError(err.message || t('portal.tickets.replyError'));
    } finally {
      setReplying(false);
    }
  };

  const handleRate = async (rating: number, comment: string) => {
    if (!token || !id) return;
    const updated = await submitRating(token, id, rating, comment || null);
    setTicket(updated);
  };

  if (isLoading) {
    return <div className="mx-auto max-w-3xl px-4 py-12 text-center text-gray-500">{t('portal.tickets.loading')}</div>;
  }

  if (error || !ticket) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/portal/tickets" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('portal.tickets.backToList')}
        </Link>
        <div className="mt-4 rounded-lg bg-red-50 p-6 text-red-700">{error || t('portal.tickets.notFound')}</div>
      </div>
    );
  }

  const showCsatPrompt = ticket.status === 'closed' && ticket.csat_submitted_at === null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link to="/portal/tickets" className="text-sm text-gray-500 hover:text-gray-700">
        &larr; {t('portal.tickets.backToList')}
      </Link>

      <div className="my-6">
        <h1 className="text-2xl font-extrabold text-gray-900">{ticket.title}</h1>
        <p className="mt-1 text-sm text-gray-500">{t(`portal.tickets.status.${ticket.status}`)}</p>
      </div>

      <div className="mb-6 flex flex-col gap-4">
        {ticket.thread.map((message) => (
          <div
            key={message.id}
            className={`rounded-lg p-4 ${
              message.author === 'You' ? 'ms-8 bg-blue-50' : 'me-8 bg-gray-100'
            }`}
          >
            <div className="mb-1 text-xs font-semibold text-gray-500">
              {message.author === 'You' ? t('portal.tickets.you') : message.author || t('portal.tickets.agent')}
            </div>
            <p className="whitespace-pre-wrap text-sm text-gray-800">{message.body}</p>
          </div>
        ))}
      </div>

      {showCsatPrompt && <div className="mb-6"><CsatRatingForm onSubmit={handleRate} /></div>}
      {ticket.csat_submitted_at && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-700">
          {t('portal.csat.alreadyRated', { rating: ticket.csat_rating })}
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <textarea
          value={replyBody}
          onChange={(e) => setReplyBody(e.target.value)}
          rows={3}
          placeholder={t('portal.tickets.replyPlaceholder') || ''}
          className="mb-3 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
        <button
          type="button"
          onClick={handleReply}
          disabled={!replyBody.trim() || replying}
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {t('portal.tickets.replyButton')}
        </button>
      </div>
    </div>
  );
}
