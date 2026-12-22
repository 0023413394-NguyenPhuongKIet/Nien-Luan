import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Flame,
  Clock,
  Layers,
  Tag as TagIcon,
  PenSquare,
  FileText,
  Sparkles,
} from 'lucide-react';
import { api } from '../api/client';
import { Category, PostItem, Tag } from '../types';
import { PostCard } from '../components/PostCard';

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);

  const type = searchParams.get('type') || '';
  const categoryId = searchParams.get('categoryId') || '';
  const tag = searchParams.get('tag') || '';
  const search = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'latest';
  const unanswered = searchParams.get('unanswered') === 'true';
  const page = Number(searchParams.get('page')) || 1;

  useEffect(() => {
    Promise.all([api.get('/categories'), api.get('/tags')])
      .then(([catRes, tagRes]) => {
        setCategories(catRes.data.data || []);
        setTags(tagRes.data.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    api
      .get('/posts', {
        params: {
          type: type || undefined,
          categoryId: categoryId || undefined,
          tag: tag || undefined,
          search: search || undefined,
          sort,
          unanswered: unanswered ? 'true' : undefined,
          page,
          limit: 10,
        },
      })
      .then((res) => {
        setPosts(res.data.data.items || []);
        setTotalPages(res.data.data.pagination?.totalPages || 1);
      })
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [type, categoryId, tag, search, sort, unanswered, page]);

  const updateParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (!v) next.delete(k);
      else next.set(k, v);
    });
    if (!('page' in updates)) next.delete('page');
    setSearchParams(next);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Hero Banner - Xanh biển & Trắng */}
      <section className="rounded-3xl bg-gradient-to-r from-ocean-700 via-ocean-600 to-ocean-500 text-white p-6 md:p-8 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold backdrop-blur">
            <Sparkles className="w-3.5 h-3.5" />
            Cộng đồng học tập & chia sẻ kiến thức CNTT
          </div>
          <h1 className="text-2xl md:text-3xl font-bold leading-snug">
            Kết nối Sinh viên & Giảng viên — Cùng học, hỏi đáp & chia sẻ tài liệu
          </h1>
          <p className="text-ocean-100 text-sm md:text-base">
            Đăng bài blog kỹ thuật, đặt câu hỏi Q&A có đánh dấu Best Answer và tải tài liệu môn học miễn phí.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/write"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-ocean-700 hover:bg-ocean-50 font-semibold text-sm shadow transition"
          >
            <PenSquare className="w-4 h-4" />
            Viết bài / Đặt câu hỏi
          </Link>
          <Link
            to="/documents"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ocean-800/60 hover:bg-ocean-800 text-white border border-white/25 font-semibold text-sm transition"
          >
            <FileText className="w-4 h-4" />
            Kho tài liệu
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Trái: Chuyên mục & Tags */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="bg-white rounded-2xl border border-ocean-100 p-4 shadow-sm">
            <h2 className="flex items-center gap-2 font-bold text-ocean-900 text-sm mb-3">
              <Layers className="w-4 h-4 text-ocean-600" />
              Chuyên mục CNTT
            </h2>
            <ul className="space-y-1 text-sm">
              <li>
                <button
                  onClick={() => updateParam({ categoryId: null })}
                  className={`w-full text-left px-3 py-2 rounded-xl transition ${
                    !categoryId
                      ? 'bg-ocean-600 text-white font-semibold'
                      : 'text-slate-600 hover:bg-ocean-50'
                  }`}
                >
                  Tất cả chuyên mục
                </button>
              </li>
              {categories.map((c) => (
                <li key={c.id}>
                  <button
                    onClick={() => updateParam({ categoryId: String(c.id) })}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition ${
                      categoryId === String(c.id)
                        ? 'bg-ocean-600 text-white font-semibold'
                        : 'text-slate-600 hover:bg-ocean-50'
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    <span className="text-xs opacity-75">
                      {c._count?.posts ?? 0}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-ocean-100 p-4 shadow-sm">
            <h2 className="flex items-center gap-2 font-bold text-ocean-900 text-sm mb-3">
              <TagIcon className="w-4 h-4 text-ocean-600" />
              Thẻ phổ biến
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((t) => (
                <button
                  key={t.id}
                  onClick={() =>
                    updateParam({ tag: tag === t.slug ? null : t.slug })
                  }
                  className={`text-xs px-2.5 py-1 rounded-lg border transition ${
                    tag === t.slug
                      ? 'bg-ocean-600 text-white border-ocean-600 font-semibold'
                      : 'bg-ocean-50/70 text-ocean-700 border-ocean-100 hover:bg-ocean-100'
                  }`}
                >
                  #{t.name}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Nội dung chính: Tabs lọc + Danh sách bài viết */}
        <main className="lg:col-span-9 space-y-4">
          <div className="bg-white rounded-2xl border border-ocean-100 p-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => updateParam({ type: null, unanswered: null })}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition ${
                  !type && !unanswered
                    ? 'bg-ocean-600 text-white'
                    : 'text-slate-600 hover:bg-ocean-50'
                }`}
              >
                Tất cả
              </button>
              <button
                onClick={() => updateParam({ type: 'BLOG', unanswered: null })}
                className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition ${
                  type === 'BLOG'
                    ? 'bg-ocean-600 text-white'
                    : 'text-slate-600 hover:bg-ocean-50'
                }`}
              >
                Bài viết Blog
              </button>
              <button
                onClick={() =>
                  updateParam({ type: 'QUESTION', unanswered: null })
                }
                className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition ${
                  type === 'QUESTION' && !unanswered
                    ? 'bg-ocean-600 text-white'
                    : 'text-slate-600 hover:bg-ocean-50'
                }`}
              >
                Hỏi đáp Q&A
              </button>
              <button
                onClick={() =>
                  updateParam({ type: 'QUESTION', unanswered: 'true' })
                }
                className={`px-3.5 py-1.5 rounded-xl text-sm font-medium transition ${
                  unanswered
                    ? 'bg-ocean-600 text-white'
                    : 'text-slate-600 hover:bg-ocean-50'
                }`}
              >
                Chưa có Best Answer
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => updateParam({ sort: 'latest' })}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  sort === 'latest'
                    ? 'bg-ocean-100 text-ocean-800'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                Mới nhất
              </button>
              <button
                onClick={() => updateParam({ sort: 'popular' })}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                  sort === 'popular'
                    ? 'bg-ocean-100 text-ocean-800'
                    : 'text-slate-500 hover:bg-slate-100'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                Phổ biến
              </button>
            </div>
          </div>

          {(search || tag) && (
            <div className="flex items-center justify-between bg-ocean-50 border border-ocean-200 px-4 py-2.5 rounded-xl text-sm text-ocean-800">
              <span>
                Đang lọc theo:{' '}
                {search && <strong>từ khóa "{search}"</strong>}{' '}
                {tag && <strong>#{tag}</strong>}
              </span>
              <button
                onClick={() => updateParam({ search: null, tag: null })}
                className="text-xs font-semibold text-ocean-700 hover:underline"
              >
                Xóa bộ lọc
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-ocean-100 p-6 animate-pulse space-y-3"
                >
                  <div className="h-4 bg-ocean-100 rounded w-1/4" />
                  <div className="h-6 bg-slate-100 rounded w-3/4" />
                  <div className="h-4 bg-slate-100 rounded w-full" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-ocean-100 p-12 text-center">
              <p className="text-slate-500 mb-3">
                Chưa tìm thấy bài viết hoặc câu hỏi nào phù hợp.
              </p>
              <Link
                to="/write"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-ocean-600 text-white text-sm font-medium hover:bg-ocean-700 transition"
              >
                <PenSquare className="w-4 h-4" />
                Tạo bài viết đầu tiên
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          )}

          {/* Phân trang */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 pt-2">
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (p) => (
                  <button
                    key={p}
                    onClick={() => updateParam({ page: String(p) })}
                    className={`w-9 h-9 rounded-xl text-sm font-semibold transition ${
                      p === page
                        ? 'bg-ocean-600 text-white shadow-sm'
                        : 'bg-white border border-ocean-200 text-ocean-700 hover:bg-ocean-50'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
