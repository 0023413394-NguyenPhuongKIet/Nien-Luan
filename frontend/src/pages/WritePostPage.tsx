import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Eye, Edit3, Send, ImagePlus, X } from 'lucide-react';
import { api, BACKEND_ORIGIN } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Category, PostType } from '../types';

export function WritePostPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { slug } = useParams<{ slug?: string }>();
  const isEditing = Boolean(slug);

  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [loadingPost, setLoadingPost] = useState(false);

  const [title, setTitle] = useState('');
  const [type, setType] = useState<PostType>('BLOG');
  const [categoryId, setCategoryId] = useState<string>('');
  const [tagsInput, setTagsInput] = useState('');
  const [content, setContent] = useState('');
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [preview, setPreview] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    api
      .get('/categories')
      .then((res) => setCategories(res.data.data || []))
      .catch(() => {});

    if (slug) {
      setLoadingPost(true);
      api
        .get(`/posts/${slug}`)
        .then((res) => {
          const p = res.data.data;
          const isPrivileged =
            user.role === 'ADMIN' || user.role === 'LECTURER';
          if (p.author.id !== user.id && !isPrivileged) {
            showToast('Bạn không có quyền chỉnh sửa bài viết này', 'error');
            navigate(`/posts/${slug}`);
            return;
          }
          setEditingPostId(p.id);
          setTitle(p.title);
          setType(p.type);
          setCategoryId(p.category?.id ? String(p.category.id) : '');
          setTagsInput((p.tags || []).map((t: any) => t.name).join(', '));
          setContent(p.content);
          setExistingImages(p.images || []);
        })
        .catch(() => {
          setError('Không thể tải dữ liệu bài viết để chỉnh sửa');
        })
        .finally(() => setLoadingPost(false));
    }
  }, [user, navigate, slug]);

  const handleSelectImages = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const maxNew = Math.max(0, 10 - existingImages.length);
    const combined = [...selectedFiles, ...files].slice(0, maxNew);
    setSelectedFiles(combined);
    setPreviewUrls(combined.map((f) => URL.createObjectURL(f)));
    e.target.value = '';
  };

  const handleRemoveExistingImage = (idx: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRemoveImage = (idx: number) => {
    const next = selectedFiles.filter((_, i) => i !== idx);
    setSelectedFiles(next);
    setPreviewUrls(next.map((f) => URL.createObjectURL(f)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      let uploadedImages: string[] = [];
      if (selectedFiles.length > 0) {
        const formData = new FormData();
        selectedFiles.forEach((f) => formData.append('images', f));
        const uploadRes = await api.post('/posts/upload-images', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        uploadedImages = uploadRes.data.data.urls || [];
      }

      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);

      const finalImages = [...existingImages, ...uploadedImages];

      if (isEditing && editingPostId) {
        await api.patch(`/posts/${editingPostId}`, {
          title,
          content,
          type,
          categoryId: categoryId ? Number(categoryId) : undefined,
          tags,
          images: finalImages,
        });
        showToast('Đã cập nhật bài viết thành công');
        navigate(`/posts/${slug}`);
        return;
      }

      const res = await api.post('/posts', {
        title,
        content,
        type,
        status: 'PUBLISHED',
        categoryId: categoryId ? Number(categoryId) : undefined,
        tags,
        images: finalImages,
      });

      const created = res.data.data;
      if (created.status === 'PENDING') {
        showToast(
          'Bài viết của bạn đã được gửi thành công và đang chờ Admin phê duyệt!'
        );
        navigate('/');
      } else {
        showToast('Đã đăng bài viết thành công');
        navigate(`/posts/${created.slug}`);
      }
    } catch (err: any) {
      const data = err?.response?.data;
      const details = Array.isArray(data?.errors)
        ? data.errors.map((x: any) => x.message).join('. ')
        : '';
      const msg = details
        ? `${data?.message || 'Lỗi'}: ${details}`
        : data?.message || 'Lưu bài viết thất bại. Kiểm tra lại dữ liệu.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingPost) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-sm text-ocean-700">
        Đang tải dữ liệu bài viết...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white rounded-3xl border border-ocean-100 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-ocean-600 to-ocean-500 px-6 py-5 text-white">
          <h1 className="text-xl font-bold">
            {isEditing ? 'Chỉnh sửa bài viết / câu hỏi' : 'Tạo bài viết mới / Đặt câu hỏi'}
          </h1>
          <p className="text-ocean-100 text-sm">
            Hỗ trợ định dạng Markdown và chèn code block (```ts, ```sql, ```python...)
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Loại nội dung
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('BLOG')}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition ${
                    type === 'BLOG'
                      ? 'bg-ocean-600 text-white border-ocean-600'
                      : 'bg-white text-slate-600 border-ocean-200 hover:bg-ocean-50'
                  }`}
                >
                  Bài viết Blog
                </button>
                <button
                  type="button"
                  onClick={() => setType('QUESTION')}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition ${
                    type === 'QUESTION'
                      ? 'bg-ocean-600 text-white border-ocean-600'
                      : 'bg-white text-slate-600 border-ocean-200 hover:bg-ocean-50'
                  }`}
                >
                  Hỏi đáp Q&A
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Chuyên mục
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-ocean-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
              >
                <option value="">-- Chọn chuyên mục --</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tiêu đề (tối thiểu 5 ký tự)
            </label>
            <input
              type="text"
              required
              minLength={5}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'QUESTION'
                  ? 'Ví dụ: Làm sao tối ưu truy vấn SQL trong PostgreSQL?'
                  : 'Ví dụ: Hướng dẫn xây dựng REST API với Node.js & TypeScript'
              }
              className="w-full px-4 py-2.5 rounded-xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Thẻ công nghệ (cách nhau bởi dấu phẩy, tối đa 5 thẻ)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="ReactJS, TypeScript, PostgreSQL"
              className="w-full px-4 py-2.5 rounded-xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-slate-700">
                Nội dung (Markdown, tối thiểu 10 ký tự)
              </label>
              <div className="flex gap-1 bg-ocean-50 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPreview(false)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    !preview
                      ? 'bg-white text-ocean-700 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Soạn thảo
                </button>
                <button
                  type="button"
                  onClick={() => setPreview(true)}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-semibold transition ${
                    preview
                      ? 'bg-white text-ocean-700 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Xem trước
                </button>
              </div>
            </div>

            {preview ? (
              <div className="min-h-[260px] p-4 rounded-2xl border border-ocean-200 bg-ocean-50/20 markdown-body">
                {content ? (
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {content}
                  </ReactMarkdown>
                ) : (
                  <p className="text-slate-400 italic">Chưa có nội dung...</p>
                )}
              </div>
            ) : (
              <textarea
                rows={11}
                required
                minLength={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Viết nội dung bằng Markdown..."
                className="w-full p-4 rounded-2xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm font-mono"
              />
            )}
          </div>

          {/* Tải lên nhiều ảnh như Facebook */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700">
                Hình ảnh đính kèm (tối đa 10 ảnh)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-ocean-50 hover:bg-ocean-100 text-ocean-700 text-xs font-semibold cursor-pointer border border-ocean-200 transition">
                <ImagePlus className="w-4 h-4" />
                Thêm ảnh
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleSelectImages}
                  className="hidden"
                />
              </label>
            </div>

            {(existingImages.length > 0 || previewUrls.length > 0) && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {existingImages.map((url, idx) => (
                  <div
                    key={`old-${idx}`}
                    className="relative group rounded-xl overflow-hidden border border-ocean-100 h-28 bg-slate-50"
                  >
                    <img
                      src={url.startsWith('http') ? url : `${BACKEND_ORIGIN}${url}`}
                      alt={`Ảnh cũ ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveExistingImage(idx)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900/70 text-white hover:bg-red-600 transition"
                      title="Xóa ảnh"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {previewUrls.map((url, idx) => (
                  <div
                    key={`new-${idx}`}
                    className="relative group rounded-xl overflow-hidden border border-ocean-100 h-28 bg-slate-50"
                  >
                    <img
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-slate-900/70 text-white hover:bg-red-600 transition"
                      title="Xóa ảnh"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!isEditing && user?.role !== 'ADMIN' && (
              <p className="text-xs text-ocean-700 bg-ocean-50 border border-ocean-100 rounded-xl px-3 py-2">
                Lưu ý: Bài viết của bạn sẽ được gửi tới <strong>Admin</strong> để kiểm duyệt trước khi hiển thị công khai.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition"
            >
              <Send className="w-4 h-4" />
              {submitting
                ? 'Đang lưu...'
                : isEditing
                ? 'Lưu thay đổi'
                : 'Xuất bản'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
