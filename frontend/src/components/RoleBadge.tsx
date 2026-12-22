import { UserRole } from '../types';
import { ShieldCheck, GraduationCap } from 'lucide-react';

export function RoleBadge({ role }: { role: UserRole }) {
  if (role === 'ADMIN') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-ocean-900 text-white">
        <ShieldCheck className="w-3 h-3" />
        Admin
      </span>
    );
  }
  if (role === 'LECTURER') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-ocean-600 text-white">
        <GraduationCap className="w-3 h-3" />
        Giảng viên
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-ocean-50 text-ocean-700 border border-ocean-200">
      Sinh viên
    </span>
  );
}
