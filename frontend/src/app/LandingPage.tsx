import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import LanguageSwitcher from '../shared/LanguageSwitcher';

export default function LandingPage() {
  const { t } = useTranslation();
  const { user, signOut, hasPermission } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
      <div className="mx-auto max-w-2xl rounded-lg bg-white p-4 shadow sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-semibold text-gray-900">{t('landing.heading')}</h1>
          <LanguageSwitcher />
        </div>
        {user && <p className="mb-6 text-gray-700">{t('landing.signedInAs', { name: user.full_name })}</p>}
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="rounded bg-[var(--brand-primary)] px-4 py-2 text-[var(--brand-primary-contrast)] hover:opacity-90 font-semibold"
          >
            {t('landing.goToDashboard')}
          </button>
          <button
            onClick={() => navigate('/tickets')}
            className="rounded bg-[var(--brand-primary)] px-4 py-2 text-[var(--brand-primary-contrast)] hover:opacity-90 font-semibold"
          >
            {t('landing.goToTickets')}
          </button>
          <button
            onClick={() => navigate('/customers')}
            className="rounded bg-[var(--brand-primary)] px-4 py-2 text-[var(--brand-primary-contrast)] hover:opacity-90 font-semibold"
          >
            {t('landing.goToCustomers')}
          </button>
          <button
            onClick={() => navigate('/kb')}
            className="rounded bg-[var(--brand-primary)] px-4 py-2 text-[var(--brand-primary-contrast)] hover:opacity-90 font-semibold"
          >
            {t('knowledgeBase.title')}
          </button>
          <button
            onClick={() => navigate('/reports/dashboard')}
            className="rounded bg-[var(--brand-primary)] px-4 py-2 text-[var(--brand-primary-contrast)] hover:opacity-90 font-semibold"
          >
            {t('reports.nav.dashboard')}
          </button>
          <button
            onClick={() => navigate('/org')}
            className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
          >
            {t('landing.goToOrg')}
          </button>
          <button
            onClick={handleSignOut}
            className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
          >
            {t('landing.signOut')}
          </button>
        </div>

        {(hasPermission('roles:manage') ||
          hasPermission('audit:view') ||
          hasPermission('config:view') ||
          hasPermission('config:manage') ||
          hasPermission('integrations:manage')) && (
          <div className="mt-6 border-t border-gray-200 pt-6">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
              {t('landing.adminSection')}
            </h2>
            <div className="flex flex-wrap gap-3">
              {hasPermission('roles:manage') && (
                <button
                  onClick={() => navigate('/admin/roles')}
                  className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                >
                  {t('landing.goToRoles')}
                </button>
              )}
              {hasPermission('audit:view') && (
                <button
                  onClick={() => navigate('/admin/audit-log')}
                  className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                >
                  {t('landing.goToAuditLog')}
                </button>
              )}
              {hasPermission('config:view') && (
                <>
                  <button
                    onClick={() => navigate('/ticket-settings')}
                    className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                  >
                    {t('landing.goToTicketSettings')}
                  </button>
                  <button
                    onClick={() => navigate('/sla-policies')}
                    className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                  >
                    {t('landing.goToSlaPolicies')}
                  </button>
                  <button
                    onClick={() => navigate('/quick-replies')}
                    className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                  >
                    {t('landing.goToQuickReplies')}
                  </button>
                </>
              )}
              {hasPermission('integrations:manage') && (
                <>
                  <button
                    onClick={() => navigate('/admin/api-keys')}
                    className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                  >
                    {t('landing.goToApiKeys')}
                  </button>
                  <button
                    onClick={() => navigate('/admin/erp-sync')}
                    className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                  >
                    {t('landing.goToErpSync')}
                  </button>
                  <button
                    onClick={() => navigate('/admin/webhooks')}
                    className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                  >
                    {t('landing.goToWebhooks')}
                  </button>
                </>
              )}
              {hasPermission('config:manage') && (
                <button
                  onClick={() => navigate('/admin/branding')}
                  className="rounded border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-100"
                >
                  {t('landing.goToBranding')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
