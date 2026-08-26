import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listQuickReplies, type QuickReply } from '../quick-replies/api';

interface Props {
  onInsert: (body: string) => void;
}

export function QuickReplyPicker({ onInsert }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [quickReplies, setQuickReplies] = useState<QuickReply[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    listQuickReplies(token)
      .then((res) => setQuickReplies(res.items))
      .catch((err) => setError(err.message || t('tickets.quickReplyPicker.loadError')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleInsert = () => {
    const selected = quickReplies.find((qr) => qr.id === selectedId);
    if (!selected) return;
    onInsert(selected.body);
  };

  if (error) {
    return <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>;
  }

  if (quickReplies.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        {t('tickets.quickReplyPicker.empty')}{' '}
        <Link to="/quick-replies" className="font-semibold text-blue-600 hover:text-blue-700">
          {t('tickets.quickReplyPicker.manageLink')}
        </Link>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <select
        value={selectedId}
        onChange={(e) => setSelectedId(e.target.value)}
        className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
      >
        <option value="">{t('tickets.quickReplyPicker.selectPlaceholder')}</option>
        {quickReplies.map((qr) => (
          <option key={qr.id} value={qr.id}>
            {qr.title}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={handleInsert}
        disabled={!selectedId}
        className="rounded-md bg-gray-900 px-4 py-2 font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {t('tickets.quickReplyPicker.insertButton')}
      </button>
    </div>
  );
}
