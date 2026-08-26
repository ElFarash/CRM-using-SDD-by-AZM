import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { addInteraction, listInteractions, type CustomerInteraction } from './api';

interface Props {
  customerId: string;
}

export function CustomerInteractions({ customerId }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [interactions, setInteractions] = useState<CustomerInteraction[]>([]);
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInteractions = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listInteractions(token, customerId);
      setInteractions(res.items);
    } catch (err: any) {
      setError(err.message || t('customers.interactions.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInteractions();
  }, [token, customerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !description.trim()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const created = await addInteraction(token, customerId, description.trim());
      setInteractions([...interactions, created]);
      setDescription('');
    } catch (err: any) {
      setError(err.message || t('customers.interactions.saveError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-bold text-gray-900">{t('customers.interactions.title')}</h3>

      <form onSubmit={handleSubmit} className="mb-6">
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('customers.interactions.addPlaceholder')}
          className="mb-3 w-full resize-y rounded-md border border-gray-300 p-3 font-sans text-sm"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !description.trim()}
            className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? t('customers.saving') : t('customers.interactions.addButton')}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-gray-500">{t('customers.interactions.loading')}</div>
      ) : interactions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-gray-500">
          {t('customers.interactions.empty')}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {interactions.map((entry) => (
            <div
              key={entry.id}
              className="rounded-lg border border-gray-200 border-l-4 border-l-blue-500 bg-gray-50 p-4"
            >
              <p className="whitespace-pre-wrap text-sm text-gray-800">{entry.description}</p>
              <div className="mt-2 text-xs text-gray-500">
                {t('customers.interactions.by', {
                  author: entry.author.full_name,
                  date: new Date(entry.created_at).toLocaleString(),
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
