import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { changeTicketStatus, setTicketEscalation, type Ticket, type TicketStatus } from './api';

interface Props {
  ticket: Ticket;
  onUpdated: (ticket: Ticket) => void;
}

const NEXT_ACTION: Partial<Record<TicketStatus, { next: TicketStatus; labelKey: string }>> = {
  open: { next: 'in_progress', labelKey: 'tickets.actions.moveToInProgress' },
  in_progress: { next: 'resolved', labelKey: 'tickets.actions.resolve' },
  resolved: { next: 'closed', labelKey: 'tickets.actions.close' },
};

export function TicketStatusControl({ ticket, onUpdated }: Props) {
  const { t } = useTranslation();
  const { token, hasPermission } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canUpdate = hasPermission('tickets:update');

  const applyStatus = async (status: TicketStatus) => {
    if (!token) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const updated = await changeTicketStatus(token, ticket.id, status);
      onUpdated(updated);
    } catch (err: any) {
      setError(err.message || t('tickets.actions.updateError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleEscalation = async () => {
    if (!token) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const updated = await setTicketEscalation(token, ticket.id, !ticket.is_escalated);
      onUpdated(updated);
    } catch (err: any) {
      setError(err.message || t('tickets.actions.updateError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const nextAction = NEXT_ACTION[ticket.status];
  const canReopen = ticket.status === 'resolved' || ticket.status === 'closed';

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-900">{t('tickets.fields.status')}</h3>
        <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-sm font-semibold text-gray-700">
          {t(`tickets.status.${ticket.status}`)}
        </span>
      </div>

      {error && <div className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {canUpdate && (
        <div className="flex flex-wrap gap-3">
          {nextAction && (
            <button
              type="button"
              onClick={() => applyStatus(nextAction.next)}
              disabled={isSubmitting}
              className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {t(nextAction.labelKey)}
            </button>
          )}
          {canReopen && (
            <button
              type="button"
              onClick={() => applyStatus('in_progress')}
              disabled={isSubmitting}
              className="rounded-md border border-gray-300 bg-white px-4 py-2 font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-60"
            >
              {t('tickets.actions.reopen')}
            </button>
          )}
          <button
            type="button"
            onClick={toggleEscalation}
            disabled={isSubmitting}
            className={`rounded-md border px-4 py-2 font-semibold disabled:opacity-60 ${
              ticket.is_escalated
                ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                : 'border-gray-300 bg-white text-gray-900 hover:bg-gray-50'
            }`}
          >
            {ticket.is_escalated ? t('tickets.actions.unescalate') : t('tickets.actions.escalate')}
          </button>
        </div>
      )}
    </div>
  );
}
