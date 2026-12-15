import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, UserPlus, Loader2 } from 'lucide-react';
import { useAuth, getInitials } from '../context/AuthContext';
import { fetchAllUsers, setUserRole, createStaffUser } from '../services/authService';

const ROLE_LABELS = { student: 'Студент', staff: 'Сотрудник', admin: 'Администратор' };

export default function AdminPanel({ open, onClose }) {
  const { session, isAdmin } = useAuth();
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      setError('');
      setUsers(await fetchAllUsers());
    } catch (e) {
      setError('Не удалось загрузить список пользователей: ' + (e.message || ''));
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && isAdmin) loadUsers();
  }, [open, isAdmin, loadUsers]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      setError('');
      await setUserRole(userId, newRole);
      await loadUsers();
    } catch (e) {
      setError('Не удалось изменить роль: ' + (e.message || ''));
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!newStaffEmail.trim() || newStaffPassword.length < 6) {
      setError('Email обязателен, пароль — минимум 6 символов.');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await createStaffUser(newStaffEmail.trim(), newStaffPassword, newStaffName.trim() || null);
      setNewStaffEmail('');
      setNewStaffName('');
      setNewStaffPassword('');
      await loadUsers();
    } catch (err) {
      setError('Не удалось создать сотрудника: ' + (err.message || ''));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && isAdmin && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 modal-container"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            className="modal-content bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 sm:p-6 border-b border-slate-200 flex items-center justify-between gap-3">
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-tusur-purple" /> Управление пользователями
              </h2>
              <button onClick={onClose} className="modal-close-btn p-3 hover:bg-slate-100 rounded-full flex-shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-6">
              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
              )}

              <form onSubmit={handleCreateStaff} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-tusur-green" /> Добавить сотрудника
                </h3>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="email"
                    value={newStaffEmail}
                    onChange={(e) => setNewStaffEmail(e.target.value)}
                    className="flex-1 min-w-0 px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    placeholder="email сотрудника"
                    required
                  />
                  <input
                    type="text"
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    className="flex-1 min-w-0 px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    placeholder="фамилия и имя (необязательно)"
                  />
                  <input
                    type="text"
                    value={newStaffPassword}
                    onChange={(e) => setNewStaffPassword(e.target.value)}
                    className="flex-1 min-w-0 px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    placeholder="временный пароль (6+)"
                    required
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 bg-tusur-green hover:bg-tusur-green/90 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-all disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
                    Создать
                  </button>
                </div>
                <p className="text-xs text-slate-500">
                  Аккаунт создаётся сразу с ролью сотрудника. Передайте логин и временный пароль лично.
                </p>
              </form>

              <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-3">
                  Зарегистрированные пользователи {usersLoading && <Loader2 className="inline w-3 h-3 animate-spin ml-1" />}
                </h3>
                <div className="users-table-wrapper border border-slate-200 rounded-xl overflow-hidden">
                  <table className="users-table w-full text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="text-left px-4 py-3 font-semibold">Пользователь</th>
                        <th className="text-left px-4 py-3 font-semibold">Роль</th>
                        <th className="text-right px-4 py-3 font-semibold">Изменить</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map(u => {
                        const isSelf = session && u.id === session.user.id;
                        const locked = u.role === 'admin' || isSelf;
                        return (
                          <tr key={u.id} className="border-t border-slate-100">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-tusur-lightBlue/20 text-tusur-blue text-xs font-bold flex items-center justify-center flex-shrink-0">
                                  {getInitials(u.full_name, u.email)}
                                </span>
                                <div className="min-w-0">
                                  {u.full_name && <p className="text-slate-800 truncate">{u.full_name}</p>}
                                  <p className="text-xs text-slate-500 truncate">
                                    {u.email}{isSelf && ' (вы)'}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`text-xs font-bold px-2.5 py-1 rounded-lg whitespace-nowrap ${
                                u.role === 'admin' ? 'bg-tusur-green/10 text-tusur-green'
                                  : u.role === 'staff' ? 'bg-tusur-purple/10 text-tusur-purple'
                                    : 'bg-tusur-lightBlue/20 text-tusur-blue'
                              }`}>
                                {ROLE_LABELS[u.role] || u.role}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <select
                                value={u.role}
                                disabled={locked}
                                onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                              >
                                <option value="student">Студент</option>
                                <option value="staff">Сотрудник</option>
                                {u.role === 'admin' && <option value="admin">Администратор</option>}
                              </select>
                            </td>
                          </tr>
                        );
                      })}
                      {users.length === 0 && !usersLoading && (
                        <tr><td colSpan={3} className="px-4 py-6 text-center text-slate-400">Пользователей пока нет</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Роль администратора назначается только через SQL в Supabase — из интерфейса её нельзя выдать или снять.
                </p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}