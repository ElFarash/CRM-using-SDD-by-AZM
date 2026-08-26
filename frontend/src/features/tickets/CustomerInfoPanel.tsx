import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { getCustomer, listNotes, type Customer, type CustomerNote } from '../customers/api';
import { listTickets, type Ticket } from './api';

const RECENT_NOTES_LIMIT = 3;

interface Props {
  customerId: string;
  currentTicketId: string;
}

export function CustomerInfoPanel({ customerId, currentTicketId }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [notes, setNotes] = useState<CustomerNote[]>([]);
  const [otherTickets, setOtherTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    Promise.all([
      getCustomer(token, customerId),
      listNotes(token, customerId),
      listTickets(token, { customer_id: customerId }),
    ])
      .then(([customerRes, notesRes, ticketsRes]) => {
        setCustomer(customerRes);
        setNotes(notesRes.items.slice(0, RECENT_NOTES_LIMIT));
        setOtherTickets(ticketsRes.items.filter((tk) => tk.id !== currentTicketId));
      })
      .catch((err) => setError(err.message || t('tickets.customerPanel.loadError')))
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, customerId, currentTicketId]);

  if (isLoading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm text-center text-gray-500">
        {t('tickets.customerPanel.loading')}
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error || t('tickets.customerPanel.loadError')}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-bold text-gray-900">{t('tickets.customerPanel.title')}</h3>

      <div className="mb-5">
        <Link to={`/customers/${customer.id}`} className="font-semibold text-blue-600 hover:text-blue-700">
          {customer.name}
        </Link>
        <h4 className="mt-3 text-xs font-semibold uppercase text-gray-500">
          {t('tickets.customerPanel.contactTitle')}
        </h4>
        <p className="mt-1 text-sm text-gray-700">{customer.email || t('customers.none')}</p>
        <p className="text-sm text-gray-700">{customer.phone || t('customers.none')}</p>
        <p className="text-sm text-gray-700">{customer.company || t('customers.none')}</p>
      </div>

      <div className="mb-5">
        <h4 className="mb-2 text-xs font-semibold uppercase text-gray-500">
          {t('tickets.customerPanel.notesTitle')}
        </h4>
        {notes.length === 0 ? (
          <p className="text-sm text-gray-400">{t('tickets.customerPanel.noNotes')}</p>
        ) : (
          <div className="flex flex-col gap-2">
            {notes.map((note) => (
              <p key={note.id} className="rounded-md bg-gray-50 p-2 text-sm text-gray-700">
                {note.text}
              </p>
            ))}
          </div>
        )}
      </div>

      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase text-gray-500">
          {t('tickets.customerPanel.otherTicketsTitle')}
        </h4>
        {otherTickets.length === 0 ? (
          <p className="text-sm text-gray-400">{t('tickets.customerPanel.noOtherTickets')}</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {otherTickets.map((tk) => (
              <Link
                key={tk.id}
                to={`/tickets/${tk.id}`}
                className="text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                {tk.title}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
