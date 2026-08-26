import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { createTask, listTasks, setTaskCompletion, type Task } from './api';

function isOverdue(task: Task): boolean {
  if (task.is_complete) return false;
  return new Date(task.due_date) < new Date(new Date().toDateString());
}

interface Props {
  /** When set, new tasks are linked to this ticket (used when embedded on a ticket detail view). */
  contextTicketId?: string;
  /** When set, new tasks are linked to this customer. */
  contextCustomerId?: string;
  /** When true, only the create form is shown (used to avoid duplicating the full list already on the dashboard). */
  compact?: boolean;
}

export function TaskList({ contextTicketId, contextCustomerId, compact = false }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = async () => {
    if (!token || compact) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listTasks(token);
      setTasks(res.items);
    } catch (err: any) {
      setError(err.message || t('tasks.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !title.trim() || !dueDate) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const created = await createTask(token, {
        title: title.trim(),
        due_date: dueDate,
        ticket_id: contextTicketId,
        customer_id: contextCustomerId,
      });
      setTasks([...tasks, created].sort((a, b) => a.due_date.localeCompare(b.due_date)));
      setTitle('');
      setDueDate('');
    } catch (err: any) {
      setError(err.message || t('tasks.addError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (task: Task) => {
    if (!token) return;
    setError(null);
    try {
      const updated = await setTaskCompletion(token, task.id, !task.is_complete);
      setTasks(tasks.map((tk) => (tk.id === updated.id ? updated : tk)));
    } catch (err: any) {
      setError(err.message || t('tasks.updateError'));
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-bold text-gray-900">{t('tasks.title')}</h2>

      <form onSubmit={handleSubmit} className="mb-4 flex flex-wrap gap-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t('tasks.titlePlaceholder')}
          className="min-w-[160px] flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="rounded-md border border-gray-300 px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={isSubmitting || !title.trim() || !dueDate}
          className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {t('tasks.addButton')}
        </button>
      </form>

      {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {compact ? null : isLoading ? (
        <div className="p-6 text-center text-gray-500">{t('tasks.loading')}</div>
      ) : tasks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-gray-500">
          {t('tasks.empty')}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-200 px-3 py-2.5"
            >
              <input
                type="checkbox"
                checked={task.is_complete}
                onChange={() => handleToggle(task)}
                className="h-4 w-4"
              />
              <div className="min-w-0 flex-1 break-words">
                <span className={task.is_complete ? 'text-gray-400 line-through' : 'text-gray-900'}>
                  {task.title}
                </span>
                {(task.ticket || task.customer) && (
                  <span className="ms-2 text-xs text-gray-400">
                    {task.ticket ? `(${task.ticket.title})` : task.customer ? `(${task.customer.name})` : ''}
                  </span>
                )}
              </div>
              <span
                className={`text-xs ${
                  isOverdue(task) ? 'font-semibold text-red-600' : 'text-gray-400'
                }`}
              >
                {isOverdue(task) ? t('tasks.overdue') + ' · ' : ''}
                {task.due_date}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
