import { useTranslation } from 'react-i18next';
import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useTheme } from '../../app/ThemeProvider';
import LanguageSwitcher from '../../shared/LanguageSwitcher';
import { usePortalAuth } from './PortalAuthContext';

export function PortalLayout() {
  const { t } = useTranslation();
  const { token, customer, isLoading, signOut } = usePortalAuth();
  const { logoUrl } = useTheme();
  const navigate = useNavigate();

  if (isLoading) return null;
  if (!token) return <Navigate to="/portal/sign-in" replace />;

  const handleSignOut = async () => {
    await signOut();
    navigate('/portal/sign-in');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-[var(--brand-primary)] px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          {logoUrl && <img src={logoUrl} alt="" className="h-7 w-auto" />}
          <span className="text-lg font-bold text-[var(--brand-primary-contrast)]">{t('portal.nav.title')}</span>
          <Link
            to="/portal/tickets"
            className="text-sm font-medium text-[var(--brand-primary-contrast)] opacity-90 hover:opacity-100"
          >
            {t('portal.nav.myTickets')}
          </Link>
          <Link
            to="/portal/tickets/new"
            className="text-sm font-medium text-[var(--brand-primary-contrast)] opacity-90 hover:opacity-100"
          >
            {t('portal.nav.submitTicket')}
          </Link>
          <Link
            to="/portal/kb"
            className="text-sm font-medium text-[var(--brand-primary-contrast)] opacity-90 hover:opacity-100"
          >
            {t('portal.nav.knowledgeBase')}
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <LanguageSwitcher />
          {customer && <span className="text-sm text-[var(--brand-primary-contrast)] opacity-90">{customer.name}</span>}
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded border border-[var(--brand-primary-contrast)]/40 px-3 py-1.5 text-sm text-[var(--brand-primary-contrast)] hover:bg-black/10"
          >
            {t('portal.nav.signOut')}
          </button>
        </div>
      </div>
      <Outlet />
    </div>
  );
}
