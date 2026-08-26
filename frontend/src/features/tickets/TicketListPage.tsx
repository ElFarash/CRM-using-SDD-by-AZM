import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listBranches, listDepartments, type OrgItem } from '../org/api';
import { listTickets, listTicketCategories, listTicketPriorities, type Ticket, type TicketCategory, type TicketPriority, type TicketStatus } from './api';

const STATUSES: TicketStatus[] = ['open', 'in_progress', 'resolved', 'closed'];

function StatusBadge({ status, t }: { status: TicketStatus; t: (key: string) => string }) {
  const colors: Record<TicketStatus, string> = {
    open: 'bg-blue-50 text-blue-700 border-blue-200',
    in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
    resolved: 'bg-green-50 text-green-700 border-green-200',
    closed: 'bg-gray-100 text-gray-600 border-gray-200',
  };
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${colors[status]}`}>
      {t(`tickets.status.${status}`)}
    </span>
  );
}

export function TicketListPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [priorities, setPriorities] = useState<TicketPriority[]>([]);
  const [departments, setDepartments] = useState<OrgItem[]>([]);
  const [branches, setBranches] = useState<OrgItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listTickets(token, {
        q: searchTerm || undefined,
        status: (statusFilter as TicketStatus) || undefined,
        category_id: categoryFilter || undefined,
        priority_id: priorityFilter || undefined,
        department_id: departmentFilter || undefined,
        branch_id: branchFilter || undefined,
      });
      setTickets(res.items);
    } catch (err: any) {
      setError(err.message || t('tickets.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    listTicketCategories(token).then((res) => setCategories(res.items)).catch(() => undefined);
    listTicketPriorities(token).then((res) => setPriorities(res.items)).catch(() => undefined);
    listDepartments(token).then((res) => setDepartments(res.items)).catch(() => undefined);
    listBranches(token).then((res) => setBranches(res.items)).catch(() => undefined);
  }, [token]);

  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, statusFilter, categoryFilter, priorityFilter, departmentFilter, branchFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTickets();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('tickets.title')}</h1>
          <p className="mt-1 text-gray-500">{t('tickets.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/ticket-settings"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-50"
          >
            {t('tickets.lookups.title')}
          </Link>
          <Link
            to="/sla-policies"
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-5 py-2.5 font-semibold text-gray-900 hover:bg-gray-50"
          >
            {t('slaPolicies.title')}
          </Link>
          <Link
            to="/tickets/new"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white shadow hover:bg-blue-700"
          >
            + {t('tickets.createButton')}
          </Link>
        </div>
      </div>

      <form onSubmit={handleSearch} className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('tickets.searchPlaceholder')}
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">{t('tickets.filters.allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`tickets.status.${s}`)}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">{t('tickets.filters.allCategories')}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">{t('tickets.filters.allPriorities')}</option>
          {priorities.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">{t('tickets.filters.allDepartments')}</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">{t('tickets.filters.allBranches')}</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-gray-900 px-5 py-2.5 font-semibold text-white hover:bg-gray-800"
        >
          {t('tickets.searchButton')}
        </button>
      </form>

      {error && <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {isLoading ? (
        <div className="p-12 text-center text-gray-500">{t('tickets.loading')}</div>
      ) : tickets.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-16 text-center">
          <p className="text-lg font-semibold text-gray-600">{t('tickets.noResults')}</p>
          <p className="mt-2 text-gray-400">{t('tickets.noResultsHint')}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-start">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('tickets.fields.title')}</th>
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('tickets.fields.customer')}</th>
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('tickets.fields.status')}</th>
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('tickets.fields.priority')}</th>
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('tickets.fields.assignee')}</th>
                <th className="px-4 py-3.5 text-end text-sm font-semibold text-gray-600">{t('tickets.viewDetails')}</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr
                  key={ticket.id}
                  className="cursor-pointer border-b border-gray-100 hover:bg-gray-50"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  <td className="px-4 py-4 font-semibold text-gray-900">
                    {ticket.is_escalated && <span className="me-1.5 text-red-600">&#9650;</span>}
                    {ticket.title}
                  </td>
                  <td className="px-4 py-4 text-gray-600">{ticket.customer.name}</td>
                  <td className="px-4 py-4">
                    <StatusBadge status={ticket.status} t={t} />
                  </td>
                  <td className="px-4 py-4 text-gray-600">{ticket.priority.name}</td>
                  <td className="px-4 py-4 text-gray-600">
                    {ticket.assignee ? ticket.assignee.full_name : t('tickets.assignment.unassigned')}
                  </td>
                  <td className="px-4 py-4 text-end">
                    <Link
                      to={`/tickets/${ticket.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      {t('tickets.viewDetails')} <span className="inline-block rtl:rotate-180">&rarr;</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
