import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowBigUp,
  ArrowBigDown,
  Bookmark,
  CheckCircle2,
  Eye,
  Flag,
  MessageSquare,
  Send,
  Trash2,
  CornerDownRight,
  Sparkles,
  Pencil,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CommentItem, PostItem } from '../types';
import { RoleBadge } from '../components/RoleBadge';
import { ImageGallery } from '../components/ImageGallery';

export function PostDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [post, setPost] = useState<PostItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [aiSummary, setAiSummary] = useState<{
    text: string;
    cached: boolean;
  } | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  const handleSummarize = async () => {
    if (!post || loadingSummary) return;
    setLoadingSummary(true);
    try {
      const res = await api.post('/ai/post-summary', { postId: post.id });
      setAiSummary(res.data.data);
    } catch {
      showToast('Vui lòng đăng nhập để sử dụng Tóm tắt AI.', 'error');
    } finally {
      setLoadingSummary(false);
    }
  };

  const fetchPost = () => {
    if (!slug) return;
    api
      .get(`/posts/${slug}`)
      .then((res) => setPost(res.data.data))
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setLoading(true);
    fetchPost();
  }, [slug]);

  const handleVote = async (value: 1 | -1) => {
    if (!user) return navigate('/login');
    if (!post) return;
    try {
      const res = await api.post('/votes', {
        targetId: post.id,
        targetType: 'POST',
        value,
      });
      setPost({
        ...post,
        voteScore: res.data.data.voteScore,
        userVote: res.data.data.userVote,
      });
    } catch {
      // ignore
    }
  };

  const handleBookmark = async () => {
    if (!user) return navigate('/login');
    if (!post) return;
    try {
      const res = await api.post(`/bookmarks/${post.id}`);
      setPost({ ...post, isBookmarked: res.data.data.isBookmarked });
    } catch {
      // ignore
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    if (!post || !commentText.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.post('/comments', {
        postId: post.id,
        content: commentText.trim(),
        parentId: replyTo?.id,
      });
      setPost({
        ...post,
        comments: [...(post.comments || []), res.data.data],
      });
      setCommentText('');
      setReplyTo(null);
      showToast('Đã đăng bình luận thành công');
    } catch (err: any) {
      showToast(
        err?.response?.data?.message || 'Không thể gửi bình luận',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptAnswer = async (commentId: string) => {
    if (!post) return;
    try {
      await api.patch(`/posts/${post.id}/accept-answer`, { commentId });
      setPost({ ...post, acceptedCommentId: commentId });
      showToast('Đã chọn câu trả lời hay nhất (Best Answer)');
    } catch (err: any) {
      showToast(
        err?.response?.data?.message || 'Không thể chọn Best Answer',
        'error'
      );
    }
  };

  const handleDeletePost = async () => {
    if (!post || !window.confirm('Bạn chắc chắn muốn xóa bài viết này?'))
      return;
    try {
      await api.delete(`/posts/${post.id}`);
      showToast('Đã xóa bài viết thành công');
      navigate('/');
    } catch (err: any) {
      showToast(
        err?.response?.data?.message || 'Không thể xóa bài viết',
        'error'
      );
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post || !reportReason.trim()) return;
    try {
      await api.post('/reports', {
        targetId: post.id,
        targetType: 'POST',
        reason: reportReason.trim(),
      });
      setShowReport(false);
      setReportReason('');
      showToast('Đã gửi báo cáo vi phạm đến quản trị viên.');
    } catch (err: any) {
      showToast(
        err?.response?.data?.message || 'Gửi báo cáo thất bại',
        'error'
      );
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-ocean-100 p-8 animate-pulse space-y-4">
          <div className="h-8 bg-ocean-100 rounded w-3/4" />
          <div className="h-4 bg-slate-100 rounded w-1/3" />
          <div className="h-48 bg-slate-50 rounded" />
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800 mb-2">
          Không tìm thấy bài viết
        </h2>
        <Link to="/" className="text-ocean-600 hover:underline text-sm">
          ← Quay lại trang chủ
        </Link>
      </div>
    );
  }

  const canAcceptAnswer =
    post.type === 'QUESTION' &&
    user &&
    (user.id === post.author.id ||
      user.role === 'LECTURER' ||
      user.role === 'ADMIN');

  const canEdit =
    user &&
    (user.id === post.author.id ||
      user.role === 'ADMIN' ||
      user.role === 'LECTURER');

  const canDelete =
    user && (user.id === post.author.id || user.role === 'ADMIN');

  const rootComments = (post.comments || []).filter((c) => !c.parentId);
  const repliesByParent = (post.comments || []).reduce<
    Record<string, CommentItem[]>
  >((acc, c) => {
    if (c.parentId) {
      acc[c.parentId] = acc[c.parentId] || [];
      acc[c.parentId].push(c);
    }
    return acc;
  }, {});

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <div className="flex gap-4 items-start">
        {/* Cột Vote & Bookmark */}
        <div className="hidden sm:flex flex-col items-center gap-2 bg-white border border-ocean-100 rounded-2xl p-3 shadow-sm sticky top-24">
          <button
            onClick={() => handleVote(1)}
            className={`p-1.5 rounded-xl transition ${
              post.userVote === 1
                ? 'bg-ocean-600 text-white'
                : 'text-slate-500 hover:bg-ocean-50 hover:text-ocean-600'
            }`}
            title="Upvote"
          >
            <ArrowBigUp className="w-6 h-6" />
          </button>
          <span className="font-bold text-lg text-ocean-900">
            {post.voteScore}
          </span>
          <button
            onClick={() => handleVote(-1)}
            className={`p-1.5 rounded-xl transition ${
              post.userVote === -1
                ? 'bg-red-500 text-white'
                : 'text-slate-500 hover:bg-red-50 hover:text-red-500'
            }`}
            title="Downvote"
          >
            <ArrowBigDown className="w-6 h-6" />
          </button>

          <hr className="w-full border-ocean-100 my-1" />

          <button
            onClick={handleBookmark}
            className={`p-2 rounded-xl transition ${
              post.isBookmarked
                ? 'bg-ocean-100 text-ocean-700'
                : 'text-slate-400 hover:bg-ocean-50 hover:text-ocean-600'
            }`}
            title="Lưu bài viết"
          >
            <Bookmark className="w-5 h-5" />
          </button>

          {user && (
            <button
              onClick={() => setShowReport(true)}
              className="p-2 rounded-xl text-slate-400 hover:bg-amber-50 hover:text-amber-600 transition"
              title="Báo cáo vi phạm"
            >
              <Flag className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Nội dung chính */}
        <div className="flex-1 min-w-0 space-y-6">
          <article className="bg-white rounded-3xl border border-ocean-100 shadow-sm p-6 md:p-8">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    post.type === 'QUESTION'
                      ? 'bg-sky-100 text-ocean-800'
                      : 'bg-ocean-600 text-white'
                  }`}
                >
                  {post.type === 'QUESTION' ? 'Hỏi đáp Q&A' : 'Bài viết Blog'}
                </span>
                {post.category && (
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-ocean-50 text-ocean-700">
                    {post.category.name}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {canEdit && (
                  <Link
                    to={`/posts/${post.slug}/edit`}
                    className="inline-flex items-center gap-1 text-xs text-ocean-700 bg-ocean-50 hover:bg-ocean-100 px-2.5 py-1.5 rounded-lg font-medium transition"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Chỉnh sửa
                  </Link>
                )}
                {canDelete && (
                  <button
                    onClick={handleDeletePost}
                    className="inline-flex items-center gap-1 text-xs text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Xóa bài
                  </button>
                )}
              </div>
            </div>

            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mb-4 leading-snug">
              {post.title}
            </h1>

            <div className="flex items-center justify-between flex-wrap gap-3 pb-5 mb-6 border-b border-ocean-100 text-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-ocean-100 text-ocean-700 font-bold flex items-center justify-center">
                  {post.author.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800">
                      {post.author.fullName}
                    </span>
                    <RoleBadge role={post.author.role} />
                  </div>
                  <span className="text-xs text-slate-400">
                    Đăng ngày{' '}
                    {new Date(post.createdAt).toLocaleString('vi-VN')}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500">
                {user && (
                  <button
                    onClick={handleSummarize}
                    disabled={loadingSummary}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-ocean-50 hover:bg-ocean-100 text-ocean-700 font-semibold border border-ocean-200 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {loadingSummary ? 'Đang tóm tắt...' : 'Tóm tắt AI'}
                  </button>
                )}
                <span className="inline-flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  {post.viewCount} lượt xem
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="w-4 h-4" />
                  {post.comments?.length || 0} bình luận
                </span>
              </div>
            </div>

            {aiSummary && (
              <div className="mb-6 p-4 rounded-2xl bg-ocean-50/80 border border-ocean-200 text-sm text-ocean-900 space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-ocean-700">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Tóm tắt nội dung bài viết
                  </span>
                  {aiSummary.cached && (
                    <span className="px-2 py-0.5 rounded-full bg-white text-ocean-700 border border-ocean-200">
                      Từ Cache • 0 token
                    </span>
                  )}
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">
                  {aiSummary.text}
                </p>
              </div>
            )}

            <div className="markdown-body">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {post.content}
              </ReactMarkdown>
            </div>

            {post.images && post.images.length > 0 && (
              <ImageGallery images={post.images} />
            )}

            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-6 pt-5 border-t border-slate-100">
                {post.tags.map((t) => (
                  <Link
                    key={t.id}
                    to={`/?tag=${t.slug}`}
                    className="text-xs px-3 py-1 rounded-lg bg-ocean-50 text-ocean-700 border border-ocean-100 hover:bg-ocean-100"
                  >
                    #{t.name}
                  </Link>
                ))}
              </div>
            )}
          </article>

          {/* Khu vực Bình luận / Trả lời Q&A */}
          <section className="bg-white rounded-3xl border border-ocean-100 shadow-sm p-6 md:p-8 space-y-6">
            <h2 className="text-lg font-bold text-ocean-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-ocean-600" />
              {post.type === 'QUESTION'
                ? `Câu trả lời (${post.comments?.length || 0})`
                : `Bình luận (${post.comments?.length || 0})`}
            </h2>

            {user ? (
              <form onSubmit={handleCommentSubmit} className="space-y-3">
                {replyTo && (
                  <div className="flex items-center justify-between bg-ocean-50 px-3 py-2 rounded-xl text-xs text-ocean-800">
                    <span>
                      Đang trả lời <strong>{replyTo.user.fullName}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      className="text-ocean-600 hover:underline"
                    >
                      Hủy
                    </button>
                  </div>
                )}
                <textarea
                  rows={3}
                  required
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    post.type === 'QUESTION'
                      ? 'Nhập câu trả lời hoặc giải pháp của bạn...'
                      : 'Viết bình luận chia sẻ ý kiến...'
                  }
                  className="w-full p-3.5 rounded-2xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:opacity-60 text-white text-sm font-semibold transition"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Đang gửi...' : 'Gửi'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-4 rounded-2xl bg-ocean-50/70 border border-ocean-100 text-sm text-ocean-800 text-center">
                Vui lòng{' '}
                <Link to="/login" className="font-bold underline">
                  đăng nhập
                </Link>{' '}
                để tham gia bình luận hoặc trả lời câu hỏi.
              </div>
            )}

            <div className="space-y-4">
              {rootComments.map((c) => {
                const isAccepted = post.acceptedCommentId === c.id;
                const replies = repliesByParent[c.id] || [];
                return (
                  <div
                    key={c.id}
                    className={`rounded-2xl p-4 border ${
                      isAccepted
                        ? 'bg-emerald-50/50 border-emerald-300'
                        : 'bg-slate-50/60 border-ocean-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-800">
                          {c.user.fullName}
                        </span>
                        <RoleBadge role={c.user.role} />
                        {isAccepted && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Best Answer
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">
                        {new Date(c.createdAt).toLocaleString('vi-VN')}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 whitespace-pre-wrap">
                      {c.content}
                    </p>

                    <div className="flex items-center gap-3 mt-3 text-xs">
                      {user && (
                        <button
                          onClick={() => setReplyTo(c)}
                          className="text-ocean-600 hover:underline font-medium"
                        >
                          Trả lời
                        </button>
                      )}
                      {canAcceptAnswer && !isAccepted && (
                        <button
                          onClick={() => handleAcceptAnswer(c.id)}
                          className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Chọn làm Best Answer
                        </button>
                      )}
                    </div>

                    {replies.length > 0 && (
                      <div className="mt-3 pl-4 border-l-2 border-ocean-200 space-y-2.5">
                        {replies.map((r) => (
                          <div
                            key={r.id}
                            className="bg-white rounded-xl p-3 border border-ocean-100"
                          >
                            <div className="flex items-center gap-2 mb-1">
                              <CornerDownRight className="w-3.5 h-3.5 text-ocean-400" />
                              <span className="font-semibold text-xs text-slate-800">
                                {r.user.fullName}
                              </span>
                              <RoleBadge role={r.user.role} />
                            </div>
                            <p className="text-sm text-slate-700">{r.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Modal Báo cáo vi phạm */}
      {showReport && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleReportSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-ocean-100"
          >
            <h3 className="font-bold text-lg text-ocean-900">
              Báo cáo nội dung vi phạm
            </h3>
            <textarea
              rows={3}
              required
              minLength={5}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Mô tả lý do báo cáo (spam, ngôn từ không phù hợp...)"
              className="w-full p-3 rounded-xl border border-ocean-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReport(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-ocean-600 text-white hover:bg-ocean-700"
              >
                Gửi báo cáo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
