import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listCustomers, type Customer } from '../customers/api';
import { listBranches, listDepartments, type OrgItem } from '../org/api';
import { createTicket, listTicketCategories, listTicketPriorities, type TicketCategory, type TicketPriority } from './api';

export function TicketCreatePage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [customerId, setCustomerId] = useState(searchParams.get('customer_id') || '');
  const [categoryId, setCategoryId] = useState('');
  const [priorityId, setPriorityId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [branchId, setBranchId] = useState('');

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [categories, setCategories] = useState<TicketCategory[]>([]);
  const [priorities, setPriorities] = useState<TicketPriority[]>([]);
  const [departments, setDepartments] = useState<OrgItem[]>([]);
  const [branches, setBranches] = useState<OrgItem[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    listCustomers(token).then((res) => setCustomers(res.items)).catch(() => undefined);
    listTicketCategories(token).then((res) => setCategories(res.items)).catch(() => undefined);
    listTicketPriorities(token).then((res) => setPriorities(res.items)).catch(() => undefined);
    listDepartments(token).then((res) => setDepartments(res.items)).catch(() => undefined);
    listBranches(token).then((res) => setBranches(res.items)).catch(() => undefined);
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const created = await createTicket(token, {
        title: title.trim(),
        description: description.trim() || null,
        customer_id: customerId,
        category_id: categoryId,
        priority_id: priorityId,
        department_id: departmentId || null,
        branch_id: branchId || null,
      });
      navigate(`/tickets/${created.id}`);
    } catch (err: any) {
      setError(err.message || t('tickets.createError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <div className="mb-6">
        <Link to="/tickets" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('tickets.backToList')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('tickets.createTitle')}</h1>
      </div>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('tickets.fields.customer')} *</label>
          <select
            required
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-2.5 text-sm"
          >
            <option value="">{t('tickets.none')}</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('tickets.fields.title')} *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-2.5 py-2.5 text-sm"
          />
        </div>

        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('tickets.fields.description')}</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-y rounded-md border border-gray-300 p-2.5 font-sans text-sm"
          />
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('tickets.fields.category')} *</label>
            <select
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-2.5 text-sm"
            >
              <option value="">{t('tickets.none')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('tickets.fields.priority')} *</label>
            <select
              required
              value={priorityId}
              onChange={(e) => setPriorityId(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-2.5 text-sm"
            >
              <option value="">{t('tickets.none')}</option>
              {priorities.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('customers.department')}</label>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-2.5 text-sm"
            >
              <option value="">{t('tickets.none')}</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('customers.branch')}</label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-2.5 text-sm"
            >
              <option value="">{t('tickets.none')}</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/tickets')}
            className="rounded-md border border-gray-300 bg-white px-5 py-2.5 font-semibold hover:bg-gray-50"
          >
            {t('tickets.cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-70"
          >
            {isSubmitting ? t('tickets.saving') : t('tickets.createButton')}
          </button>
        </div>
      </form>
    </div>
  );
}
