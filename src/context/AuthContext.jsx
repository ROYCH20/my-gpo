import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getSession, onAuthChange, signIn, signUpStudent, signOut, fetchUserProfile
} from '../services/authService';

const AuthContext = createContext(null);

// Инициалы: из имени и фамилии, а если их нет — из email
export function getInitials(fullName, email) {
  if (fullName && fullName.trim()) {
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }
  const local = (email || '').split('@')[0];
  const segs = local.split(/[._-]+/).filter(Boolean);
  if (segs.length >= 2) return (segs[0][0] + segs[1][0]).toUpperCase();
  return (local.slice(0, 2) || '??').toUpperCase();
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    getSession()
      .then(({ data }) => { if (mounted) setSession(data.session); })
      .finally(() => { if (mounted) setAuthReady(true); });
    const unsubscribe = onAuthChange((s) => setSession(s));
    return () => { mounted = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!session) { setProfile(null); return; }
    let mounted = true;
    fetchUserProfile(session.user.id)
      .then(p => { if (mounted) setProfile(p); })
      .catch(() => { if (mounted) setProfile({ role: 'student', full_name: null }); });
    return () => { mounted = false; };
  }, [session]);

  const value = useMemo(() => ({
    session,
    authReady,
    role: profile?.role ?? 'student',
    fullName: profile?.full_name ?? null,
    isStaff: profile?.role === 'staff' || profile?.role === 'admin',
    isAdmin: profile?.role === 'admin',
    signIn,
    signUp: signUpStudent,
    signOut,
  }), [session, authReady, profile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth должен вызываться внутри AuthProvider');
  return ctx;
}