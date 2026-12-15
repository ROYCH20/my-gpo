import { supabase } from '../supabase';

export const DIRECTIONS = [
  'Инноватика',
  'Управление качеством',
  'Информатика и вычислительная техника',
  'Мехатроника и робототехника',
];

// === Вопросы с вариантами ===
export async function fetchTestQuestions() {
  const { data, error } = await supabase
    .from('test_questions')
    .select('id, title, position, test_options(id, text, direction, position)')
    .order('position', { ascending: true });
  if (error) throw error;
  return (data ?? []).map(q => ({
    ...q,
    test_options: (q.test_options ?? []).sort((a, b) => a.position - b.position),
  }));
}

export async function createQuestion(title, position) {
  const { data, error } = await supabase
    .from('test_questions')
    .insert([{ title, position }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateQuestion(id, patch) {
  const { error } = await supabase.from('test_questions').update(patch).eq('id', id);
  if (error) throw error;
}

export async function deleteQuestion(id) {
  const { error } = await supabase.from('test_questions').delete().eq('id', id);
  if (error) throw error;
}

// === Варианты ответов ===
export async function createOption(questionId, text, direction, position) {
  const { data, error } = await supabase
    .from('test_options')
    .insert([{ question_id: questionId, text, direction, position }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateOption(id, patch) {
  const { error } = await supabase.from('test_options').update(patch).eq('id', id);
  if (error) throw error;
}

export async function deleteOption(id) {
  const { error } = await supabase.from('test_options').delete().eq('id', id);
  if (error) throw error;
}

// === Программы (тексты результатов) ===
export async function fetchPrograms() {
  const { data, error } = await supabase
    .from('test_programs')
    .select('id, direction, result_text, link_url, position')
    .order('position', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function updateProgram(id, patch) {
  const { error } = await supabase.from('test_programs').update(patch).eq('id', id);
  if (error) throw error;
}

// === Попытки прохождения ===
export async function submitTestResult({ userId, participantName, answers }) {
  const { data: sub, error } = await supabase
    .from('test_submissions')
    .insert([{ user_id: userId, participant_name: participantName }])
    .select('id')
    .single();
  if (error) throw error;

  const rows = answers.map(a => ({
    submission_id: sub.id,
    question_id: a.question_id ?? null,
    question_text: a.question_text,
    option_text: a.option_text,
    direction: a.direction,
  }));
  const { error: answersError } = await supabase.from('test_submission_answers').insert(rows);
  if (answersError) throw answersError;
  return sub.id;
}

export async function fetchSubmissions() {
  const { data, error } = await supabase
    .from('test_submissions')
    .select('id, user_id, participant_name, created_at, test_submission_answers(question_text, option_text, direction)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

// === Подсчёт результата: максимум голосов, при равенстве — порядок DIRECTIONS ===
export function computeWinner(answers) {
  const counts = {};
  DIRECTIONS.forEach(d => { counts[d] = 0; });
  answers.forEach(a => { counts[a.direction] = (counts[a.direction] || 0) + 1; });
  const winner = DIRECTIONS.slice().sort((a, b) => counts[b] - counts[a])[0];
  return { winner, counts };
}

export const formatDateRu = (iso) =>
  new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });