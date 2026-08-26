import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { listArticles, type Article } from '../knowledge-base/api';
import { linkArticleToTicket, listTicketResources, unlinkArticleFromTicket, type TicketSuggestedResource } from './api';

interface Props {
  ticketId: string;
}

export function SuggestedResources({ ticketId }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [resources, setResources] = useState<TicketSuggestedResource[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticleId, setSelectedArticleId] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResources = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listTicketResources(token, ticketId);
      setResources(res.items);
    } catch (err: any) {
      setError(err.message || t('tickets.suggestedResources.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
    if (token) {
      listArticles(token).then((res) => setArticles(res.items)).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, ticketId]);

  const handleLink = async () => {
    if (!token || !selectedArticleId) return;
    setError(null);
    try {
      const created = await linkArticleToTicket(token, ticketId, selectedArticleId);
      setResources([created, ...resources]);
      setSelectedArticleId('');
    } catch (err: any) {
      setError(err.message || t('tickets.suggestedResources.linkError'));
    }
  };

  const handleUnlink = async (resourceId: string) => {
    if (!token) return;
    setError(null);
    try {
      await unlinkArticleFromTicket(token, ticketId, resourceId);
      setResources(resources.filter((r) => r.id !== resourceId));
    } catch (err: any) {
      setError(err.message || t('tickets.suggestedResources.unlinkError'));
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h3 className="mb-3 text-lg font-bold text-gray-900">{t('tickets.suggestedResources.title')}</h3>

      {error && <div className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <select
          value={selectedArticleId}
          onChange={(e) => setSelectedArticleId(e.target.value)}
          className="flex-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">{t('tickets.suggestedResources.selectPlaceholder')}</option>
          {articles.map((a) => (
            <option key={a.id} value={a.id}>
              {a.title}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleLink}
          disabled={!selectedArticleId}
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t('tickets.suggestedResources.linkButton')}
        </button>
      </div>

      {isLoading ? (
        <div className="p-4 text-center text-sm text-gray-500">{t('tickets.suggestedResources.loading')}</div>
      ) : resources.length === 0 ? (
        <p className="text-sm text-gray-500">{t('tickets.suggestedResources.empty')}</p>
      ) : (
        <div className="flex flex-col gap-2">
          {resources.map((resource) => (
            <div
              key={resource.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2.5"
            >
              <Link to={`/kb/${resource.article.id}`} className="break-words text-sm font-semibold text-blue-600 hover:text-blue-700">
                {resource.article.title}
              </Link>
              <button
                type="button"
                onClick={() => handleUnlink(resource.id)}
                className="text-sm font-semibold text-red-600 hover:text-red-700"
              >
                {t('tickets.suggestedResources.unlinkButton')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
