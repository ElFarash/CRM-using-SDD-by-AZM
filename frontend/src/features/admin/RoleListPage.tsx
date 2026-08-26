import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listUsers, type UserRef } from '../tickets/api';
import { listRoles, type RoleOut } from './api';

export function RoleListPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [roles, setRoles] = useState<RoleOut[]>([]);
  const [users, setUsers] = useState<UserRef[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    setIsLoading(true);
    Promise.all([listRoles(token), listUsers(token)])
      .then(([rolesRes, usersRes]) => {
        setRoles(rolesRes.items);
        setUsers(usersRes.items);
      })
      .catch((err) => setError(err.message || t('admin.roles.loadError')))
      .finally(() => setIsLoading(false));
  }, [token, t]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to="/" className="text-sm text-gray-500 hover:text-gray-700">
            <span className="inline-block rtl:rotate-180">&larr;</span> {t('admin.backToHome')}
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">{t('admin.roles.title')}</h1>
          <p className="mt-1 text-gray-500">{t('admin.roles.subtitle')}</p>
        </div>
        <Link
          to="/admin/roles/new"
          className="self-start rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
        >
          {t('admin.roles.newButton')}
        </Link>
      </div>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      {!isLoading && roles.length === 0 ? (
        <p className="text-sm text-gray-500">{t('admin.roles.empty')}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.roles.nameLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.roles.descriptionLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.roles.permissionsLabel')}</th>
                <th className="px-4 py-3 font-semibold text-gray-600">{t('admin.roles.statusLabel')}</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {roles.map((role) => (
                <tr key={role.id} className="border-b border-gray-100">
                  <td className="px-4 py-3 font-medium text-gray-900">{role.name}</td>
                  <td className="px-4 py-3 text-gray-600">{role.description || t('admin.roles.none')}</td>
                  <td className="px-4 py-3 text-gray-600">{role.permissions.length}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        role.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {role.is_active ? t('admin.active') : t('admin.inactive')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Link to={`/admin/roles/${role.id}`} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                      {t('admin.roles.editButton')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-lg font-bold text-gray-900">{t('admin.userRoles.title')}</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{t('admin.userRoles.selectUser')}</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.full_name} ({u.email})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedUserId}
            onClick={() => navigate(`/admin/users/${selectedUserId}/roles`)}
            className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {t('admin.userRoles.manageButton')}
          </button>
        </div>
      </div>
    </div>
  );
}
