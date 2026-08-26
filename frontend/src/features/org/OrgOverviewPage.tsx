import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import {
  createBranch,
  createDepartment,
  listBranches,
  listDepartments,
  setBranchActive,
  setDepartmentActive,
  type OrgItem,
} from './api';

function OrgList({
  title,
  items,
  emptyLabel,
  canManage,
  onToggleActive,
}: {
  title: string;
  items: OrgItem[];
  emptyLabel: string;
  canManage: boolean;
  onToggleActive: (item: OrgItem) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="mb-6">
      <h2 className="mb-2 text-lg font-medium text-gray-900">{title}</h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">{emptyLabel}</p>
      ) : (
        <ul className="divide-y divide-gray-200 rounded border border-gray-200">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
              <div className="min-w-0 break-words">
                <span className={item.is_active ? '' : 'text-gray-400 line-through'}>{item.name}</span>
                <div className="mt-0.5 text-xs text-gray-500">
                  {t('org.assignedUsers', { count: item.assigned_user_count })}
                  {' · '}
                  {t('org.openTickets', { count: item.open_ticket_count })}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-gray-400">{item.code}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    item.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {item.is_active ? t('admin.active') : t('admin.inactive')}
                </span>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => onToggleActive(item)}
                    className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                  >
                    {item.is_active ? t('admin.deactivate') : t('admin.activate')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DeactivateWarningModal({
  item,
  onCancel,
  onConfirm,
}: {
  item: OrgItem;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-lg">
        <h3 className="mb-2 text-lg font-semibold text-gray-900">{t('org.deactivateWarning.title')}</h3>
        <p className="mb-4 text-sm text-gray-600">
          {t('org.deactivateWarning.message', { name: item.name })}
        </p>
        <ul className="mb-5 space-y-1 text-sm text-gray-700">
          <li>{t('org.assignedUsers', { count: item.assigned_user_count })}</li>
          <li>{t('org.openTickets', { count: item.open_ticket_count })}</li>
        </ul>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-md border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100"
          >
            {t('org.deactivateWarning.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            {t('org.deactivateWarning.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OrgOverviewPage() {
  const { t } = useTranslation();
  const { token, hasPermission } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const canManage = hasPermission('config:manage');

  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingDeactivation, setPendingDeactivation] = useState<{ item: OrgItem; kind: 'department' | 'branch' } | null>(
    null,
  );

  const departmentsQuery = useQuery({
    queryKey: ['departments', 'admin'],
    queryFn: () => listDepartments(token!, true),
    enabled: !!token,
  });
  const branchesQuery = useQuery({
    queryKey: ['branches', 'admin'],
    queryFn: () => listBranches(token!, true),
    enabled: !!token,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['departments', 'admin'] });
    queryClient.invalidateQueries({ queryKey: ['branches', 'admin'] });
  };

  const handleAddDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !deptName.trim() || !deptCode.trim()) return;
    setError(null);
    try {
      await createDepartment(token, deptName.trim(), deptCode.trim());
      setDeptName('');
      setDeptCode('');
      refresh();
    } catch (err: any) {
      setError(err.message || t('org.addError'));
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !branchName.trim() || !branchCode.trim()) return;
    setError(null);
    try {
      await createBranch(token, branchName.trim(), branchCode.trim());
      setBranchName('');
      setBranchCode('');
      refresh();
    } catch (err: any) {
      setError(err.message || t('org.addError'));
    }
  };

  const hasAssignments = (item: OrgItem) => item.assigned_user_count > 0 || item.open_ticket_count > 0;

  const handleToggleDepartment = (item: OrgItem) => {
    if (item.is_active && hasAssignments(item)) {
      setPendingDeactivation({ item, kind: 'department' });
      return;
    }
    void applyToggle(item, 'department');
  };

  const handleToggleBranch = (item: OrgItem) => {
    if (item.is_active && hasAssignments(item)) {
      setPendingDeactivation({ item, kind: 'branch' });
      return;
    }
    void applyToggle(item, 'branch');
  };

  const applyToggle = async (item: OrgItem, kind: 'department' | 'branch') => {
    if (!token) return;
    setError(null);
    try {
      if (kind === 'department') {
        await setDepartmentActive(token, item.id, !item.is_active);
      } else {
        await setBranchActive(token, item.id, !item.is_active);
      }
      refresh();
    } catch (err: any) {
      setError(err.message || t('org.toggleError'));
    }
  };

  const handleConfirmDeactivation = async () => {
    if (!pendingDeactivation) return;
    const { item, kind } = pendingDeactivation;
    setPendingDeactivation(null);
    await applyToggle(item, kind);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="mx-auto max-w-2xl rounded-lg bg-white p-4 shadow sm:p-8">
        <h1 className="mb-6 text-xl font-semibold text-gray-900">{t('org.heading')}</h1>
        {!canManage && <p className="mb-4 text-sm text-gray-500">{t('admin.readOnlyNotice')}</p>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <OrgList
          title={t('org.departments')}
          items={departmentsQuery.data?.items ?? []}
          emptyLabel={t('org.empty')}
          canManage={canManage}
          onToggleActive={handleToggleDepartment}
        />
        {canManage && (
          <form onSubmit={handleAddDepartment} className="mb-6 flex flex-wrap gap-3">
            <input
              type="text"
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              placeholder={t('org.namePlaceholder')}
              className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={deptCode}
              onChange={(e) => setDeptCode(e.target.value)}
              placeholder={t('org.codePlaceholder')}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm sm:w-28"
            />
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              {t('org.addDepartmentButton')}
            </button>
          </form>
        )}

        <OrgList
          title={t('org.branches')}
          items={branchesQuery.data?.items ?? []}
          emptyLabel={t('org.empty')}
          canManage={canManage}
          onToggleActive={handleToggleBranch}
        />
        {canManage && (
          <form onSubmit={handleAddBranch} className="mb-6 flex flex-wrap gap-3">
            <input
              type="text"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder={t('org.namePlaceholder')}
              className="min-w-0 flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value)}
              placeholder={t('org.codePlaceholder')}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm sm:w-28"
            />
            <button
              type="submit"
              className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
            >
              {t('org.addBranchButton')}
            </button>
          </form>
        )}

        <button
          onClick={() => navigate('/')}
          className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
        >
          {t('org.back')}
        </button>
      </div>
      {pendingDeactivation && (
        <DeactivateWarningModal
          item={pendingDeactivation.item}
          onCancel={() => setPendingDeactivation(null)}
          onConfirm={handleConfirmDeactivation}
        />
      )}
    </div>
  );
}
