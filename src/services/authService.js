import { supabase } from '../supabase';

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY;

export const getSession = () => supabase.auth.getSession();

export const onAuthChange = (callback) => {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
};

export const signIn = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session;
};

export const signUpStudent = async (email, password, fullName) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: fullName ? { full_name: fullName } : {} },
  });
  if (error) throw error;
  return data.session;
};

export const signOut = () => supabase.auth.signOut();

export const fetchUserProfile = async (userId) => {
  const { data, error } = await supabase
    .from('user_roles')
    .select('role, full_name')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data ?? { role: 'student', full_name: null };
};

export const fetchAllUsers = async () => {
  const { data, error } = await supabase
    .from('user_roles')
    .select('id, email, full_name, role, created_at')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
};

export const setUserRole = async (userId, role) => {
  const { error } = await supabase.from('user_roles').update({ role }).eq('id', userId);
  if (error) throw error;
};

// Создание сотрудника без смены текущей сессии админа
export const createStaffUser = async (email, password, fullName) => {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email,
      password,
      data: fullName ? { full_name: fullName } : {},
    }),
  });

  const json = await res.json();
  if (!res.ok) throw new Error(json?.error_description || json?.msg || 'Не удалось создать пользователя');

  const userId = json?.id;
  if (!userId) throw new Error('Пользователь создан, но идентификатор не вернулся');

  await setUserRole(userId, 'staff');
  return json;
};