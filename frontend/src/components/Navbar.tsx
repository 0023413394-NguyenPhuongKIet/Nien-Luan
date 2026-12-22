import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  BookOpen,
  Search,
  PenSquare,
  Bell,
  LogOut,
  User as UserIcon,
  FileText,
  HelpCircle,
  Home,
  ShieldCheck,
  Bot,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { NotificationItem } from '../types';
import { RoleBadge } from './RoleBadge';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState('');
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotif, setShowNotif] = useState(false);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    api
      .get('/notifications')
      .then((res) => setNotifications(res.data.data || []))
      .catch(() => {});
  }, [user, location.pathname]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    navigate(q ? `/?search=${encodeURIComponent(q)}` : '/');
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  const navLinkClass = (path: string) =>
    `flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
      location.pathname === path
        ? 'bg-ocean-50 text-ocean-700'
        : 'text-slate-600 hover:bg-ocean-50/60 hover:text-ocean-600'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-ocean-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <img
            src="/logo-dthu.jpg"
            alt="IT-Hub Logo"
            className="w-10 h-10 rounded-full object-cover bg-white border border-ocean-200 shadow-sm"
          />
          <div className="leading-tight">
            <span className="text-lg font-bold text-ocean-800 tracking-tight">
              IT-Hub
            </span>
            <span className="hidden sm:block text-[11px] text-ocean-600 font-medium">
              Tri thức CNTT
            </span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          <Link to="/" className={navLinkClass('/')}>
            <Home className="w-4 h-4" />
            Trang chủ
          </Link>
          <Link to="/?type=QUESTION" className={navLinkClass('/qa')}>
            <HelpCircle className="w-4 h-4" />
            Hỏi đáp
          </Link>
          <Link to="/documents" className={navLinkClass('/documents')}>
            <FileText className="w-4 h-4" />
            Tài liệu
          </Link>
          <Link to="/ai-assistant" className={navLinkClass('/ai-assistant')}>
            <Bot className="w-4 h-4" />
            Trợ lý AI
          </Link>
          {(user?.role === 'ADMIN' || user?.role === 'LECTURER') && (
            <Link to="/admin" className={navLinkClass('/admin')}>
              <ShieldCheck className="w-4 h-4" />
              Quản trị
            </Link>
          )}
        </nav>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="flex-1 max-w-md hidden sm:flex">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-ocean-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm bài viết, câu hỏi, công nghệ..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-ocean-50/50 border border-ocean-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-ocean-500 focus:bg-white transition"
            />
          </div>
        </form>

        {/* Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <>
              <Link
                to="/write"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-medium shadow-sm transition"
              >
                <PenSquare className="w-4 h-4" />
                <span className="hidden sm:inline">Viết bài</span>
              </Link>

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setShowNotif(!showNotif)}
                  className="relative p-2 rounded-xl text-slate-600 hover:bg-ocean-50 hover:text-ocean-600 transition"
                  title="Thông báo"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-ocean-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotif && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-ocean-100 py-2 z-50">
                    <div className="px-4 py-2 border-b border-ocean-50 flex items-center justify-between">
                      <span className="font-semibold text-sm text-ocean-900">
                        Thông báo
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-xs text-ocean-600 hover:underline"
                        >
                          Đánh dấu đã đọc
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-sm text-slate-400">
                          Chưa có thông báo nào
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            to={n.link || '/'}
                            onClick={() => setShowNotif(false)}
                            className={`block px-4 py-2.5 text-sm hover:bg-ocean-50/50 transition ${
                              !n.isRead ? 'bg-ocean-50/40 font-medium' : 'text-slate-600'
                            }`}
                          >
                            <p>{n.message}</p>
                            <span className="text-[11px] text-slate-400">
                              {new Date(n.createdAt).toLocaleString('vi-VN')}
                            </span>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <Link
                to="/profile"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-ocean-100 hover:border-ocean-300 bg-white transition"
              >
                <div className="w-7 h-7 rounded-full bg-ocean-100 text-ocean-700 font-bold text-xs flex items-center justify-center">
                  {user.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="hidden lg:flex items-center gap-1.5">
                  <span className="text-sm font-medium text-slate-700 max-w-[110px] truncate">
                    {user.fullName}
                  </span>
                  <RoleBadge role={user.role} />
                </div>
              </Link>

              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="p-2 rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-ocean-700 hover:bg-ocean-50 transition"
              >
                Đăng nhập
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-medium shadow-sm transition"
              >
                <UserIcon className="w-4 h-4" />
                Đăng ký
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
