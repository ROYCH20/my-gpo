import React, { useState } from 'react';
import { ChevronDown, LogOut, Users, Shield, ShieldCheck, User } from 'lucide-react';
import { useAuth, getInitials } from '../context/AuthContext';

const ROLE_LABELS = { student: 'Студент', staff: 'Сотрудник', admin: 'Администратор' };

const roleBadgeClass = (role) =>
  role === 'admin' ? 'bg-tusur-green/10 text-tusur-green'
    : role === 'staff' ? 'bg-tusur-purple/10 text-tusur-purple'
      : 'bg-tusur-lightBlue/20 text-tusur-blue';

const roleIcon = (role) =>
  role === 'admin' ? <ShieldCheck className="w-4 h-4 text-tusur-green" />
    : role === 'staff' ? <Shield className="w-4 h-4 text-tusur-purple" />
      : <User className="w-4 h-4 text-tusur-blue" />;

export default function AccountMenu({ onOpenAdmin }) {
  const { session, role, fullName, isAdmin, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  if (!session) return null;

  const email = session.user.email;
  const initials = getInitials(fullName, email);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className="flex items-center gap-1.5 sm:gap-2 group"
        title={email}
      >
        <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white text-tusur-blue text-xs sm:text-sm font-bold flex items-center justify-center shadow-sm ring-2 ring-white/30 group-hover:ring-white/60 transition-all">
          {initials}
        </span>
        <ChevronDown className={`w-3 h-3 sm:w-4 sm:h-4 text-white/80 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="account-dropdown absolute right-0 top-11 sm:top-12 z-50 w-64 sm:w-72 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="p-4 flex items-center gap-3 border-b border-slate-100">
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-tusur-blue text-white text-xs sm:text-sm font-bold flex items-center justify-center flex-shrink-0">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                {fullName && <p className="text-sm font-semibold text-slate-900 truncate">{fullName}</p>}
                <p className="text-xs text-slate-500 truncate">{email}</p>
                <span className={`inline-flex items-center gap-1 mt-1 text-xs font-bold px-2 py-0.5 rounded-lg ${roleBadgeClass(role)}`}>
                  {roleIcon(role)}
                  {ROLE_LABELS[role] || role}
                </span>
              </div>
            </div>
            <div className="p-2">
              {isAdmin && (
                <button
                  onClick={() => { setOpen(false); onOpenAdmin(); }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-tusur-purple hover:bg-tusur-purple/10 transition-colors"
                >
                  <Users className="w-4 h-4" /> Управление сотрудниками
                </button>
              )}
              <button
                onClick={() => { setOpen(false); signOut(); }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" /> Выйти
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}