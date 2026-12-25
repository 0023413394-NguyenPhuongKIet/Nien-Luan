import { useEffect, useState } from 'react';
import { Download, FileText, X } from 'lucide-react';
import { api, API_BASE_URL } from '../api/client';

export interface PreviewableDocument {
  id: string;
  title: string;
  fileName?: string;
  fileType: string;
  fileSizeBytes?: number;
}

function formatBytes(bytes?: number): string {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentPreviewModal({
  doc,
  onClose,
}: {
  doc: PreviewableDocument | null;
  onClose: () => void;
}) {
  const [previewText, setPreviewText] = useState('');
  const [previewHtml, setPreviewHtml] = useState('');
  const [previewBlobUrl, setPreviewBlobUrl] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    if (!doc) return;
    let revokedUrl = '';
    let cancelled = false;

    setPreviewText('');
    setPreviewHtml('');
    setPreviewBlobUrl('');
    setPreviewError('');

    const ext = doc.fileType.toLowerCase();
    if (ext === 'pdf') {
      setLoadingPreview(true);
      fetch(`${API_BASE_URL}/documents/${doc.id}/preview`)
        .then(async (res) => {
          if (!res.ok) throw new Error('Không thể tải file xem trước');
          const blob = await res.blob();
          const pdfBlob = new Blob([blob], { type: 'application/pdf' });
          revokedUrl = URL.createObjectURL(pdfBlob);
          if (!cancelled) setPreviewBlobUrl(revokedUrl);
        })
        .catch(() => {
          if (!cancelled) {
            setPreviewError(
              'Không thể tải file PDF xem trước. Vui lòng thử tải xuống.'
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingPreview(false);
        });
    } else if (ext === 'docx') {
      setLoadingPreview(true);
      api
        .get(`/documents/${doc.id}/preview-docx`)
        .then((res) => {
          if (!cancelled) {
            setPreviewHtml(res.data.data.html || '<p>Tài liệu trống.</p>');
          }
        })
        .catch(() => {
          if (!cancelled) {
            setPreviewError(
              'Không thể đọc nội dung file DOCX. Vui lòng thử tải xuống.'
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingPreview(false);
        });
    } else if (ext === 'txt' || ext === 'md') {
      setLoadingPreview(true);
      fetch(`${API_BASE_URL}/documents/${doc.id}/preview`)
        .then(async (res) => {
          if (!res.ok) throw new Error('Không thể tải nội dung');
          const text = await res.text();
          if (!cancelled) setPreviewText(text);
        })
        .catch(() => {
          if (!cancelled) {
            setPreviewError('Không thể tải nội dung xem trước.');
          }
        })
        .finally(() => {
          if (!cancelled) setLoadingPreview(false);
        });
    }

    return () => {
      cancelled = true;
      if (revokedUrl) URL.revokeObjectURL(revokedUrl);
    };
  }, [doc]);

  if (!doc) return null;

  const ext = doc.fileType.toLowerCase();
  const sizeText = formatBytes(doc.fileSizeBytes);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden shadow-2xl border border-ocean-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-ocean-600 text-white px-6 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-bold truncate">{doc.title}</h3>
            <p className="text-xs text-ocean-100 truncate">
              {doc.fileName || `${doc.title}.${ext}`}
              {sizeText ? ` • ${sizeText}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`${API_BASE_URL}/documents/${doc.id}/download`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white text-ocean-700 text-xs font-semibold hover:bg-ocean-50"
            >
              <Download className="w-3.5 h-3.5" />
              Tải xuống
            </a>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-ocean-700 transition"
              aria-label="Đóng xem trước"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-50 overflow-auto">
          {ext === 'pdf' ? (
            loadingPreview ? (
              <div className="h-full flex items-center justify-center text-sm text-ocean-700">
                Đang tải tài liệu PDF...
              </div>
            ) : previewError ? (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
                <p className="text-sm text-red-600 font-medium">{previewError}</p>
                <a
                  href={`${API_BASE_URL}/documents/${doc.id}/download`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ocean-600 text-white text-sm font-semibold hover:bg-ocean-700"
                >
                  <Download className="w-4 h-4" />
                  Tải xuống ngay
                </a>
              </div>
            ) : (
              <iframe
                src={previewBlobUrl}
                title={doc.title}
                className="w-full h-full border-0"
              />
            )
          ) : ext === 'docx' ? (
            <div className="p-6">
              {loadingPreview ? (
                <p className="text-sm text-ocean-700 text-center py-10">
                  Đang đọc nội dung tài liệu Word (.docx)...
                </p>
              ) : previewError ? (
                <p className="text-sm text-red-600 text-center py-10">
                  {previewError}
                </p>
              ) : (
                <div
                  className="bg-white p-8 rounded-2xl border border-ocean-100 shadow-sm markdown-body max-w-none"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              )}
            </div>
          ) : ext === 'txt' || ext === 'md' ? (
            <div className="p-6">
              {loadingPreview ? (
                <p className="text-sm text-slate-500">Đang tải nội dung...</p>
              ) : previewError ? (
                <p className="text-sm text-red-600">{previewError}</p>
              ) : (
                <pre className="whitespace-pre-wrap text-sm text-slate-800 font-mono bg-white p-5 rounded-2xl border border-ocean-100">
                  {previewText}
                </pre>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center space-y-3">
              <FileText className="w-12 h-12 text-ocean-400" />
              <p className="font-semibold text-slate-700">
                Trình duyệt không hỗ trợ xem trực tiếp định dạng .
                {doc.fileType.toUpperCase()}
              </p>
              <p className="text-xs text-slate-500">
                Vui lòng tải xuống để mở bằng Microsoft Office hoặc phần mềm giải nén.
              </p>
              <a
                href={`${API_BASE_URL}/documents/${doc.id}/download`}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ocean-600 text-white text-sm font-semibold hover:bg-ocean-700"
              >
                <Download className="w-4 h-4" />
                Tải xuống ngay
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
