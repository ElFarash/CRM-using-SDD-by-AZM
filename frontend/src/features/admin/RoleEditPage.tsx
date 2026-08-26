import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { createRole, listPermissions, listRoles, updateRole, type PermissionOut, type RoleOut } from './api';

export function RoleEditPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const { t } = useTranslation();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [permissions, setPermissions] = useState<PermissionOut[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [selectedPermissionIds, setSelectedPermissionIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !id) return;
    setIsLoading(true);
    setError(null);
    Promise.all([listPermissions(token), isNew ? Promise.resolve(null) : listRoles(token)])
      .then(([permsRes, rolesRes]) => {
        setPermissions(permsRes.items);
        if (!isNew && rolesRes) {
          const role = rolesRes.items.find((r: RoleOut) => r.id === id);
          if (role) {
            setName(role.name);
            setDescription(role.description || '');
            setIsActive(role.is_active);
            setSelectedPermissionIds(new Set(role.permissions.map((p) => p.id)));
          } else {
            setError(t('admin.roles.notFound'));
          }
        }
      })
      .catch((err) => setError(err.message || t('admin.roles.loadError')))
      .finally(() => setIsLoading(false));
  }, [token, id, isNew, t]);

  const togglePermission = (permId: string) => {
    setSelectedPermissionIds((prev) => {
      const next = new Set(prev);
      if (next.has(permId)) next.delete(permId);
      else next.add(permId);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !name.trim()) return;
    setError(null);
    setIsSaving(true);
    try {
      if (isNew) {
        await createRole(token, {
          name: name.trim(),
          description: description.trim() || null,
          permission_ids: Array.from(selectedPermissionIds),
        });
      } else if (id) {
        await updateRole(token, id, {
          name: name.trim(),
          description: description.trim() || null,
          is_active: isActive,
          permission_ids: Array.from(selectedPermissionIds),
        });
      }
      navigate('/admin/roles');
    } catch (err: any) {
      setError(err.message || t('admin.roles.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-gray-500">
        {t('admin.roles.loading')}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <Link to="/admin/roles" className="text-sm text-gray-500 hover:text-gray-700">
          <span className="inline-block rtl:rotate-180">&larr;</span> {t('admin.roles.backToList')}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">
          {isNew ? t('admin.roles.newTitle') : t('admin.roles.editTitle')}
        </h1>
      </div>

      {error && <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-700">{error}</div>}

      <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-4">
          <label className="mb-1 block text-sm font-semibold text-gray-700">{t('admin.roles.nameLabel')}</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="mb-4">
          <label className="mb-1 block text-sm font-semibold text-gray-700">{t('admin.roles.descriptionLabel')}</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-y rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        {!isNew && (
          <div className="mb-4 flex items-center gap-2">
            <input
              id="role-active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            <label htmlFor="role-active" className="text-sm font-semibold text-gray-700">
              {t('admin.active')}
            </label>
          </div>
        )}
        <div className="mb-6">
          <label className="mb-2 block text-sm font-semibold text-gray-700">{t('admin.roles.permissionsLabel')}</label>
          <div className="grid grid-cols-1 gap-2 rounded-md border border-gray-200 p-3 sm:grid-cols-2">
            {permissions.map((perm) => (
              <label key={perm.id} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={selectedPermissionIds.has(perm.id)}
                  onChange={() => togglePermission(perm.id)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span title={perm.description}>{perm.code}</span>
              </label>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {t('admin.roles.saveButton')}
        </button>
      </form>
    </div>
  );
}
