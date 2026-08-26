import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listUsers, type UserRef } from '../tickets/api';
import { getUserRoles, listRoles, putUserRoles, type RoleOut } from './api';

export function UserRoleAssignmentPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { token } = useAuth();

  const [users, setUsers] = useState<UserRef[]>([]);
  const [roles, setRoles] = useState<RoleOut[]>([]);
  const [selectedRoleIds, setSelectedRoleIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token || !id) return;
    setIsLoading(true);
    setError(null);
    Promise.all([listUsers(token), listRoles(token), getUserRoles(token, id)])
      .then(([usersRes, rolesRes, userRolesRes]) => {
        setUsers(usersRes.items);
        setRoles(rolesRes.items);
        setSelectedRoleIds(new Set(userRolesRes.items.map((r) => r.id)));
      })
      .catch((err) => setError(err.message || t('admin.userRoles.loadError')))
      .finally(() => setIsLoading(false));
  }, [token, id, t]);

  const toggleRole = (roleId: string) => {
    setSelectedRoleIds((prev) => {
      const next = new Set(prev);
      if (next.has(roleId)) next.delete(roleId);
      else next.add(roleId);
      return next;
    });
  };

  const handleSave = async () => {
    if (!token || !id) return;
    setError(null);
    setSuccess(false);
    setIsSaving(true);
    try {
      const res = await putUserRoles(token, id, Array.from(selectedRoleIds));
      setSelectedRoleIds(new Set(res.items.map((r) => r.id)));
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || t('admin.userRoles.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const user = users.find((u) => u.id === id);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-gray-500">
        {t('admin.userRoles.loading')}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <Link to="/admin/roles" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('admin.roles.backToList')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('admin.userRoles.title')}</h1>
        {user && <p className="mt-1 text-gray-500">{user.full_name} ({user.email})</p>}
      </div>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}
      {success && <div className="mb-6 rounded-lg bg-green-50 p-4 text-green-700">{t('admin.userRoles.saveSuccess')}</div>}

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-gray-700">{t('admin.userRoles.rolesLabel')}</label>
        <div className="flex flex-col gap-2">
          {roles.map((role) => (
            <label key={role.id} className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={selectedRoleIds.has(role.id)}
                onChange={() => toggleRole(role.id)}
                className="h-4 w-4 rounded border-gray-300"
              />
              <span>{role.name}</span>
              {role.description && <span className="text-gray-400">— {role.description}</span>}
            </label>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={handleSave}
        disabled={isSaving}
        className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {t('admin.userRoles.saveButton')}
      </button>
    </div>
  );
}
