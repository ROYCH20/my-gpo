import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ClipboardList, ChevronRight, Loader2, RefreshCw, Settings2, Users,
  ExternalLink, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchTestQuestions, fetchPrograms, submitTestResult, computeWinner, DIRECTIONS
} from '../services/testService';
import TestEditorModal from './TestEditorModal';
import TestResultsModal from './TestResultsModal';

export const directionBadgeClass = (d) =>
  d === 'Инноватика' ? 'bg-tusur-lightBlue/20 text-tusur-blue'
    : d === 'Управление качеством' ? 'bg-tusur-purple/10 text-tusur-purple'
      : d === 'Информатика и вычислительная техника' ? 'bg-tusur-green/10 text-tusur-green'
        : 'bg-orange-100 text-orange-600';

export default function TestSection() {
  const { session, isStaff, fullName } = useAuth();

  const [questions, setQuestions] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [phase, setPhase] = useState('intro'); // intro | running
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [participantName, setParticipantName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const [showEditor, setShowEditor] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [q, p] = await Promise.all([fetchTestQuestions(), fetchPrograms()]);
      setQuestions(q);
      setPrograms(p);
      setError('');
    } catch (e) {
      setError('Не удалось загрузить тест: ' + (e.message || 'ошибка базы'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    if (fullName && !participantName) setParticipantName(fullName);
  }, [fullName, participantName]);

  const startTest = () => {
    setAnswers([]);
    setCurrent(0);
    setSelected(null);
    setResult(null);
    setPhase('running');
  };

  const handleNext = async () => {
    if (!selected) return;
    const q = questions[current];
    const nextAnswers = [...answers, {
      question_id: q.id,
      option_id: selected.id,
      direction: selected.direction,
      question_text: q.title,
      option_text: selected.text,
    }];

    if (current + 1 < questions.length) {
      setAnswers(nextAnswers);
      setCurrent(current + 1);
      setSelected(null);
      return;
    }

    // Завершение: подсчёт и сохранение
    const { winner, counts } = computeWinner(nextAnswers);
    const program = programs.find(p => p.direction === winner) || { direction: winner, result_text: '', link_url: '' };
    setResult({ direction: winner, counts, program });
    setPhase('intro');
    setAnswers([]);
    setCurrent(0);
    setSelected(null);

    setSubmitting(true);
    try {
      await submitTestResult({
        userId: session?.user?.id ?? null,
        participantName: participantName.trim() || session?.user?.email || 'Аноним',
        answers: nextAnswers,
      });
    } catch (e) {
      setError('Результат показан, но не сохранён в базе: ' + (e.message || ''));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 w-full text-center">
        <Loader2 className="w-10 h-10 text-tusur-blue animate-spin mx-auto mb-4" />
        <p className="text-slate-500">Загрузка теста…</p>
      </div>
    );
  }

  const question = questions[current];

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8 w-full">
      {error && (
        <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 flex-1">{error}</p>
          <button onClick={reload} className="text-red-700 hover:text-red-900" title="Повторить">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={() => setError('')} className="text-red-700 hover:text-red-900">
            <span className="text-lg leading-none">×</span>
          </button>
        </div>
      )}

      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="hero-title text-2xl sm:text-3xl font-bold text-tusur-blue tracking-tight">
            Профориентационный тест
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Ответьте на {questions.length} вопросов — мы подскажем подходящую программу подготовки.
          </p>
        </div>
        {isStaff && (
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={() => setShowEditor(true)}
              className="inline-flex items-center gap-2 bg-tusur-purple hover:bg-tusur-purple/90 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md"
            >
              <Settings2 className="w-4 h-4" /> Редактировать тест
            </button>
            <button
              onClick={() => setShowResults(true)}
              className="inline-flex items-center gap-2 bg-tusur-green hover:bg-tusur-green/90 text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md"
            >
              <Users className="w-4 h-4" /> Ответы участников
            </button>
          </div>
        )}
      </div>

      {phase === 'intro' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-tusur-blue/10 rounded-xl">
              <ClipboardList className="w-6 h-6 text-tusur-blue" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Как это работает</h3>
              <p className="text-sm text-slate-500">
                Каждый вариант ответа связан с одним из 4 направлений подготовки.
                В конце теста мы покажем направление, которое вы выбирали чаще всего.
              </p>
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Ваше имя и фамилия (для сохранения результата)
            </label>
            <input
              type="text"
              value={participantName}
              onChange={(e) => setParticipantName(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
              placeholder="Иван Иванов"
            />
          </div>

          {questions.length === 0 ? (
            <p className="text-sm text-slate-500">
              В тесте пока нет вопросов.
              {isStaff ? ' Добавьте их через «Редактировать тест».' : ' Загляните позже.'}
            </p>
          ) : (
            <button
              onClick={startTest}
              className="inline-flex items-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white font-semibold px-6 py-3 rounded-xl transition-all shadow-sm hover:shadow-md"
            >
              Начать тест <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {phase === 'running' && question && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-slate-500">
              Вопрос {current + 1} из {questions.length}
            </span>
            <div className="flex-1 mx-4 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-tusur-blue rounded-full transition-all duration-300"
                style={{ width: `${((current + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-6">{question.title}</h3>

          <div className="space-y-3 mb-8">
            {question.test_options.map(opt => (
              <button
                key={opt.id}
                onClick={() => setSelected(opt)}
                className={`w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all text-sm sm:text-base ${
                  selected?.id === opt.id
                    ? 'border-tusur-blue bg-tusur-lightBlue/10 text-slate-900 font-semibold'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                {opt.text}
              </button>
            ))}
          </div>

          <div className="flex justify-between">
            <button
              onClick={() => { setCurrent(c => Math.max(0, c - 1)); setSelected(null); }}
              disabled={current === 0}
              className="px-5 py-2.5 text-slate-600 hover:text-slate-800 font-semibold transition-colors disabled:opacity-40"
            >
              Назад
            </button>
            <button
              onClick={handleNext}
              disabled={!selected || submitting}
              className="inline-flex items-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white font-semibold px-6 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
              {current + 1 === questions.length ? 'Завершить' : 'Далее'}
            </button>
          </div>
        </div>
      )}

      {/* Модалка результата */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 modal-container"
            onClick={() => setResult(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 sm:p-8 text-center">
                <div className="w-16 h-16 bg-tusur-green/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-9 h-9 text-tusur-green" />
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">Ваш результат</h3>
                <span className={`inline-block text-sm font-bold px-3 py-1.5 rounded-lg mb-4 ${directionBadgeClass(result.direction)}`}>
                  {result.direction}
                </span>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-4 whitespace-pre-line">
                  {result.program.result_text || 'Текст результата для этого направления ещё не заполнен.'}
                </p>
                {result.program.link_url && (
                  <a
                    href={result.program.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-tusur-blue hover:text-tusur-blue/80 font-semibold text-sm mb-6"
                  >
                    Подробнее о программе обучения <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                <div className="flex flex-col sm:flex-row justify-center gap-3">
                  <button
                    onClick={() => setResult(null)}
                    className="px-5 py-2.5 text-slate-600 hover:text-slate-800 font-semibold transition-colors"
                  >
                    Закрыть
                  </button>
                  <button
                    onClick={() => { setResult(null); startTest(); }}
                    className="inline-flex items-center justify-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md"
                  >
                    <RefreshCw className="w-4 h-4" /> Пройти ещё раз
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <TestEditorModal open={showEditor} onClose={() => setShowEditor(false)} onChanged={reload} />
      <TestResultsModal open={showResults} onClose={() => setShowResults(false)} />
    </div>
  );
}