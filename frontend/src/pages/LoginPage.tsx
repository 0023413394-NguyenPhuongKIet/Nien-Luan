import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(
        err?.response?.data?.message || 'Đăng nhập thất bại. Vui lòng thử lại.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-ocean-100 overflow-hidden">
        <div className="bg-gradient-to-r from-ocean-600 to-ocean-500 px-8 py-7 text-white">
          <div className="flex items-center gap-2.5 mb-2">
            <img
              src="/logo-dthu.jpg"
              alt="IT-Hub Logo"
              className="w-8 h-8 rounded-full object-cover bg-white"
            />
            <span className="font-bold text-xl">IT-Hub</span>
          </div>
          <h1 className="text-2xl font-bold">Đăng nhập</h1>
          <p className="text-ocean-100 text-sm mt-1">
            Tham gia cộng đồng chia sẻ kiến thức & hỏi đáp CNTT
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="sinhvien@itforum.edu.vn"
              className="w-full px-4 py-2.5 rounded-xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Mật khẩu
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              className="w-full px-4 py-2.5 rounded-xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition"
          >
            <LogIn className="w-4 h-4" />
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>

          <p className="text-center text-sm text-slate-600 pt-2">
            Chưa có tài khoản?{' '}
            <Link
              to="/register"
              className="text-ocean-600 font-semibold hover:underline"
            >
              Đăng ký ngay
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
