import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, LogIn, UserPlus, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ open, onClose }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setNotice('');
      setPassword('');
    }
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Введите email и пароль.');
      return;
    }
    try {
      setBusy(true);
      if (mode === 'login') {
        await signIn(email.trim(), password);
        onClose();
      } else {
        const fullName = [lastName.trim(), firstName.trim()].filter(Boolean).join(' ') || null;
        const session = await signUp(email.trim(), password, fullName);
        if (session) {
          onClose();
        } else {
          setNotice('Аккаунт создан. Подтвердите email и войдите.');
          setMode('login');
        }
      }
      setPassword('');
    } catch (err) {
      setError(err.message === 'Invalid login credentials'
        ? 'Неверный email или пароль.'
        : (err.message || 'Ошибка авторизации.'));
    } finally {
      setBusy(false);
    }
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
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            className="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                {mode === 'login' ? 'Вход в систему' : 'Регистрация'}
              </h2>
              <button onClick={onClose} className="modal-close-btn p-3 hover:bg-slate-100 rounded-full flex-shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              <div className="flex p-1 bg-slate-100 rounded-xl mb-5">
                {[
                  { id: 'login', label: 'Вход' },
                  { id: 'register', label: 'Регистрация' },
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => { setMode(tab.id); setError(''); setNotice(''); }}
                    className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                      mode === tab.id ? 'bg-white text-tusur-blue shadow-sm' : 'text-slate-600 hover:text-tusur-blue'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {error && (
                <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}
              {notice && (
                <p className="mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">{notice}</p>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Фамилия</label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                        placeholder="Иванов"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-slate-700 mb-2">Имя</label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                        placeholder="Иван"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    placeholder="ivanov@tusur.ru"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Пароль</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    placeholder="Минимум 6 символов"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white font-semibold px-5 py-3 rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50"
                >
                  {busy
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : (mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />)}
                  {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}