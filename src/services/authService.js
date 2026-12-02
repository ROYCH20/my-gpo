import { supabase } from '../supabase';

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY;

// === Сессия ===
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

export const signUpStudent = async (email, password) => {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data.session;
};

export const signOut = () => supabase.auth.signOut();

// === Роли ===
export const fetchUserRole = async (userId) => {
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.role ?? 'student';
};

export const fetchAllUsers = async () => {
  const { data, error } = await supabase
    .from('user_roles')
    .select('id, email, role, created_at')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
};

export const setUserRole = async (userId, role) => {
  const { error } = await supabase
    .from('user_roles')
    .update({ role })
    .eq('id', userId);
  if (error) throw error;
};

// Создание сотрудника админом.
// Используется прямой REST-запрос без клиентской сессии,
// чтобы админ не вышел из своего аккаунта при создании чужого.
export const createStaffUser = async (email, password) => {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error_description || json?.msg || 'Не удалось создать пользователя');
  }

  const userId = json?.id;
  if (!userId) throw new Error('Пользователь создан, но не вернулся идентификатор');

  // Триггер создал роль student — повышаем до staff
  await setUserRole(userId, 'staff');
  return json;
};