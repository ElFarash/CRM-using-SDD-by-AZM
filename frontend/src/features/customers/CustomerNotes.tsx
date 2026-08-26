import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { addNote, listNotes, type CustomerNote } from './api';

interface Props {
  customerId: string;
}

export function CustomerNotes({ customerId }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [notes, setNotes] = useState<CustomerNote[]>([]);
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNotes = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listNotes(token, customerId);
      setNotes(res.items);
    } catch (err: any) {
      setError(err.message || t('customers.notes.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [token, customerId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !text.trim()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const created = await addNote(token, customerId, text.trim());
      setNotes([created, ...notes]);
      setText('');
    } catch (err: any) {
      setError(err.message || t('customers.notes.saveError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-bold text-gray-900">{t('customers.notes.title')}</h3>

      <form onSubmit={handleSubmit} className="mb-6">
        <textarea
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('customers.notes.addPlaceholder')}
          className="mb-3 w-full resize-y rounded-md border border-gray-300 p-3 font-sans text-sm"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting || !text.trim()}
            className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? t('customers.saving') : t('customers.notes.addButton')}
          </button>
        </div>
      </form>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-gray-500">{t('customers.notes.loading')}</div>
      ) : notes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-gray-500">
          {t('customers.notes.empty')}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {notes.map((note) => (
            <div key={note.id} className="rounded-lg border border-gray-200 bg-gray-50 p-4">
              <p className="whitespace-pre-wrap text-sm text-gray-800">{note.text}</p>
              <div className="mt-2 text-xs text-gray-500">
                {t('customers.notes.by', {
                  author: note.author.full_name,
                  date: new Date(note.created_at).toLocaleString(),
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
