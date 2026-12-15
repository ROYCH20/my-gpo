import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, ChevronDown, Users, Trash2, Mail } from 'lucide-react';
import {
  fetchSubmissions, deleteSubmission, computeWinner, formatDateRu, getTextAnswers
} from '../services/testService';
import { directionBadgeClass } from './TestSection';
import Linkified from './Linkified';
import ConfirmModal from './ConfirmModal';

export default function TestResultsModal({ open, onClose }) {
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSubs(await fetchSubmissions());
      setError('');
    } catch (e) {
      setError('Не удалось загрузить ответы: ' + (e.message || ''));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { if (open) load(); }, [open, load]);

  const runDelete = async () => {
    if (!confirmId || busy) return;
    setBusy(true);
    try {
      await deleteSubmission(confirmId);
      setSubs(list => list.filter(s => s.id !== confirmId));
      setError('');
    } catch (e) {
      setError('Не удалось удалить попытку: ' + (e.message || ''));
    } finally {
      setBusy(false);
      setConfirmId(null);
    }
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
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-tusur-green" /> Ответы участников
              </h2>
              <button onClick={onClose} className="modal-close-btn p-3 hover:bg-slate-100 rounded-full flex-shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-4">{error}</p>
              )}
              {loading && (
                <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 text-tusur-blue animate-spin" /></div>
              )}

              {!loading && subs.length === 0 && !error && (
                <p className="text-sm text-slate-500 text-center py-8">Пока никто не проходил тест.</p>
              )}

              {!loading && subs.map(sub => {
                const answers = sub.test_submission_answers ?? [];
                const { winner } = computeWinner(answers);
                const contacts = getTextAnswers(sub);
                const isOpen = expanded === sub.id;
                return (
                  <div key={sub.id} className="border border-slate-200 rounded-xl mb-3 overflow-hidden">
                    <div className="flex items-stretch">
                      <button
                        onClick={() => setExpanded(isOpen ? null : sub.id)}
                        className="flex-1 min-w-0 flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {sub.participant_name || 'Аноним'}
                          </p>
                          <p className="text-xs text-slate-500">{formatDateRu(sub.created_at)}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0 min-w-0">
                          {contacts.length > 0 && (
                            <span
                              className="hidden md:flex items-center gap-1 text-xs text-slate-500 max-w-[220px] min-w-0"
                              title={contacts.join(' · ')}
                            >
                              <Mail className="w-3.5 h-3.5 flex-shrink-0" />
                              <span className="truncate">
                                <Linkified text={contacts.join(' · ')} />
                              </span>
                            </span>
                          )}
                          {winner && (
                            <span className={`hidden sm:inline-block text-xs font-bold px-2.5 py-1 rounded-lg ${directionBadgeClass(winner)}`}>
                              {winner}
                            </span>
                          )}
                          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </div>
                      </button>
                      <button
                        onClick={() => setConfirmId(sub.id)}
                        disabled={busy}
                        className="px-3 text-red-600 hover:bg-red-50 transition-colors flex-shrink-0 disabled:opacity-50"
                        title="Удалить попытку"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {isOpen && (
                      <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {winner && (
                            <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg sm:hidden ${directionBadgeClass(winner)}`}>
                              Результат: {winner}
                            </span>
                          )}
                          {contacts.length > 0 && (
                            <span className="md:hidden inline-flex items-center gap-1 text-xs text-slate-500">
                              <Mail className="w-3.5 h-3.5" />
                              <Linkified text={contacts.join(' · ')} />
                            </span>
                          )}
                        </div>
                        {answers.map((a, i) => (
                          <div key={i} className="text-sm">
                            <p className="font-semibold text-slate-700">{i + 1}. {a.question_text}</p>
                            {a.question_type === 'choice' ? (
                              <p className="text-slate-600 mt-0.5">
                                Ответ: {a.option_text}{' '}
                                <span className={`inline-block text-xs font-bold px-2 py-0.5 rounded-lg ml-1 ${directionBadgeClass(a.direction)}`}>
                                  {a.direction}
                                </span>
                              </p>
                            ) : (
                              <p className="text-slate-600 mt-0.5">
                                Ответ:{' '}
                                {a.option_text
                                  ? <span className="font-medium"><Linkified text={a.option_text} /></span>
                                  : <span className="text-slate-400">— пропущено —</span>}
                                {a.question_type === 'link' && (
                                  <span className="ml-1 text-xs text-slate-400">(ссылка на соц. сеть)</span>
                                )}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    <ConfirmModal
      open={!!confirmId}
      title="Удаление попытки"
      message="Удалить попытку участника вместе со всеми ответами? Действие необратимо."
      confirmLabel="Удалить"
      busy={busy}
      onConfirm={runDelete}
      onClose={() => setConfirmId(null)}
    />
    </>
  );
}