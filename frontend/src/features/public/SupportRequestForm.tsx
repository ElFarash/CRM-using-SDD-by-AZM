import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../../shared/LanguageSwitcher';
import { submitPublicTicket } from './api';

export function SupportRequestForm() {
  const { t } = useTranslation();

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contact.trim() || !description.trim()) {
      setError(t('publicForm.requiredError'));
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await submitPublicTicket({ name: name.trim(), contact: contact.trim(), description: description.trim() });
      setSubmitted(true);
    } catch (err: any) {
      setError(err.message || t('publicForm.submitError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-lg bg-white p-8 text-center shadow">
          <h1 className="mb-2 text-xl font-semibold text-gray-900">{t('publicForm.successTitle')}</h1>
          <p className="text-gray-600">{t('publicForm.successMessage')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md rounded-lg bg-white p-8 shadow">
        <div className="mb-4 flex justify-end">
          <LanguageSwitcher />
        </div>
        <h1 className="mb-1 text-xl font-semibold text-gray-900">{t('publicForm.title')}</h1>
        <p className="mb-6 text-sm text-gray-500">{t('publicForm.subtitle')}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-gray-700">{t('publicForm.nameLabel')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-700">{t('publicForm.contactLabel')}</label>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="w-full rounded border border-gray-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-gray-700">{t('publicForm.descriptionLabel')}</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-y rounded border border-gray-300 p-2.5 font-sans"
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? t('publicForm.submitting') : t('publicForm.submitButton')}
          </button>
        </form>
      </div>
    </div>
  );
}
