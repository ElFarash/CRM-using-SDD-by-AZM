import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { assignTicket, listUsers, type Ticket, type UserRef } from './api';

interface Props {
  ticket: Ticket;
  onUpdated: (ticket: Ticket) => void;
}

export function TicketAssignmentControl({ ticket, onUpdated }: Props) {
  const { t } = useTranslation();
  const { token, hasPermission } = useAuth();
  const canAssign = hasPermission('tickets:assign');

  const [users, setUsers] = useState<UserRef[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !canAssign) return;
    listUsers(token)
      .then((res) => setUsers(res.items))
      .catch((err) => setError(err.message || t('tickets.assignment.loadError')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, canAssign]);

  const handleAssign = async () => {
    if (!token || !selectedId) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const updated = await assignTicket(token, ticket.id, selectedId);
      onUpdated(updated);
      setSelectedId('');
    } catch (err: any) {
      setError(err.message || t('tickets.assignment.updateError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-3 text-lg font-bold text-gray-900">{t('tickets.assignment.title')}</h3>
      <p className="mb-4 text-sm text-gray-600">
        {ticket.assignee ? ticket.assignee.full_name : t('tickets.assignment.unassigned')}
      </p>

      {error && <div className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {canAssign && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t('tickets.assignment.selectPlaceholder')}</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAssign}
            disabled={isSubmitting || !selectedId}
            className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {ticket.assignee ? t('tickets.assignment.reassignButton') : t('tickets.assignment.assignButton')}
          </button>
        </div>
      )}
    </div>
  );
}
