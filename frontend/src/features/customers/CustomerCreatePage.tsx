import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listBranches, listDepartments, type OrgItem } from '../org/api';
import { createCustomer } from './api';

export function CustomerCreatePage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [branchId, setBranchId] = useState<string>('');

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
      const created = await createCustomer(token, {
        name: name.trim(),
        email: email.trim() || null,
        phone: phone.trim() || null,
        company: company.trim() || null,
        department_id: departmentId || null,
        branch_id: branchId || null,
      });
      navigate(`/customers/${created.id}`);
    } catch (err: any) {
      setError(err.message || t('customers.createError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <div className="mb-6">
        <Link to="/customers" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('customers.backToList')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('customers.createTitle')}</h1>
      </div>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('customers.name')} *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-2.5 py-2.5 text-sm"
          />
        </div>

        <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('customers.email')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="customer@example.com"
              className="w-full rounded-md border border-gray-300 px-2.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('customers.phone')}</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+123456789"
              className="w-full rounded-md border border-gray-300 px-2.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="mb-5">
          <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('customers.company')}</label>
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-2.5 py-2.5 text-sm"
          />
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('customers.department')}</label>
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-2.5 text-sm"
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
            <label className="mb-1.5 block text-sm font-semibold text-gray-700">{t('customers.branch')}</label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-2.5 py-2.5 text-sm"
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
            onClick={() => navigate('/customers')}
            className="rounded-md border border-gray-300 bg-white px-5 py-2.5 font-semibold hover:bg-gray-50"
          >
            {t('customers.cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-70"
          >
            {isSubmitting ? t('customers.saving') : t('customers.createButton')}
          </button>
        </div>
      </form>
    </div>
  );
}
