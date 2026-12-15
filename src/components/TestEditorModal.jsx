import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, Loader2 } from 'lucide-react';
import {
  DIRECTIONS, fetchTestQuestions, fetchPrograms,
  createQuestion, updateQuestion, deleteQuestion,
  createOption, updateOption, deleteOption, updateProgram
} from '../services/testService';
import { directionBadgeClass } from './TestSection';

export default function TestEditorModal({ open, onClose, onChanged }) {
  const [questions, setQuestions] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [newTitle, setNewTitle] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [q, p] = await Promise.all([fetchTestQuestions(), fetchPrograms()]);
      setQuestions(q);
      setPrograms(p);
      setError('');
    } catch (e) {
      setError('Ошибка загрузки: ' + (e.message || ''));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (open) reload(); }, [open, reload]);

  const run = async (fn) => {
    try {
      setBusy(true);
      setError('');
      await fn();
      await reload();
      if (onChanged) onChanged();
    } catch (e) {
      setError('Ошибка сохранения: ' + (e.message || ''));
    } finally {
      setBusy(false);
    }
  };

  const handleAddQuestion = (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    run(() => createQuestion(title, questions.length + 1));
    setNewTitle('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 modal-container"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
            className="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between gap-3 sticky top-0 bg-white z-10">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Редактор теста</h2>
              <button onClick={onClose} className="modal-close-btn p-3 hover:bg-slate-100 rounded-full flex-shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}
              {loading && (
                <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 text-tusur-blue animate-spin" /></div>
              )}

              {!loading && (
                <>
                  {/* Вопросы */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Вопросы и варианты</h3>
                    {questions.map((q, qi) => (
                      <div key={q.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-start gap-2">
                          <span className="text-sm font-bold text-slate-400 pt-2.5 w-6 flex-shrink-0">{qi + 1}.</span>
                          <input
                            type="text"
                            defaultValue={q.title}
                            onBlur={(e) => {
                              if (e.target.value.trim() && e.target.value !== q.title) {
                                run(() => updateQuestion(q.id, { title: e.target.value.trim() }));
                              }
                            }}
                            className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                          />
                          <button
                            onClick={() => { if (window.confirm('Удалить вопрос вместе с вариантами?')) run(() => deleteQuestion(q.id)); }}
                            className="p-2.5 text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0"
                            title="Удалить вопрос"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="space-y-2 pl-6">
                          {q.test_options.map(opt => (
                            <div key={opt.id} className="flex items-center gap-2">
                              <input
                                type="text"
                                defaultValue={opt.text}
                                onBlur={(e) => {
                                  if (e.target.value.trim() && e.target.value !== opt.text) {
                                    run(() => updateOption(opt.id, { text: e.target.value.trim() }));
                                  }
                                }}
                                className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                              />
                              <select
                                value={opt.direction}
                                onChange={(e) => run(() => updateOption(opt.id, { direction: e.target.value }))}
                                className={`px-2 py-2 border border-slate-300 rounded-lg text-xs font-semibold flex-shrink-0 max-w-[45%] sm:max-w-[220px] truncate ${directionBadgeClass(opt.direction)}`}
                                title={opt.direction}
                              >
                                {DIRECTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                              </select>
                              <button
                                onClick={() => run(() => deleteOption(opt.id))}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0"
                                title="Удалить вариант"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          <button
                            onClick={() => run(() => createOption(q.id, 'Новый вариант ответа', DIRECTIONS[0], q.test_options.length + 1))}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-tusur-blue hover:text-tusur-blue/80 px-2 py-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" /> Добавить вариант
                          </button>
                        </div>
                      </div>
                    ))}

                    <form onSubmit={handleAddQuestion} className="flex gap-2">
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        className="flex-1 min-w-0 px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                        placeholder="Текст нового вопроса"
                      />
                      <button
                        type="submit"
                        disabled={busy || !newTitle.trim()}
                        className="inline-flex items-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-all disabled:opacity-50 flex-shrink-0"
                      >
                        <Plus className="w-4 h-4" /> Добавить
                      </button>
                    </form>
                  </div>

                  {/* Тексты результатов */}
                  <div className="space-y-4 border-t border-slate-200 pt-6">
                    <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">
                      Тексты результатов по направлениям
                    </h3>
                    {programs.map(p => (
                      <div key={p.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                        <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg ${directionBadgeClass(p.direction)}`}>
                          {p.direction}
                        </span>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Текст результата</label>
                          <textarea
                            defaultValue={p.result_text}
                            rows={3}
                            onBlur={(e) => {
                              if (e.target.value !== p.result_text) {
                                run(() => updateProgram(p.id, { result_text: e.target.value }));
                              }
                            }}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">Ссылка «Подробнее о программе»</label>
                          <input
                            type="url"
                            defaultValue={p.link_url}
                            onBlur={(e) => {
                              if (e.target.value !== p.link_url) {
                                run(() => updateProgram(p.id, { link_url: e.target.value }));
                              }
                            }}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                            placeholder="https://..."
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-slate-500">
                    Изменения сохраняются автоматически при выходе из поля ввода (или сразу при выборе направления / добавлении / удалении).
                  </p>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}