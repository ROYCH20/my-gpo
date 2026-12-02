import { supabase } from '../supabase';

const TABLE = 'practices';
const FIELDS = 'id, sheet, topic, company, direction';

// Загрузка всех практик
export async function fetchPractices() {
  const { data, error } = await supabase
    .from(TABLE)
    .select(FIELDS)
    .order('id', { ascending: true });

  if (error) throw error;
  return data ?? [];
}

// Создание
export async function createPractice(payload) {
  const { data, error } = await supabase
    .from(TABLE)
    .insert([payload])
    .select(FIELDS)
    .single();

  if (error) throw error;
  return data;
}

// Обновление
export async function updatePractice(id, payload) {
  const { data, error } = await supabase
    .from(TABLE)
    .update(payload)
    .eq('id', id)
    .select(FIELDS)
    .single();

  if (error) throw error;
  return data;
}

// Удаление
export async function deletePractice(id) {
  const { error } = await supabase
    .from(TABLE)
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// Realtime-подписка: любое изменение таблицы → колбэк
export function subscribeToPractices(onChange) {
  const channel = supabase
    .channel('practices-feed')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: TABLE },
      () => onChange()
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
}