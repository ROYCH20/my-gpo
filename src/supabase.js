import { createClient } from '@supabase/supabase-js';

// Значения приходят из GitHub Secrets на этапе сборки (блок env у шага Build).
// anon key публичный по архитектуре Supabase — реальный рубеж защиты это RLS.
// service_role key сюда подставлять нельзя.
const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Не заданы REACT_APP_SUPABASE_URL / REACT_APP_SUPABASE_ANON_KEY. ' +
    'Локально — передай их перед npm start. В продакшене — проверь секреты репозитория и env у шага Build.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: {
    params: { eventsPerSecond: 5 },
  },
});