import { useTranslation } from 'react-i18next';
import { Link, Navigate, Outlet } from 'react-router-dom';
import { useTheme } from '../../app/ThemeProvider';
import { NotificationBell } from '../notifications/NotificationBell';
import { useAuth } from './AuthContext';

function AppNavBar() {
  const { logoUrl } = useTheme();
  return (
    <div className="flex items-center justify-between bg-[var(--brand-primary)] px-4 py-2">
      <Link to="/" className="flex items-center gap-2">
        {logoUrl && <img src={logoUrl} alt="" className="h-6 w-auto" />}
      </Link>
      <NotificationBell />
    </div>
  );
}

export default function ProtectedRoute({ requires }: { requires?: string }) {
  const { t } = useTranslation();
  const { token, isLoading, hasPermission } = useAuth();

  if (isLoading) return null;
  if (!token) return <Navigate to="/login" replace />;

  if (requires && !hasPermission(requires)) {
    return (
      <div>
        <AppNavBar />
        <div className="mx-auto max-w-3xl px-4 py-12 text-center">
          <p className="text-lg font-semibold text-gray-900">{t('common.forbiddenTitle')}</p>
          <p className="mt-2 text-sm text-gray-500">{t('common.forbiddenMessage')}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AppNavBar />
      <Outlet />
    </div>
  );
}
