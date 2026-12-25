import { useEffect, useState } from 'react';
import {
  FileText,
  Download,
  Upload,
  Search,
  X,
  Eye,
} from 'lucide-react';
import { api, API_BASE_URL } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Category, DocumentItem } from '../types';
import { RoleBadge } from '../components/RoleBadge';
import { DocumentPreviewModal } from '../components/DocumentPreviewModal';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [loading, setLoading] = useState(true);

  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploadCatId, setUploadCatId] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploadMsg, setUploadMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  const fetchDocs = () => {
    setLoading(true);
    api
      .get('/documents', {
        params: {
          search: search.trim() || undefined,
          categoryId: categoryId || undefined,
        },
      })
      .then((res) => setDocs(res.data.data.items || []))
      .catch(() => setDocs([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchDocs();
  }, [categoryId]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setUploadMsg('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      if (description) formData.append('description', description);
      if (uploadCatId) formData.append('categoryId', uploadCatId);

      const res = await api.post('/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const status = res.data.data.status;
      setShowUpload(false);
      setTitle('');
      setDescription('');
      setFile(null);
      if (status === 'PENDING') {
        showToast(
          'Tải lên thành công! Tài liệu của sinh viên đang chờ Giảng viên/Admin duyệt.'
        );
      } else {
        showToast('Tải lên tài liệu thành công!');
        fetchDocs();
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        'Upload thất bại. Kiểm tra định dạng/dung lượng file.';
      setUploadMsg(msg);
      showToast(msg, 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-ocean-700 to-ocean-500 text-white p-6 md:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
        <div>
          <h1 className="text-2xl font-bold">Kho Tài liệu Học tập CNTT</h1>
          <p className="text-ocean-100 text-sm mt-1">
            Slide bài giảng, đề cương, tài liệu tham khảo (.pdf, .docx, .pptx, .zip)
          </p>
        </div>
        {user && (
          <button
            onClick={() => setShowUpload(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-ocean-700 hover:bg-ocean-50 font-semibold text-sm shadow transition shrink-0"
          >
            <Upload className="w-4 h-4" />
            Chia sẻ tài liệu
          </button>
        )}
      </div>

      {/* Bộ lọc */}
      <div className="bg-white rounded-2xl border border-ocean-100 p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchDocs();
          }}
          className="flex-1 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ocean-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên tài liệu..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-ocean-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-ocean-600 text-white text-sm font-medium hover:bg-ocean-700 transition"
          >
            Tìm
          </button>
        </form>

        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-ocean-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-ocean-500"
        >
          <option value="">Tất cả chuyên mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Danh sách tài liệu */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-ocean-100 p-5 h-44 animate-pulse"
            />
          ))}
        </div>
      ) : docs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ocean-100 p-12 text-center text-slate-500">
          Chưa có tài liệu nào được xuất bản trong mục này.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl border border-ocean-100 hover:border-ocean-300 shadow-sm p-5 flex flex-col justify-between gap-4 transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-ocean-50 text-ocean-600 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-ocean-100 text-ocean-800">
                    {doc.fileType}
                  </span>
                </div>
                <h3 className="font-bold text-slate-800 mb-1 line-clamp-2">
                  {doc.title}
                </h3>
                {doc.description && (
                  <p className="text-xs text-slate-500 line-clamp-2 mb-2">
                    {doc.description}
                  </p>
                )}
                {doc.category && (
                  <span className="inline-block text-[11px] bg-ocean-50 text-ocean-700 px-2 py-0.5 rounded-md">
                    {doc.category.name}
                  </span>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-slate-700">
                      {doc.uploader.fullName}
                    </span>
                    <RoleBadge role={doc.uploader.role} />
                  </div>
                  <span>{formatBytes(doc.fileSizeBytes)}</span>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-ocean-50 hover:bg-ocean-100 text-ocean-700 border border-ocean-200 text-sm font-semibold transition"
                  >
                    <Eye className="w-4 h-4" />
                    Xem trước
                  </button>
                  <a
                    href={`${API_BASE_URL}/documents/${doc.id}/download`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-semibold transition"
                  >
                    <Download className="w-4 h-4" />
                    Tải ({doc.downloadCount})
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Xem trước tài liệu */}
      <DocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      {/* Modal Upload tài liệu */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-xl border border-ocean-100">
            <div className="bg-ocean-600 text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold">Chia sẻ tài liệu mới</h3>
              <button onClick={() => setShowUpload(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUpload} className="p-6 space-y-4">
              {uploadMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {uploadMsg}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tên tài liệu
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Slide môn Cơ sở dữ liệu - Chương 3"
                  className="w-full px-3.5 py-2 rounded-xl border border-ocean-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Chuyên mục
                </label>
                <select
                  value={uploadCatId}
                  onChange={(e) => setUploadCatId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-ocean-200 text-sm bg-white"
                >
                  <option value="">-- Chọn chuyên mục --</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Mô tả ngắn
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-ocean-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Chọn file (PDF, DOCX, PPTX, ZIP - tối đa 20MB)
                </label>
                <input
                  type="file"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-ocean-50 file:text-ocean-700 file:font-semibold hover:file:bg-ocean-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-5 py-2 rounded-xl text-sm font-semibold bg-ocean-600 text-white hover:bg-ocean-700 disabled:opacity-60"
                >
                  {uploading ? 'Đang tải lên...' : 'Tải lên'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
