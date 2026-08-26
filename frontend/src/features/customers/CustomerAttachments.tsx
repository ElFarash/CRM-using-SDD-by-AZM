import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { downloadAttachment, listAttachments, uploadAttachment, type CustomerAttachment } from './api';

interface Props {
  customerId: string;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function CustomerAttachments({ customerId }: Props) {
  const { t } = useTranslation();
  const { token } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [attachments, setAttachments] = useState<CustomerAttachment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchAttachments = async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await listAttachments(token, customerId);
      setAttachments(res.items);
    } catch (err: any) {
      setError(err.message || t('customers.attachments.loadError'));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAttachments();
  }, [token, customerId]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;

    setIsUploading(true);
    setError(null);

    try {
      const uploaded = await uploadAttachment(token, customerId, file);
      setAttachments([uploaded, ...attachments]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      setError(err.message || t('customers.attachments.uploadError'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (attachment: CustomerAttachment) => {
    if (!token) return;
    setDownloadingId(attachment.id);
    setError(null);
    try {
      const { blob, filename } = await downloadAttachment(token, customerId, attachment.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || attachment.original_filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.message || t('customers.attachments.downloadError'));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-gray-900">{t('customers.attachments.title')}</h3>
        <div>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx,.txt"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="rounded-md bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isUploading ? t('customers.attachments.uploading') : t('customers.attachments.uploadButton')}
          </button>
        </div>
      </div>

      <p className="mb-5 text-xs text-gray-500">{t('customers.attachments.maxSizeHint')}</p>

      {error && (
        <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-gray-500">{t('customers.attachments.loading')}</div>
      ) : attachments.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-gray-500">
          {t('customers.attachments.empty')}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3.5"
            >
              <div className="min-w-0 break-words">
                <div className="text-sm font-semibold text-gray-900">{att.original_filename}</div>
                <div className="mt-1 text-xs text-gray-500">
                  {formatBytes(att.size_bytes)} &bull; {t('customers.attachments.by', {
                    author: att.uploader.full_name,
                    date: new Date(att.created_at).toLocaleString(),
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDownload(att)}
                disabled={downloadingId === att.id}
                className="shrink-0 rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-600 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t('customers.attachments.download')}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
