import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { listBranches, listDepartments, type OrgItem } from '../org/api';
import { updateCustomer, type Customer } from './api';

interface Props {
  customer: Customer;
  onSuccess: (updated: Customer) => void;
  onCancel: () => void;
}

export function CustomerEditForm({ customer, onSuccess, onCancel }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [name, setName] = useState(customer.name);
  const [email, setEmail] = useState(customer.email || '');
  const [phone, setPhone] = useState(customer.phone || '');
  const [company, setCompany] = useState(customer.company || '');
  const [departmentId, setDepartmentId] = useState(customer.department_id || '');
  const [branchId, setBranchId] = useState(customer.branch_id || '');

  const [departments, setDepartments] = useState<OrgItem[]>([]);
  const [branches, setBranches] = useState<OrgItem[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    listDepartments(token).then((res) => setDepartments(res.items)).catch(() => undefined);
    listBranches(token).then((res) => setBranches(res.items)).catch(() => undefined);
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    if (!email.trim() && !phone.trim()) {
      setError(t('customers.contactRequiredError'));
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const updated = await updateCustomer(token, customer.id, {
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        company: company.trim() || null,
        department_id: departmentId || null,
        branch_id: branchId || null,
      });
      onSuccess(updated);
    } catch (err: any) {
      setError(err.message || t('customers.updateError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-bold text-gray-900">{t('customers.editTitle')}</h2>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3.5 text-sm text-red-700">{error}</div>
      )}

      <div className="mb-4">
        <label className="mb-1 block text-sm font-semibold text-gray-700">{t('customers.name')} *</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold text-gray-700">{t('customers.email')}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-gray-700">{t('customers.phone')}</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="mb-1 block text-sm font-semibold text-gray-700">{t('customers.company')}</label>
        <input
          type="text"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold text-gray-700">{t('customers.department')}</label>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t('customers.none')}</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-gray-700">{t('customers.branch')}</label>
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t('customers.none')}</option>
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
          onClick={onCancel}
          className="rounded-md border border-gray-300 bg-white px-4 py-2 font-semibold hover:bg-gray-50"
        >
          {t('customers.cancel')}
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-70"
        >
          {isSubmitting ? t('customers.saving') : t('customers.save')}
        </button>
      </div>
    </form>
  );
}
