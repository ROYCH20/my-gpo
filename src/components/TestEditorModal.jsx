import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Trash2, Loader2, Type, ListChecks, Link2 } from 'lucide-react';
import {
  DIRECTIONS, QUESTION_TYPES, fetchTestQuestions, fetchPrograms,
  createQuestion, updateQuestion, deleteQuestion,
  createOption, updateOption, deleteOption, updateProgram
} from '../services/testService';
import { directionBadgeClass } from './TestSection';
import SelectDropdown from './SelectDropdown';
import ConfirmModal from './ConfirmModal';

const typeIcon = (t) =>
  t === 'text' ? <Type className="w-4 h-4" />
    : t === 'link' ? <Link2 className="w-4 h-4" />
      : <ListChecks className="w-4 h-4" />;

export default function TestEditorModal({ open, onClose }) {
  const [questions, setQuestions] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('choice');
  const [confirm, setConfirm] = useState(null); // { kind: 'question'|'option', id, qid?, label }

  const directionOptions = DIRECTIONS.map(d => ({ value: d, label: d, badgeClass: directionBadgeClass(d) }));
  const typeOptions = QUESTION_TYPES.map(t => ({ value: t.value, label: t.label }));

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

  const patchQuestion = (id, patch) =>
    setQuestions(qs => qs.map(q => (q.id === id ? { ...q, ...patch } : q)));

  const patchOption = (qid, oid, patch) =>
    setQuestions(qs => qs.map(q => q.id !== qid
      ? q
      : { ...q, test_options: q.test_options.map(o => (o.id === oid ? { ...o, ...patch } : o)) }));

  const patchProgram = (id, patch) =>
    setPrograms(ps => ps.map(p => (p.id === id ? { ...p, ...patch } : p)));

  const commit = async (fn) => {
    try {
      setError('');
      return await fn();
    } catch (e) {
      setError('Не удалось сохранить изменение: ' + (e.message || ''));
      return null;
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || busy) return;
    setBusy(true);
    const created = await commit(() => createQuestion(title, questions.length + 1, newType));
    if (created) setQuestions(qs => [...qs, created]);
    setNewTitle('');
    setBusy(false);
  };

  const handleAddOption = async (q) => {
    setBusy(true);
    const created = await commit(() =>
      createOption(q.id, 'Новый вариант ответа', DIRECTIONS[0], q.test_options.length + 1));
    if (created) patchQuestion(q.id, { test_options: [...q.test_options, created] });
    setBusy(false);
  };

  const runConfirm = async () => {
    if (!confirm || busy) return;
    setBusy(true);
    if (confirm.kind === 'question') {
      const ok = await commit(() => deleteQuestion(confirm.id));
      if (ok !== null) setQuestions(qs => qs.filter(q => q.id !== confirm.id));
    } else {
      const ok = await commit(() => deleteOption(confirm.id));
      if (ok !== null) {
        setQuestions(qs => qs.map(q => q.id !== confirm.qid
          ? q
          : { ...q, test_options: q.test_options.filter(o => o.id !== confirm.id) }));
      }
    }
    setConfirm(null);
    setBusy(false);
  };

  return (
    <>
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
                              const v = e.target.value.trim();
                              if (v && v !== q.title) {
                                patchQuestion(q.id, { title: v });
                                commit(() => updateQuestion(q.id, { title: v }));
                              }
                            }}
                            className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                          />
                          <span className="pt-2 text-slate-400 flex-shrink-0" title={QUESTION_TYPES.find(t => t.value === q.question_type)?.label}>
                            {typeIcon(q.question_type)}
                          </span>
                          <button
                            onClick={() => setConfirm({ kind: 'question', id: q.id, label: q.title })}
                            className="p-2.5 text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0"
                            title="Удалить вопрос"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {q.question_type === 'choice' ? (
                          <div className="space-y-2 pl-6">
                            {q.test_options.map(opt => (
                              <div key={opt.id} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  defaultValue={opt.text}
                                  onBlur={(e) => {
                                    const v = e.target.value.trim();
                                    if (v && v !== opt.text) {
                                      patchOption(q.id, opt.id, { text: v });
                                      commit(() => updateOption(opt.id, { text: v }));
                                    }
                                  }}
                                  className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                                />
                                <SelectDropdown
                                  className="w-40 sm:w-56 flex-shrink-0"
                                  value={opt.direction}
                                  options={directionOptions}
                                  onChange={(v) => {
                                    patchOption(q.id, opt.id, { direction: v });
                                    commit(() => updateOption(opt.id, { direction: v }));
                                  }}
                                />
                                <button
                                  onClick={() => setConfirm({ kind: 'option', id: opt.id, qid: q.id, label: opt.text })}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg flex-shrink-0"
                                  title="Удалить вариант"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                            <button
                              onClick={() => handleAddOption(q)}
                              disabled={busy}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-tusur-blue hover:text-tusur-blue/80 px-2 py-1.5 disabled:opacity-50"
                            >
                              <Plus className="w-3.5 h-3.5" /> Добавить вариант
                            </button>
                          </div>
                        ) : (
                          <p className="pl-6 text-xs text-slate-500">
                            {q.question_type === 'link'
                              ? 'Вопрос со ссылкой на соц. сеть: участник оставляет ссылку или ник. В ответах участников она будет кликабельной.'
                              : 'Вопрос со свободным текстовым ответом (подходит для сбора контактов). Ответы видны в списке участников.'}
                          </p>
                        )}

                        {/* Выбор формата вопроса — внизу карточки */}
                        <div className="pl-0 sm:pl-6 flex flex-col sm:flex-row sm:items-center gap-2 border-t border-slate-100 pt-3">
                          <span className="text-xs font-semibold text-slate-500 flex-shrink-0">Формат вопроса:</span>
                          <SelectDropdown
                            className="w-full sm:w-64"
                            value={q.question_type}
                            options={typeOptions}
                            onChange={(v) => {
                              patchQuestion(q.id, { question_type: v });
                              commit(() => updateQuestion(q.id, { question_type: v }));
                            }}
                          />
                        </div>
                      </div>
                    ))}

                    <form onSubmit={handleAddQuestion} className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        className="flex-1 min-w-0 px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                        placeholder="Текст нового вопроса"
                      />
                      <SelectDropdown
                        className="w-full sm:w-56 flex-shrink-0"
                        value={newType}
                        options={typeOptions}
                        onChange={setNewType}
                      />
                      <button
                        type="submit"
                        disabled={busy || !newTitle.trim()}
                        className="inline-flex items-center justify-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-all disabled:opacity-50 flex-shrink-0"
                      >
                        <Plus className="w-4 h-4" /> Добавить
                      </button>
                    </form>
                  </div>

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
                                patchProgram(p.id, { result_text: e.target.value });
                                commit(() => updateProgram(p.id, { result_text: e.target.value }));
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
                                patchProgram(p.id, { link_url: e.target.value });
                                commit(() => updateProgram(p.id, { link_url: e.target.value }));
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
                    Изменения сохраняются при выходе из поля ввода или сразу при выборе в списках.
                    Редактор не перезагружается — можно спокойно работать дальше.
                  </p>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    <ConfirmModal
      open={!!confirm}
      title="Удаление"
      message={confirm?.kind === 'question'
        ? `Удалить вопрос «${confirm?.label ?? ''}» вместе с вариантами?`
        : `Удалить вариант «${confirm?.label ?? ''}»?`}
      confirmLabel="Удалить"
      busy={busy}
      onConfirm={runConfirm}
      onClose={() => setConfirm(null)}
    />
    </>
  );
}