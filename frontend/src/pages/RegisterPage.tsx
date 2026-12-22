import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [memberCode, setMemberCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanName = fullName.trim();
    if (!/^[\p{L}\s]+$/u.test(cleanName)) {
      setError('Họ tên chỉ được chứa chữ cái và khoảng trắng, không chứa số hoặc ký tự đặc biệt.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Email không hợp lệ (phải có @ và tên miền).');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: cleanName,
        email: email.trim(),
        password,
        memberCode: memberCode.trim() || undefined,
      });
      navigate('/');
    } catch (err: any) {
      const data = err?.response?.data;
      const details = Array.isArray(data?.errors)
        ? data.errors.map((x: any) => x.message).join('. ')
        : '';
      setError(
        details
          ? `${data?.message || 'Lỗi'}: ${details}`
          : data?.message || 'Đăng ký thất bại. Vui lòng thử lại.'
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
            <BookOpen className="w-6 h-6" />
            <span className="font-bold text-xl">IT-Hub</span>
          </div>
          <h1 className="text-2xl font-bold">Tạo tài khoản mới</h1>
          <p className="text-ocean-100 text-sm mt-1">
            Dành cho sinh viên & người quan tâm ngành CNTT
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
              Họ và tên
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full px-4 py-2.5 rounded-xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nguyenvana@student.edu.vn"
              className="w-full px-4 py-2.5 rounded-xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Mã sinh viên (tùy chọn)
            </label>
            <input
              type="text"
              value={memberCode}
              onChange={(e) => setMemberCode(e.target.value)}
              placeholder="B2100123"
              className="w-full px-4 py-2.5 rounded-xl border border-ocean-200 focus:outline-none focus:ring-2 focus:ring-ocean-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Mật khẩu (tối thiểu 6 ký tự)
            </label>
            <input
              type="password"
              required
              minLength={6}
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
            <UserPlus className="w-4 h-4" />
            {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>

          <p className="text-center text-sm text-slate-600 pt-2">
            Đã có tài khoản?{' '}
            <Link
              to="/login"
              className="text-ocean-600 font-semibold hover:underline"
            >
              Đăng nhập
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
