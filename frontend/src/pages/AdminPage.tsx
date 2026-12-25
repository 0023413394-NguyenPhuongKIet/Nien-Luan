import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  FileText,
  BookOpen,
  Flag,
  CheckCircle,
  XCircle,
  Pin,
  Trash2,
  Lock,
  Unlock,
  Search,
  ExternalLink,
  LayoutDashboard,
  ArrowLeft,
  LogOut,
  RefreshCw,
  BarChart3,
  FileSpreadsheet,
  Download,
  Upload,
  Award,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { RoleBadge } from '../components/RoleBadge';
import {
  DocumentPreviewModal,
  PreviewableDocument,
} from '../components/DocumentPreviewModal';
import { ContentStatus, UserRole } from '../types';

type TabKey =
  | 'overview'
  | 'analytics'
  | 'excel'
  | 'posts'
  | 'users'
  | 'documents'
  | 'reports';

export function AdminPage() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<TabKey>('overview');
  const [stats, setStats] = useState<any>(null);

  const [posts, setPosts] = useState<any[]>([]);
  const [postSearch, setPostSearch] = useState('');
  const [postStatus, setPostStatus] = useState('');

  const [usersList, setUsersList] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('');

  const [docs, setDocs] = useState<any[]>([]);
  const [previewDoc, setPreviewDoc] = useState<PreviewableDocument | null>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Excel state
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'ADMIN' && user.role !== 'LECTURER') {
      navigate('/');
      return;
    }
    loadAll();
  }, [user, navigate]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const reqs: Promise<any>[] = [
        api.get('/admin/stats'),
        api.get('/admin/posts'),
        api.get('/admin/documents'),
        api.get('/admin/reports'),
        api.get('/admin/analytics'),
      ];
      if (user?.role === 'ADMIN') {
        reqs.push(api.get('/admin/users'));
      }
      const results = await Promise.all(reqs);
      setStats(results[0].data.data);
      setPosts(results[1].data.data || []);
      setDocs(results[2].data.data || []);
      setReports(results[3].data.data || []);
      setAnalytics(results[4].data.data);
      if (results[5]) setUsersList(results[5].data.data || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const fetchPosts = async () => {
    const res = await api.get('/admin/posts', {
      params: {
        search: postSearch.trim() || undefined,
        status: postStatus || undefined,
      },
    });
    setPosts(res.data.data || []);
  };

  const fetchUsers = async () => {
    if (user?.role !== 'ADMIN') return;
    const res = await api.get('/admin/users', {
      params: {
        search: userSearch.trim() || undefined,
        role: userRoleFilter || undefined,
      },
    });
    setUsersList(res.data.data || []);
  };

  const handleModeratePost = async (
    id: string,
    payload: { status?: ContentStatus; isPinned?: boolean }
  ) => {
    try {
      await api.patch(`/posts/${id}/moderate`, payload);
      setPosts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...payload } : p))
      );
      if (payload.status === 'PUBLISHED') {
        showToast('Đã phê duyệt bài viết thành công');
      } else if (payload.status === 'REJECTED') {
        showToast('Đã từ chối bài viết', 'info');
      } else if (typeof payload.isPinned === 'boolean') {
        showToast(payload.isPinned ? 'Đã ghim bài viết' : 'Đã bỏ ghim bài viết');
      } else {
        showToast('Cập nhật bài viết thành công');
      }
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Thao tác thất bại', 'error');
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!window.confirm('Xóa vĩnh viễn bài viết này?')) return;
    try {
      await api.delete(`/posts/${id}`);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      showToast('Đã xóa bài viết thành công');
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Xóa thất bại', 'error');
    }
  };

  const handleUpdateUser = async (
    id: string,
    payload: { role?: UserRole; isActive?: boolean }
  ) => {
    try {
      const res = await api.patch(`/admin/users/${id}`, payload);
      setUsersList((prev) =>
        prev.map((u) => (u.id === id ? { ...u, ...res.data.data } : u))
      );
      showToast('Đã cập nhật thông tin tài khoản');
    } catch (err: any) {
      showToast(
        err?.response?.data?.message || 'Không thể cập nhật tài khoản',
        'error'
      );
    }
  };

  const handleModerateDoc = async (id: string, status: ContentStatus) => {
    try {
      await api.patch(`/documents/${id}/moderate`, { status });
      setDocs((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
      showToast(
        status === 'PUBLISHED' ? 'Đã duyệt tài liệu thành công' : 'Đã từ chối tài liệu',
        status === 'PUBLISHED' ? 'success' : 'info'
      );
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Thao tác thất bại', 'error');
    }
  };

  const handleResolveReport = async (
    id: string,
    status: 'RESOLVED' | 'DISMISSED'
  ) => {
    try {
      await api.patch(`/admin/reports/${id}`, { status });
      setReports((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r))
      );
      showToast(
        status === 'RESOLVED'
          ? 'Đã đánh dấu xử lý báo cáo vi phạm'
          : 'Đã bỏ qua báo cáo vi phạm',
        status === 'RESOLVED' ? 'success' : 'info'
      );
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Thao tác thất bại', 'error');
    }
  };

  const downloadExcel = async (url: string, filename: string) => {
    try {
      const res = await api.get(url, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
      showToast('Đã tải xuống file Excel thành công');
    } catch (err: any) {
      showToast(
        err?.response?.data?.message || 'Không thể tải file Excel',
        'error'
      );
    }
  };

  const handleImportExcel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!excelFile) return;
    setImporting(true);
    setImportResult(null);
    try {
      const formData = new FormData();
      formData.append('file', excelFile);
      const res = await api.post('/admin/excel/import-users', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportResult(res.data.data);
      setExcelFile(null);
      loadAll();
      showToast('Import tài khoản từ Excel thành công');
    } catch (err: any) {
      showToast(
        err?.response?.data?.message || 'Import Excel thất bại',
        'error'
      );
    } finally {
      setImporting(false);
    }
  };

  if (!user || (user.role !== 'ADMIN' && user.role !== 'LECTURER')) {
    return null;
  }

  const pendingPostsCount = posts.filter((p) => p.status === 'PENDING').length;

  const navItemClass = (key: TabKey) =>
    `w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
      tab === key
        ? 'bg-white text-ocean-800 shadow-sm font-semibold'
        : 'text-ocean-100 hover:bg-ocean-700/60 hover:text-white'
    }`;

  const tabTitles: Record<TabKey, string> = {
    overview: 'Tổng quan hệ thống',
    analytics: 'Thống kê & Biểu đồ (Dữ liệu thật)',
    excel: 'Import / Export Excel (.xlsx)',
    posts: 'Quản lý & Duyệt bài viết',
    users: 'Quản lý Tài khoản & Phân quyền',
    documents: 'Kiểm duyệt Tài liệu',
    reports: 'Xử lý Báo cáo vi phạm',
  };

  return (
    <div className="min-h-screen flex bg-ocean-50/40">
      {/* Sidebar trái cố định (Xanh biển đậm) */}
      <aside className="w-64 bg-gradient-to-b from-ocean-800 to-ocean-900 text-white flex flex-col justify-between shrink-0 sticky top-0 h-screen">
        <div className="p-5 space-y-6">
          <div className="flex items-center gap-2.5 pb-4 border-b border-ocean-700/70">
            <div className="w-9 h-9 rounded-xl bg-white text-ocean-700 flex items-center justify-center shadow">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-base block">IT-Hub Admin</span>
              <span className="text-[11px] text-ocean-200">
                Dashboard Quản trị
              </span>
            </div>
          </div>

          <nav className="space-y-1.5">
            <button
              onClick={() => setTab('overview')}
              className={navItemClass('overview')}
            >
              <span className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                Tổng quan
              </span>
            </button>

            <button
              onClick={() => setTab('analytics')}
              className={navItemClass('analytics')}
            >
              <span className="flex items-center gap-2.5">
                <BarChart3 className="w-4 h-4" />
                Thống kê & Biểu đồ
              </span>
            </button>

            <button
              onClick={() => setTab('excel')}
              className={navItemClass('excel')}
            >
              <span className="flex items-center gap-2.5">
                <FileSpreadsheet className="w-4 h-4" />
                Import / Export Excel
              </span>
            </button>

            <button
              onClick={() => setTab('posts')}
              className={navItemClass('posts')}
            >
              <span className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4" />
                Bài viết & Q&A
              </span>
              {pendingPostsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-900">
                  {pendingPostsCount}
                </span>
              )}
            </button>

            {user.role === 'ADMIN' && (
              <button
                onClick={() => setTab('users')}
                className={navItemClass('users')}
              >
                <span className="flex items-center gap-2.5">
                  <Users className="w-4 h-4" />
                  Tài khoản
                </span>
                <span className="text-xs opacity-75">{usersList.length}</span>
              </button>
            )}

            <button
              onClick={() => setTab('documents')}
              className={navItemClass('documents')}
            >
              <span className="flex items-center gap-2.5">
                <FileText className="w-4 h-4" />
                Tài liệu
              </span>
              {stats?.pendingDocuments > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-400 text-slate-900">
                  {stats.pendingDocuments}
                </span>
              )}
            </button>

            <button
              onClick={() => setTab('reports')}
              className={navItemClass('reports')}
            >
              <span className="flex items-center gap-2.5">
                <Flag className="w-4 h-4" />
                Báo cáo vi phạm
              </span>
              {stats?.pendingReports > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-400 text-white">
                  {stats.pendingReports}
                </span>
              )}
            </button>
          </nav>
        </div>

        <div className="p-4 border-t border-ocean-700/70 space-y-1.5">
          <Link
            to="/"
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm text-ocean-100 hover:bg-ocean-700/60 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Về trang cộng đồng
          </Link>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm text-red-200 hover:bg-red-500/20 hover:text-white transition"
          >
            <LogOut className="w-4 h-4" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Khu vực nội dung chính bên phải */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar riêng của Dashboard */}
        <header className="h-16 bg-white border-b border-ocean-100 px-6 flex items-center justify-between sticky top-0 z-30">
          <h1 className="text-lg font-bold text-ocean-900">
            {tabTitles[tab]}
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-ocean-200 text-xs font-semibold text-ocean-700 hover:bg-ocean-50 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Làm mới
            </button>
            <div className="flex items-center gap-2 pl-3 border-l border-ocean-100">
              <span className="text-sm font-semibold text-slate-700">
                {user.fullName}
              </span>
              <RoleBadge role={user.role} />
            </div>
          </div>
        </header>

        <main className="p-6 space-y-6">
          {/* Tab Thống kê & Biểu đồ (100% dữ liệu thật từ PostgreSQL) */}
          {tab === 'analytics' && analytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Biểu đồ 1: Hoạt động theo tháng */}
                <div className="bg-white rounded-2xl border border-ocean-100 p-5 shadow-sm">
                  <h2 className="font-bold text-ocean-900 mb-4 text-sm">
                    Xu hướng Bài viết, Q&A & Tài liệu theo tháng
                  </h2>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={analytics.byMonth}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0f2fe" />
                        <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="blogs"
                          name="Bài viết Blog"
                          stroke="#0284c7"
                          fill="#bae6fd"
                        />
                        <Area
                          type="monotone"
                          dataKey="questions"
                          name="Câu hỏi Q&A"
                          stroke="#0ea5e9"
                          fill="#e0f2fe"
                        />
                        <Area
                          type="monotone"
                          dataKey="documents"
                          name="Tài liệu"
                          stroke="#0369a1"
                          fill="#7dd3fc"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Biểu đồ 2: Nội dung theo chuyên mục */}
                <div className="bg-white rounded-2xl border border-ocean-100 p-5 shadow-sm">
                  <h2 className="font-bold text-ocean-900 mb-4 text-sm">
                    Phân bố Nội dung theo Chuyên mục CNTT
                  </h2>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.byCategory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0f2fe" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 10 }}
                          interval={0}
                          angle={-12}
                          textAnchor="end"
                          height={55}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Legend />
                        <Bar
                          dataKey="blogs"
                          name="Blog"
                          fill="#0284c7"
                          radius={[6, 6, 0, 0]}
                        />
                        <Bar
                          dataKey="questions"
                          name="Q&A"
                          fill="#38bdf8"
                          radius={[6, 6, 0, 0]}
                        />
                        <Bar
                          dataKey="documents"
                          name="Tài liệu"
                          fill="#0c4a6e"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Biểu đồ 3: Top Tags */}
                <div className="bg-white rounded-2xl border border-ocean-100 p-5 shadow-sm">
                  <h2 className="font-bold text-ocean-900 mb-4 text-sm">
                    Top Thẻ công nghệ (Tags) phổ biến
                  </h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.topTags} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e0f2fe" />
                        <XAxis type="number" allowDecimals={false} />
                        <YAxis
                          dataKey="name"
                          type="category"
                          width={95}
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          name="Số bài viết"
                          fill="#0284c7"
                          radius={[0, 6, 6, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Bảng Top Thành viên đóng góp */}
                <div className="bg-white rounded-2xl border border-ocean-100 p-5 shadow-sm">
                  <h2 className="font-bold text-ocean-900 mb-4 text-sm flex items-center gap-2">
                    <Award className="w-4 h-4 text-ocean-600" />
                    Top Thành viên đóng góp tích cực
                  </h2>
                  <div className="divide-y divide-slate-100">
                    {analytics.topContributors.map((u: any, idx: number) => (
                      <div
                        key={u.id}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-ocean-100 text-ocean-800 text-xs font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-slate-800">
                                {u.fullName}
                              </span>
                              <RoleBadge role={u.role} />
                            </div>
                            <span className="text-xs text-slate-400">
                              {u._count.posts} bài • {u._count.documents} tài liệu •{' '}
                              {u._count.comments} bình luận
                            </span>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-xl bg-ocean-50 text-ocean-700 text-xs font-bold">
                          {u.reputation} điểm
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab Import / Export Excel */}
          {tab === 'excel' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Export Báo cáo & Dữ liệu */}
              <div className="bg-white rounded-2xl border border-ocean-100 p-6 shadow-sm space-y-5">
                <div>
                  <h2 className="font-bold text-ocean-900 text-base flex items-center gap-2">
                    <Download className="w-5 h-5 text-ocean-600" />
                    Xuất Báo cáo & Dữ liệu Excel (.xlsx)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Xuất báo cáo thống kê theo chuyên mục & chi tiết bài viết phục vụ tổng hợp cho Khoa/Giảng viên.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Từ ngày (tùy chọn)
                    </label>
                    <input
                      type="date"
                      value={reportFrom}
                      onChange={(e) => setReportFrom(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-ocean-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Đến ngày (tùy chọn)
                    </label>
                    <input
                      type="date"
                      value={reportTo}
                      onChange={(e) => setReportTo(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-ocean-200 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    onClick={() => {
                      const params = new URLSearchParams();
                      if (reportFrom) params.set('from', reportFrom);
                      if (reportTo) params.set('to', reportTo);
                      const qs = params.toString();
                      downloadExcel(
                        `/admin/excel/export-report${qs ? `?${qs}` : ''}`,
                        'bao-cao-thong-ke-it-hub.xlsx'
                      );
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-semibold transition"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    Xuất Báo cáo Thống kê (.xlsx)
                  </button>

                  {user.role === 'ADMIN' && (
                    <button
                      onClick={() =>
                        downloadExcel(
                          '/admin/excel/export-users',
                          'danh-sach-thanh-vien.xlsx'
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-ocean-50 hover:bg-ocean-100 text-ocean-700 border border-ocean-200 text-sm font-semibold transition"
                    >
                      <Users className="w-4 h-4" />
                      Xuất Danh sách Thành viên (.xlsx)
                    </button>
                  )}
                </div>
              </div>

              {/* Import Tài khoản hàng loạt */}
              {user.role === 'ADMIN' && (
                <div className="bg-white rounded-2xl border border-ocean-100 p-6 shadow-sm space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-bold text-ocean-900 text-base flex items-center gap-2">
                        <Upload className="w-5 h-5 text-ocean-600" />
                        Import Tài khoản Sinh viên / Giảng viên
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Hỗ trợ nhập hàng loạt từ file Excel mẫu, tự động kiểm tra trùng email, định dạng tên & vai trò.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadExcel(
                          '/admin/excel/users-template',
                          'mau-import-tai-khoan.xlsx'
                        )
                      }
                      className="shrink-0 px-3 py-1.5 rounded-xl bg-ocean-50 hover:bg-ocean-100 text-ocean-700 text-xs font-semibold border border-ocean-200"
                    >
                      Tải file mẫu
                    </button>
                  </div>

                  <form onSubmit={handleImportExcel} className="space-y-3">
                    <input
                      type="file"
                      accept=".xlsx"
                      required
                      onChange={(e) =>
                        setExcelFile(e.target.files?.[0] || null)
                      }
                      className="w-full text-sm text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-ocean-50 file:text-ocean-700 file:font-semibold hover:file:bg-ocean-100"
                    />
                    <button
                      type="submit"
                      disabled={importing || !excelFile}
                      className="w-full py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:opacity-60 text-white text-sm font-semibold transition"
                    >
                      {importing ? 'Đang xử lý file...' : 'Import tài khoản ngay'}
                    </button>
                  </form>

                  {importResult && (
                    <div className="p-4 rounded-xl bg-ocean-50/70 border border-ocean-200 space-y-2 text-xs">
                      <p className="font-bold text-ocean-900">
                        Kết quả Import: {importResult.successCount}/
                        {importResult.totalRows} dòng thành công (
                        {importResult.errorCount} lỗi)
                      </p>
                      {importResult.errors?.length > 0 && (
                        <ul className="space-y-1 text-red-700 max-h-36 overflow-y-auto">
                          {importResult.errors.map((err: any, i: number) => (
                            <li key={i}>
                              • Dòng {err.row} ({err.email}): {err.reason}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Thẻ thống kê (hiển thị ở tab Tổng quan) */}
          {tab === 'overview' && (
            <>
              {stats && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl border border-ocean-100 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-ocean-600 mb-2">
                      <span className="text-xs font-semibold uppercase">
                        Thành viên
                      </span>
                      <Users className="w-5 h-5" />
                    </div>
                    <p className="text-3xl font-bold text-slate-800">
                      {stats.totalUsers}
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-ocean-100 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-ocean-600 mb-2">
                      <span className="text-xs font-semibold uppercase">
                        Bài viết & Q&A
                      </span>
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <p className="text-3xl font-bold text-slate-800">
                      {stats.totalPosts}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {pendingPostsCount} bài đang chờ duyệt
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-ocean-100 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-ocean-600 mb-2">
                      <span className="text-xs font-semibold uppercase">
                        Tài liệu
                      </span>
                      <FileText className="w-5 h-5" />
                    </div>
                    <p className="text-3xl font-bold text-slate-800">
                      {stats.totalDocuments}
                    </p>
                    <p className="text-xs text-amber-600 font-medium mt-1">
                      {stats.pendingDocuments} tài liệu chờ duyệt
                    </p>
                  </div>
                  <div className="bg-white rounded-2xl border border-ocean-100 p-5 shadow-sm">
                    <div className="flex items-center justify-between text-ocean-600 mb-2">
                      <span className="text-xs font-semibold uppercase">
                        Báo cáo vi phạm
                      </span>
                      <Flag className="w-5 h-5" />
                    </div>
                    <p className="text-3xl font-bold text-slate-800">
                      {stats.pendingReports}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Chờ xử lý</p>
                  </div>
                </div>
              )}

              <div className="bg-white rounded-2xl border border-ocean-100 p-6 shadow-sm space-y-3">
                <h2 className="font-bold text-ocean-900">
                  Bài viết đang chờ duyệt ({pendingPostsCount})
                </h2>
                {pendingPostsCount === 0 ? (
                  <p className="text-sm text-slate-500">
                    Không có bài viết nào đang chờ duyệt.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {posts
                      .filter((p) => p.status === 'PENDING')
                      .slice(0, 5)
                      .map((p) => (
                        <div
                          key={p.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div>
                            <Link
                              to={`/posts/${p.slug}`}
                              className="font-semibold text-sm text-slate-800 hover:text-ocean-600"
                            >
                              {p.title}
                            </Link>
                            <p className="text-xs text-slate-400">
                              Tác giả: {p.author?.fullName} • {p.type}
                            </p>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() =>
                                handleModeratePost(p.id, { status: 'PUBLISHED' })
                              }
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                            >
                              Duyệt
                            </button>
                            <button
                              onClick={() =>
                                handleModeratePost(p.id, { status: 'REJECTED' })
                              }
                              className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100"
                            >
                              Từ chối
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </>
          )}

          {/* Tab Quản lý Bài viết */}
          {tab === 'posts' && (
            <div className="bg-white rounded-2xl border border-ocean-100 shadow-sm p-5 space-y-4">
              {loading ? (
                <p className="text-center py-10 text-slate-400 text-sm">
                  Đang tải...
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 text-ocean-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={postSearch}
                        onChange={(e) => setPostSearch(e.target.value)}
                        placeholder="Tìm theo tiêu đề bài viết..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-ocean-200 text-sm"
                      />
                    </div>
                    <select
                      value={postStatus}
                      onChange={(e) => setPostStatus(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-ocean-200 text-sm bg-white"
                    >
                      <option value="">Tất cả trạng thái</option>
                      <option value="PENDING">Chờ duyệt</option>
                      <option value="PUBLISHED">Đã xuất bản</option>
                      <option value="REJECTED">Đã từ chối</option>
                    </select>
                    <button
                      onClick={fetchPosts}
                      className="px-4 py-2 rounded-xl bg-ocean-600 text-white text-sm font-semibold hover:bg-ocean-700"
                    >
                      Lọc
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-ocean-50 text-ocean-900 text-xs uppercase">
                        <tr>
                          <th className="px-3 py-3 rounded-l-xl">Tiêu đề</th>
                          <th className="px-3 py-3">Loại</th>
                          <th className="px-3 py-3">Tác giả</th>
                          <th className="px-3 py-3">Trạng thái</th>
                          <th className="px-3 py-3 text-right rounded-r-xl">
                            Thao tác
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {posts.map((p) => (
                          <tr key={p.id} className="hover:bg-ocean-50/30">
                            <td className="px-3 py-3 max-w-xs">
                              <Link
                                to={`/posts/${p.slug}`}
                                className="font-semibold text-slate-800 hover:text-ocean-600 inline-flex items-center gap-1"
                              >
                                <span className="line-clamp-1">{p.title}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </Link>
                            </td>
                            <td className="px-3 py-3 text-xs font-medium">
                              {p.type}
                            </td>
                            <td className="px-3 py-3 text-xs">
                              {p.author?.fullName}
                            </td>
                            <td className="px-3 py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                                  p.status === 'PUBLISHED'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : p.status === 'REJECTED'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {p.status}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-right space-x-1 whitespace-nowrap">
                              <button
                                onClick={() =>
                                  handleModeratePost(p.id, {
                                    isPinned: !p.isPinned,
                                  })
                                }
                                title={p.isPinned ? 'Bỏ ghim' : 'Ghim bài'}
                                className={`p-1.5 rounded-lg transition ${
                                  p.isPinned
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'text-slate-400 hover:bg-ocean-50'
                                }`}
                              >
                                <Pin className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  handleModeratePost(p.id, {
                                    status: 'PUBLISHED',
                                  })
                                }
                                title="Duyệt xuất bản"
                                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() =>
                                  handleModeratePost(p.id, {
                                    status: 'REJECTED',
                                  })
                                }
                                title="Từ chối"
                                className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                              {user.role === 'ADMIN' && (
                                <button
                                  onClick={() => handleDeletePost(p.id)}
                                  title="Xóa vĩnh viễn"
                                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Tab Quản lý Tài khoản */}
          {tab === 'users' && user.role === 'ADMIN' && (
            <div className="bg-white rounded-2xl border border-ocean-100 shadow-sm p-5 space-y-4">
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="w-4 h-4 text-ocean-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Tìm theo tên, email, mã SV/GV..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-ocean-200 text-sm"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-ocean-200 text-sm bg-white"
                >
                  <option value="">Tất cả vai trò</option>
                  <option value="STUDENT">Sinh viên</option>
                  <option value="LECTURER">Giảng viên</option>
                  <option value="ADMIN">Admin</option>
                </select>
                <button
                  onClick={fetchUsers}
                  className="px-4 py-2 rounded-xl bg-ocean-600 text-white text-sm font-semibold hover:bg-ocean-700"
                >
                  Tìm
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-ocean-50 text-ocean-900 text-xs uppercase">
                    <tr>
                      <th className="px-3 py-3 rounded-l-xl">Họ tên</th>
                      <th className="px-3 py-3">Email</th>
                      <th className="px-3 py-3">Mã SV/GV</th>
                      <th className="px-3 py-3">Vai trò</th>
                      <th className="px-3 py-3">Trạng thái</th>
                      <th className="px-3 py-3 text-right rounded-r-xl">
                        Phân quyền / Khóa
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usersList.map((u) => (
                      <tr key={u.id} className="hover:bg-ocean-50/30">
                        <td className="px-3 py-3 font-semibold text-slate-800">
                          {u.fullName}
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-600">
                          {u.email}
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-500">
                          {u.memberCode || '—'}
                        </td>
                        <td className="px-3 py-3">
                          <RoleBadge role={u.role} />
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                              u.isActive
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right space-x-2 whitespace-nowrap">
                          <select
                            value={u.role}
                            disabled={u.id === user.id}
                            onChange={(e) =>
                              handleUpdateUser(u.id, {
                                role: e.target.value as UserRole,
                              })
                            }
                            className="px-2 py-1 rounded-lg border border-ocean-200 text-xs bg-white disabled:opacity-50"
                          >
                            <option value="STUDENT">Sinh viên</option>
                            <option value="LECTURER">Giảng viên</option>
                            <option value="ADMIN">Admin</option>
                          </select>
                          <button
                            disabled={u.id === user.id}
                            onClick={() =>
                              handleUpdateUser(u.id, { isActive: !u.isActive })
                            }
                            title={u.isActive ? 'Khóa tài khoản' : 'Mở khóa'}
                            className={`p-1.5 rounded-lg disabled:opacity-40 ${
                              u.isActive
                                ? 'text-red-600 hover:bg-red-50'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {u.isActive ? (
                              <Lock className="w-4 h-4" />
                            ) : (
                              <Unlock className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab Duyệt Tài liệu */}
          {tab === 'documents' && (
            <div className="bg-white rounded-2xl border border-ocean-100 shadow-sm p-5 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-ocean-50 text-ocean-900 text-xs uppercase">
                  <tr>
                    <th className="px-3 py-3 rounded-l-xl">Tên tài liệu</th>
                    <th className="px-3 py-3">Người đăng</th>
                    <th className="px-3 py-3">Định dạng</th>
                    <th className="px-3 py-3">Trạng thái</th>
                    <th className="px-3 py-3 text-right rounded-r-xl">Duyệt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {docs.map((d) => (
                    <tr key={d.id} className="hover:bg-ocean-50/30">
                      <td className="px-3 py-3 font-semibold text-slate-800">
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(d)}
                          className="text-left text-ocean-700 hover:text-ocean-900 hover:underline inline-flex items-center gap-1.5"
                          title="Bấm để xem trước nội dung tài liệu"
                        >
                          <span>{d.title}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-70" />
                        </button>
                      </td>
                      <td className="px-3 py-3 text-xs">
                        {d.uploader?.fullName}
                      </td>
                      <td className="px-3 py-3 text-xs uppercase">
                        {d.fileType}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            d.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : d.status === 'REJECTED'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {d.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right space-x-1">
                        <button
                          onClick={() => handleModerateDoc(d.id, 'PUBLISHED')}
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                          title="Duyệt"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleModerateDoc(d.id, 'REJECTED')}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                          title="Từ chối"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab Báo cáo vi phạm */}
          {tab === 'reports' && (
            <div className="bg-white rounded-2xl border border-ocean-100 shadow-sm p-5 space-y-3">
              {reports.length === 0 ? (
                <p className="text-center py-8 text-sm text-slate-400">
                  Chưa có báo cáo vi phạm nào.
                </p>
              ) : (
                reports.map((r) => (
                  <div
                    key={r.id}
                    className="p-4 rounded-2xl border border-ocean-100 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-full bg-ocean-100 text-ocean-800 font-semibold">
                          {r.targetType}
                        </span>
                        <span className="font-semibold text-slate-700">
                          Người báo cáo: {r.reporter?.fullName}
                        </span>
                        <span className="text-slate-400">
                          {new Date(r.createdAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">{r.reason}</p>
                      {r.target ? (
                        <Link
                          to={r.target.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ocean-700 hover:text-ocean-900 hover:underline pt-0.5"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate max-w-md">
                            Xem nội dung bị báo cáo: {r.target.title}
                          </span>
                        </Link>
                      ) : (
                        <p className="text-xs italic text-slate-400">
                          Nội dung bị báo cáo không còn tồn tại hoặc đã bị xóa
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100">
                        {r.status}
                      </span>
                      {r.status === 'PENDING' && (
                        <>
                          <button
                            onClick={() => handleResolveReport(r.id, 'RESOLVED')}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                          >
                            Đã xử lý
                          </button>
                          <button
                            onClick={() =>
                              handleResolveReport(r.id, 'DISMISSED')
                            }
                            className="px-3 py-1.5 rounded-xl bg-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-300"
                          >
                            Bỏ qua
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </main>
      </div>

      <DocumentPreviewModal
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
