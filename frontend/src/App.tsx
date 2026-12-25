import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { PostDetailPage } from './pages/PostDetailPage';
import { WritePostPage } from './pages/WritePostPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';
import { AiAssistantPage } from './pages/AiAssistantPage';

function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-ocean-50/30">
      <Navbar />
      <div className="flex-1">
        <Outlet />
      </div>
      <footer className="bg-white border-t border-ocean-100 py-5 text-center text-xs text-slate-500">
        © 2026 <strong className="text-ocean-700">IT-Hub</strong> — Hệ thống chia sẻ kiến thức ngành CNTT
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
        <Routes>
          {/* Trang Dashboard Quản trị tách biệt hoàn toàn */}
          <Route path="/admin" element={<AdminPage />} />

          {/* Các trang cộng đồng dùng chung Navbar & Footer */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/posts/:slug" element={<PostDetailPage />} />
            <Route path="/posts/:slug/edit" element={<WritePostPage />} />
            <Route path="/write" element={<WritePostPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/ai-assistant" element={<AiAssistantPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
