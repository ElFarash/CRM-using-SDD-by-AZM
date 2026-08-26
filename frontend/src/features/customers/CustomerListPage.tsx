import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listBranches, listDepartments, type OrgItem } from '../org/api';
import { listCustomers, type Customer } from './api';

export function CustomerListPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [departments, setDepartments] = useState<OrgItem[]>([]);
  const [branches, setBranches] = useState<OrgItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomers = async (q?: string) => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listCustomers(token, {
        q,
        department_id: departmentFilter || undefined,
        branch_id: branchFilter || undefined,
      });
      setCustomers(res.items);
    } catch (err: any) {
      setError(err.message || t('customers.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    listDepartments(token).then((res) => setDepartments(res.items)).catch(() => undefined);
    listBranches(token).then((res) => setBranches(res.items)).catch(() => undefined);
  }, [token]);

  useEffect(() => {
    fetchCustomers(searchTerm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, departmentFilter, branchFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCustomers(searchTerm);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('customers.title')}</h1>
          <p className="mt-1 text-gray-500">{t('customers.subtitle')}</p>
        </div>
        <Link
          to="/customers/new"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white shadow hover:bg-blue-700"
        >
          + {t('customers.createButton')}
        </Link>
      </div>

      <form onSubmit={handleSearch} className="mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={t('customers.searchPlaceholder')}
          className="min-w-[200px] flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none"
        />
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
        >
          <option value="">{t('customers.filters.allDepartments')}</option>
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
          <option value="">{t('customers.filters.allBranches')}</option>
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
          {t('customers.searchButton')}
        </button>
      </form>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>
      )}

      {isLoading ? (
        <div className="p-12 text-center text-gray-500">{t('customers.loading')}</div>
      ) : customers.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 p-16 text-center">
          <p className="text-lg font-semibold text-gray-600">{t('customers.noResults')}</p>
          <p className="mt-2 text-gray-400">{t('customers.noResultsHint')}</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-start">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('customers.name')}</th>
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('customers.email')}</th>
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('customers.phone')}</th>
                <th className="px-4 py-3.5 text-sm font-semibold text-gray-600">{t('customers.company')}</th>
                <th className="px-4 py-3.5 text-end text-sm font-semibold text-gray-600">{t('customers.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr
                  key={c.id}
                  className="cursor-pointer border-b border-gray-100 hover:bg-gray-50"
                  onClick={() => navigate(`/customers/${c.id}`)}
                >
                  <td className="px-4 py-4 font-semibold text-gray-900">{c.name}</td>
                  <td className="px-4 py-4 text-gray-600">{c.email || '—'}</td>
                  <td className="px-4 py-4 text-gray-600">{c.phone || '—'}</td>
                  <td className="px-4 py-4 text-gray-600">{c.company || '—'}</td>
                  <td className="px-4 py-4 text-end">
                    <Link
                      to={`/customers/${c.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      {t('customers.viewDetails')} <span className="inline-block rtl:rotate-180">&rarr;</span>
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
