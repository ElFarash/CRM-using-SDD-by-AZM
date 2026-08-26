import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listBranches, listDepartments, type OrgItem } from '../org/api';

import { getCustomer, type Customer } from './api';
import { CustomerAttachments } from './CustomerAttachments';
import { CustomerEditForm } from './CustomerEditForm';
import { CustomerInteractions } from './CustomerInteractions';
import { CustomerNotes } from './CustomerNotes';

type Tab = 'profile' | 'notes' | 'attachments' | 'interactions';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { token, hasPermission } = useAuth();
  const canUpdate = hasPermission('customers:update');

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [departments, setDepartments] = useState<OrgItem[]>([]);
  const [branches, setBranches] = useState<OrgItem[]>([]);

  const [activeTab, setActiveTab] = useState<Tab>('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCustomerData = async () => {
    if (!token || !id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getCustomer(token, id);
      setCustomer(data);
    } catch (err: any) {
      setError(err.message || t('customers.loadProfileError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerData();
    if (token) {
      listDepartments(token).then((res) => setDepartments(res.items)).catch(() => undefined);
      listBranches(token).then((res) => setBranches(res.items)).catch(() => undefined);
    }
  }, [token, id]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-gray-500">
        {t('customers.loading')}
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-8">
        <Link to="/customers" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('customers.backToList')}
        </Link>
        <div className="mt-4 rounded-lg bg-red-50 p-6 text-red-700">
          {error || t('customers.notFound')}
        </div>
      </div>
    );
  }

  const deptName = departments.find((d) => d.id === customer.department_id)?.name;
  const branchName = branches.find((b) => b.id === customer.branch_id)?.name;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <Link to="/customers" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('customers.backToList')}
        </Link>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 break-words">
          <h1 className="text-3xl font-extrabold text-gray-900">{customer.name}</h1>
          {customer.company && <div className="mt-1 text-lg text-gray-600">{customer.company}</div>}
        </div>
        {!isEditing && canUpdate && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="self-start rounded-md border border-gray-300 bg-white px-4 py-2 font-semibold text-gray-900 shadow-sm hover:bg-gray-50"
          >
            {t('customers.edit')}
          </button>
        )}
      </div>

      {isEditing ? (
        <CustomerEditForm
          customer={customer}
          onSuccess={(updated) => {
            setCustomer(updated);
            setIsEditing(false);
          }}
          onCancel={() => setIsEditing(false)}
        />
      ) : (
        <>
          <div className="mb-6 flex gap-4 overflow-x-auto border-b-2 border-gray-200">
            {(['profile', 'notes', 'attachments', 'interactions'] as Tab[]).map((tabKey) => {
              const isActive = activeTab === tabKey;
              return (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`-mb-0.5 shrink-0 border-b-[3px] px-4 py-3 text-sm ${
                    isActive
                      ? 'border-blue-600 font-bold text-blue-600'
                      : 'border-transparent font-medium text-gray-500'
                  }`}
                >
                  {t(`customers.tabs.${tabKey}`)}
                </button>
              );
            })}
          </div>

          {activeTab === 'profile' && (
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-500">
                    {t('customers.email')}
                  </label>
                  <p className="mt-1 text-base font-medium text-gray-900">
                    {customer.email || t('customers.none')}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-500">
                    {t('customers.phone')}
                  </label>
                  <p className="mt-1 text-base font-medium text-gray-900">
                    {customer.phone || t('customers.none')}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-500">
                    {t('customers.department')}
                  </label>
                  <p className="mt-1 text-base font-medium text-gray-900">
                    {deptName || t('customers.none')}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-500">
                    {t('customers.branch')}
                  </label>
                  <p className="mt-1 text-base font-medium text-gray-900">
                    {branchName || t('customers.none')}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-500">
                    {t('customers.createdAt')}
                  </label>
                  <p className="mt-1 text-sm text-gray-600">
                    {new Date(customer.created_at).toLocaleString()}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-gray-500">
                    {t('customers.updatedAt')}
                  </label>
                  <p className="mt-1 text-sm text-gray-600">
                    {new Date(customer.updated_at).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'notes' && <CustomerNotes customerId={customer.id} />}
          {activeTab === 'attachments' && <CustomerAttachments customerId={customer.id} />}
          {activeTab === 'interactions' && <CustomerInteractions customerId={customer.id} />}
        </>
      )}
    </div>
  );
}
