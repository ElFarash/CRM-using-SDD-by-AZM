import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { API_BASE } from '../../shared/api';
import { getBranding, updateBranding, type BrandingOut } from './api';

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/svg+xml'];
const MAX_SIZE_BYTES = 2 * 1024 * 1024;

export function BrandingSettingsPage() {
  const { t } = useTranslation();
  const { token, hasPermission } = useAuth();
  const navigate = useNavigate();
  const canManage = hasPermission('config:manage');

  const [branding, setBranding] = useState<BrandingOut | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState<string | null>(null);
  const [color, setColor] = useState('#2563eb');
  const [removeLogo, setRemoveLogo] = useState(false);
  const [removeColor, setRemoveColor] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    getBranding()
      .then((b) => {
        setBranding(b);
        if (b.primary_color_hex) setColor(b.primary_color_hex);
      })
      .catch(() => setError(t('admin.branding.loadError')))
      .finally(() => setIsLoading(false));
  }, [t]);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setError(null);
    setSuccess(false);
    if (!file) {
      setLogoFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError(t('admin.branding.errorInvalidType'));
      e.target.value = '';
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError(t('admin.branding.errorTooLarge'));
      e.target.value = '';
      return;
    }
    setRemoveLogo(false);
    setLogoFile(file);
  };

  const handleRemoveLogo = () => {
    if (!window.confirm(t('admin.branding.removeLogoConfirm'))) return;
    setLogoFile(null);
    setRemoveLogo(true);
  };

  const handleRemoveColor = () => {
    if (!window.confirm(t('admin.branding.removeColorConfirm'))) return;
    setRemoveColor(true);
    setColor('#2563eb');
  };

  const handleSave = async () => {
    if (!token) return;
    setIsSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const updated = await updateBranding(token, {
        logo: logoFile,
        primary_color_hex: removeColor ? undefined : color,
        remove_logo: removeLogo,
        remove_color: removeColor,
      });
      setBranding(updated);
      setLogoFile(null);
      setRemoveLogo(false);
      setRemoveColor(false);
      if (updated.primary_color_hex) setColor(updated.primary_color_hex);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || t('admin.branding.saveError'));
    } finally {
      setIsSaving(false);
    }
  };

  const currentLogoUrl = branding?.logo_url ? `${API_BASE}${branding.logo_url}` : null;
  const displayedLogoUrl = logoPreviewUrl ?? (removeLogo ? null : currentLogoUrl);
  const previewColor = removeColor ? '#2563eb' : color;

  if (isLoading) {
    return <div className="p-12 text-center text-gray-500">{t('reports.common.loading')}</div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold text-gray-900">{t('admin.branding.title')}</h1>
      <p className="mb-6 text-sm text-gray-500">{t('admin.branding.subtitle')}</p>

      {!canManage && <p className="mb-4 text-sm text-gray-500">{t('admin.readOnlyNotice')}</p>}
      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {success && <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{t('admin.branding.saveSuccess')}</div>}

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-gray-700">{t('admin.branding.logoLabel')}</label>
        <div className="mb-3 flex items-center gap-4">
          {displayedLogoUrl ? (
            <img src={displayedLogoUrl} alt={t('admin.branding.currentLogoAlt')} className="h-12 w-auto rounded border border-gray-200 bg-gray-50 p-1" />
          ) : (
            <span className="text-sm text-gray-400">{t('admin.branding.noLogo')}</span>
          )}
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept="image/png,image/jpeg,image/svg+xml"
              onChange={handleFileChange}
              className="text-sm"
            />
            {(currentLogoUrl || logoFile) && !removeLogo && (
              <button
                type="button"
                onClick={handleRemoveLogo}
                className="text-sm font-semibold text-red-600 hover:text-red-700"
              >
                {t('admin.branding.removeLogoButton')}
              </button>
            )}
          </div>
        )}
        <p className="mt-2 text-xs text-gray-400">{t('admin.branding.logoHint')}</p>
      </div>

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-gray-700">{t('admin.branding.colorLabel')}</label>
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={color}
            disabled={!canManage}
            onChange={(e) => {
              setColor(e.target.value);
              setRemoveColor(false);
            }}
            className="h-10 w-16 cursor-pointer rounded border border-gray-300"
          />
          <span className="text-sm text-gray-600">{color}</span>
          {canManage && branding?.primary_color_hex && !removeColor && (
            <button
              type="button"
              onClick={handleRemoveColor}
              className="text-sm font-semibold text-red-600 hover:text-red-700"
            >
              {t('admin.branding.removeColorButton')}
            </button>
          )}
        </div>
      </div>

      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <label className="mb-3 block text-sm font-semibold text-gray-700">{t('admin.branding.previewLabel')}</label>
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-4 py-3"
          style={{ backgroundColor: previewColor }}
        >
          <div className="flex items-center gap-2">
            {displayedLogoUrl && <img src={displayedLogoUrl} alt="" className="h-6 w-auto" />}
            <span className="font-semibold text-white">{t('admin.branding.previewNavTitle')}</span>
          </div>
          <button
            type="button"
            className="rounded bg-white/90 px-3 py-1.5 text-sm font-semibold"
            style={{ color: previewColor }}
            disabled
          >
            {t('admin.branding.previewButton')}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {canManage && (
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="rounded-md bg-[var(--brand-primary)] px-5 py-2.5 font-semibold text-[var(--brand-primary-contrast)] hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? t('admin.branding.saving') : t('admin.branding.saveButton')}
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate('/')}
          className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
        >
          {t('org.back')}
        </button>
      </div>
    </div>
  );
}
