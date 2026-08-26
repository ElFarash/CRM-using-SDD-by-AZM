import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../app/ThemeProvider';
import { useAuth } from './AuthContext';
import LanguageSwitcher from '../../shared/LanguageSwitcher';

export default function LoginPage() {
  const { t } = useTranslation();
  const { signIn } = useAuth();
  const { logoUrl } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate('/');
    } catch {
      setError(t('login.error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow">
        <div className="mb-4 flex items-center justify-between">
          {logoUrl ? <img src={logoUrl} alt="" className="h-8 w-auto" /> : <span />}
          <LanguageSwitcher />
        </div>
        <h1 className="mb-6 text-xl font-semibold text-gray-900">{t('login.heading')}</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-gray-700">{t('login.email')}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-700">{t('login.password')}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded bg-[var(--brand-primary)] px-4 py-2 text-[var(--brand-primary-contrast)] hover:opacity-90 disabled:opacity-50"
          >
            {t('login.submit')}
          </button>
        </form>
      </div>
    </div>
  );
}
