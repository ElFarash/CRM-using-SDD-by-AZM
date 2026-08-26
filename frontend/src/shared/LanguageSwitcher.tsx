import { useTranslation } from 'react-i18next';
import { useAuth } from '../features/auth/AuthContext';

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const { token, setPreferredLanguage } = useAuth();

  const handleChange = async (language: 'en' | 'ar') => {
    if (token) {
      await setPreferredLanguage(language);
    } else {
      i18n.changeLanguage(language);
    }
  };

  return (
    <select
      value={i18n.language}
      onChange={(e) => handleChange(e.target.value as 'en' | 'ar')}
      className="rounded border border-gray-300 px-2 py-1 text-sm"
      aria-label="language"
    >
      <option value="en">{t('language.en')}</option>
      <option value="ar">{t('language.ar')}</option>
    </select>
  );
}
