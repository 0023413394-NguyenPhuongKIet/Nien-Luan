import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, Bookmark, FileText, Save, Info } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from '../components/RoleBadge';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'myPosts' | 'bookmarks'>('myPosts');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    refreshUser();
    Promise.all([api.get('/bookmarks'), api.get('/auth/my-posts')])
      .then(([bRes, pRes]) => {
        setBookmarks(bRes.data.data || []);
        setMyPosts(pRes.data.data || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setBio(user.bio || '');
    }
  }, [user?.id]);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const cleanName = fullName.trim();
    if (!/^[\p{L}\s]+$/u.test(cleanName)) {
      setMsg('Họ tên chỉ được chứa chữ cái và khoảng trắng, không chứa số.');
      return;
    }
    setSaving(true);
    try {
      await api.patch('/auth/profile', { fullName: cleanName, bio: bio.trim() });
      await refreshUser();
      setMsg('Đã cập nhật hồ sơ thành công!');
    } catch (err: any) {
      setMsg(err?.response?.data?.message || 'Cập nhật thất bại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Thẻ thông tin cá nhân */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-ocean-100 shadow-sm overflow-hidden h-fit">
        <div className="bg-gradient-to-r from-ocean-600 to-ocean-500 p-6 text-white flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white text-ocean-700 font-bold text-2xl flex items-center justify-center shadow">
            {user.fullName.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold">{user.fullName}</h1>
            <p className="text-ocean-100 text-xs mb-1.5">{user.email}</p>
            <RoleBadge role={user.role} />
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-ocean-50 border border-ocean-100">
              <div className="flex items-center justify-center gap-1 text-ocean-700 font-bold text-xl">
                <Award className="w-5 h-5" />
                {user.reputation}
              </div>
              <span className="text-xs text-slate-500">Điểm uy tín</span>
            </div>
            <div className="p-3 rounded-2xl bg-ocean-50 border border-ocean-100">
              <div className="font-bold text-xl text-ocean-700">
                {user._count?.posts ?? myPosts.length}
              </div>
              <span className="text-xs text-slate-500">Bài viết / Q&A</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-ocean-50/60 border border-ocean-100 text-xs text-slate-600 space-y-1">
            <p className="font-semibold text-ocean-900 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-ocean-600" />
              Cách tính Điểm uy tín
            </p>
            <p>• Bài viết / Q&A được duyệt: <strong className="text-emerald-700">+5 điểm</strong></p>
            <p>• Nhận Upvote (bài viết / bình luận): <strong className="text-emerald-700">+2 điểm</strong></p>
            <p>• Câu trả lời được chọn Best Answer: <strong className="text-emerald-700">+15 điểm</strong></p>
            <p>• Nhận Downvote: <strong className="text-red-600">-1 điểm</strong></p>
          </div>

          <form onSubmit={handleSave} className="space-y-3 pt-2 border-t border-slate-100">
            <h2 className="font-bold text-sm text-ocean-900">
              Cập nhật thông tin
            </h2>
            {msg && (
              <div className="p-2.5 rounded-xl bg-ocean-50 text-ocean-800 text-xs font-medium">
                {msg}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Họ và tên
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-ocean-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Giới thiệu bản thân
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Sinh viên CNTT, quan tâm Web & AI..."
                className="w-full px-3.5 py-2 rounded-xl border border-ocean-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-semibold transition"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </form>
        </div>
      </div>

      {/* Bài viết của tôi & Bài viết đã lưu */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-ocean-100 shadow-sm p-6 space-y-4 h-fit">
        <div className="flex gap-2 border-b border-ocean-100 pb-3">
          <button
            onClick={() => setActiveTab('myPosts')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === 'myPosts'
                ? 'bg-ocean-600 text-white'
                : 'text-slate-600 hover:bg-ocean-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            Bài viết của tôi ({myPosts.length})
          </button>
          <button
            onClick={() => setActiveTab('bookmarks')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === 'bookmarks'
                ? 'bg-ocean-600 text-white'
                : 'text-slate-600 hover:bg-ocean-50'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            Bài viết đã lưu ({bookmarks.length})
          </button>
        </div>

        {activeTab === 'myPosts' ? (
          myPosts.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Bạn chưa đăng bài viết hoặc câu hỏi nào.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {myPosts.map((p) => (
                <Link
                  key={p.id}
                  to={`/posts/${p.slug}`}
                  className="block py-3.5 hover:bg-ocean-50/40 px-2 rounded-xl transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-800 hover:text-ocean-700 line-clamp-1">
                      {p.title}
                    </p>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        p.status === 'PUBLISHED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : p.status === 'REJECTED'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {p.status === 'PUBLISHED'
                        ? 'Đã duyệt'
                        : p.status === 'REJECTED'
                        ? 'Từ chối'
                        : 'Chờ duyệt'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                    <span>{p.type}</span>
                    {p.category && <span>• {p.category.name}</span>}
                    <span>• {p.viewCount} lượt xem</span>
                  </div>
                </Link>
              ))}
            </div>
          )
        ) : bookmarks.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            Bạn chưa lưu bài viết nào.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {bookmarks.map((b) => (
              <Link
                key={b.id}
                to={`/posts/${b.slug}`}
                className="block py-3.5 hover:bg-ocean-50/40 px-2 rounded-xl transition"
              >
                <p className="font-semibold text-slate-800 hover:text-ocean-700">
                  {b.title}
                </p>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                  <span>Tác giả: {b.author?.fullName}</span>
                  {b.category && <span>• {b.category.name}</span>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
