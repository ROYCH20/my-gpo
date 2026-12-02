import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2, Search, ChevronDown, X, Layers, Target, Briefcase,
  GraduationCap, FileText, Plus, Edit2, Trash2, Save,
  User, Shield, ShieldCheck, Users, LogIn, LogOut, UserPlus,
  Loader2, RefreshCw, Database, AlertTriangle
} from 'lucide-react';
import {
  fetchPractices, createPractice, updatePractice,
  deletePractice, subscribeToPractices
} from '../services/practiceService';
import {
  getSession, onAuthChange, signIn, signUpStudent, signOut,
  fetchUserRole, fetchAllUsers, setUserRole, createStaffUser
} from '../services/authService';

const getPreparation = (sheet = '') => {
  if (sheet.startsWith('01')) return 'Инноватика';
  if (sheet.startsWith('02')) return 'Информатика и вычислительная техника';
  if (sheet.startsWith('03')) return 'Мехатроника и робототехника';
  if (sheet.startsWith('05')) return 'Управление качеством';
  return 'Не определено';
};

const ALL_PREPARATION = 'Все направления';
const ALL_GROUP = 'Все группы';
const ALL_COMPANY = 'Все места практики';
const ALL_DIRECTION = 'Все направления практики';

const ROLE_LABELS = { student: 'Студент', staff: 'Сотрудник', admin: 'Администратор' };

const sortWithAllFirst = (a, b, allValue) => {
  if (a === allValue) return -1;
  if (b === allValue) return 1;
  return a.localeCompare(b, 'ru');
};

const barColors = ['bg-tusur-blue', 'bg-tusur-purple', 'bg-tusur-green', 'bg-blue-500', 'bg-indigo-500'];

const applyFiltersExcept = (items, { preparation, group, company, direction }, exclude) =>
  items.filter(p => {
    if (exclude !== 'preparation' && preparation !== ALL_PREPARATION && p.preparation !== preparation) return false;
    if (exclude !== 'group' && group !== ALL_GROUP && p.sheet !== group) return false;
    if (exclude !== 'company' && company !== ALL_COMPANY && p.company !== company) return false;
    if (exclude !== 'direction' && direction !== ALL_DIRECTION && p.direction !== direction) return false;
    return true;
  });

const EMPTY_FORM = { sheet: '', topic: '', company: '', direction: '' };

export default function InternshipPlatform() {
  const [practices, setPractices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // === Авторизация ===
  const [authReady, setAuthReady] = useState(false);
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('student');

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');

  // === Админ-панель ===
  const [showAdmin, setShowAdmin] = useState(false);
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');

  // === Фильтры ===
  const [selectedPreparation, setSelectedPreparation] = useState(ALL_PREPARATION);
  const [selectedGroup, setSelectedGroup] = useState(ALL_GROUP);
  const [selectedCompany, setSelectedCompany] = useState(ALL_COMPANY);
  const [selectedDirection, setSelectedDirection] = useState(ALL_DIRECTION);
  const [searchQuery, setSearchQuery] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);

  const isStaff = role === 'staff' || role === 'admin';
  const isAdmin = role === 'admin';

  // === Сессия и роль ===
  useEffect(() => {
    let mounted = true;
    getSession().then(({ data }) => {
      if (mounted) setSession(data.session);
    }).finally(() => {
      if (mounted) setAuthReady(true);
    });
    const unsubscribe = onAuthChange((s) => setSession(s));
    return () => { mounted = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!session) { setRole('student'); return; }
    let mounted = true;
    fetchUserRole(session.user.id)
      .then(r => { if (mounted) setRole(r); })
      .catch(() => { if (mounted) setRole('student'); });
    return () => { mounted = false; };
  }, [session]);

  // === Данные ===
  const reload = useCallback(async () => {
    try {
      const data = await fetchPractices();
      setPractices(data);
      setError('');
    } catch (e) {
      console.error(e);
      setError('Не удалось загрузить данные из базы. Проверьте подключение к сети.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => subscribeToPractices(reload), [reload]);

  // === Auth-обработчики ===
  const openAuthModal = (mode = 'login') => {
    setAuthMode(mode);
    setAuthError('');
    setAuthNotice('');
    setShowAuthModal(true);
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    if (!authEmail.trim() || !authPassword) {
      setAuthError('Введите email и пароль.');
      return;
    }
    try {
      setAuthBusy(true);
      if (authMode === 'login') {
        await signIn(authEmail.trim(), authPassword);
        setShowAuthModal(false);
        setAuthPassword('');
      } else {
        const s = await signUpStudent(authEmail.trim(), authPassword);
        if (s) {
          setShowAuthModal(false);
        } else {
          setAuthNotice('Аккаунт создан. Подтвердите email и войдите.');
          setAuthMode('login');
        }
        setAuthPassword('');
      }
    } catch (err) {
      setAuthError(err.message === 'Invalid login credentials'
        ? 'Неверный email или пароль.'
        : (err.message || 'Ошибка авторизации.'));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    setShowAdmin(false);
  };

  // === Админ-панель ===
  const loadUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      setAdminError('');
      const data = await fetchAllUsers();
      setUsers(data);
    } catch (e) {
      setAdminError('Не удалось загрузить список пользователей: ' + (e.message || ''));
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const openAdmin = () => {
    if (!isAdmin) return;
    setShowAdmin(true);
    loadUsers();
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      setAdminError('');
      await setUserRole(userId, newRole);
      await loadUsers();
    } catch (e) {
      setAdminError('Не удалось изменить роль: ' + (e.message || ''));
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    if (!newStaffEmail.trim() || newStaffPassword.length < 6) {
      setAdminError('Email обязателен, пароль — минимум 6 символов.');
      return;
    }
    try {
      setSaving(true);
      setAdminError('');
      await createStaffUser(newStaffEmail.trim(), newStaffPassword);
      setNewStaffEmail('');
      setNewStaffPassword('');
      await loadUsers();
    } catch (err) {
      setAdminError('Не удалось создать сотрудника: ' + (err.message || ''));
    } finally {
      setSaving(false);
    }
  };

  // === Фильтры (синхронные) ===
  const enrichedPractices = useMemo(
    () => practices.map(p => ({ ...p, preparation: getPreparation(p.sheet) })),
    [practices]
  );

  const availablePreparations = useMemo(() => {
    const f = applyFiltersExcept(enrichedPractices,
      { preparation: selectedPreparation, group: selectedGroup, company: selectedCompany, direction: selectedDirection },
      'preparation');
    return [ALL_PREPARATION, ...new Set(f.map(p => p.preparation))].sort((a, b) => sortWithAllFirst(a, b, ALL_PREPARATION));
  }, [selectedGroup, selectedCompany, selectedDirection, enrichedPractices]);

  const availableGroups = useMemo(() => {
    const f = applyFiltersExcept(enrichedPractices,
      { preparation: selectedPreparation, group: selectedGroup, company: selectedCompany, direction: selectedDirection },
      'group');
    return [ALL_GROUP, ...new Set(f.map(p => p.sheet))].sort((a, b) => sortWithAllFirst(a, b, ALL_GROUP));
  }, [selectedPreparation, selectedCompany, selectedDirection, enrichedPractices]);

  const availableCompanies = useMemo(() => {
    const f = applyFiltersExcept(enrichedPractices,
      { preparation: selectedPreparation, group: selectedGroup, company: selectedCompany, direction: selectedDirection },
      'company');
    return [ALL_COMPANY, ...new Set(f.map(p => p.company))].sort((a, b) => sortWithAllFirst(a, b, ALL_COMPANY));
  }, [selectedPreparation, selectedGroup, selectedDirection, enrichedPractices]);

  const availableDirections = useMemo(() => {
    const f = applyFiltersExcept(enrichedPractices,
      { preparation: selectedPreparation, group: selectedGroup, company: selectedCompany, direction: selectedDirection },
      'direction');
    return [ALL_DIRECTION, ...new Set(f.map(p => p.direction))].sort((a, b) => sortWithAllFirst(a, b, ALL_DIRECTION));
  }, [selectedPreparation, selectedGroup, selectedCompany, enrichedPractices]);

  useEffect(() => {
    if (!availablePreparations.includes(selectedPreparation)) setSelectedPreparation(ALL_PREPARATION);
  }, [availablePreparations, selectedPreparation]);
  useEffect(() => {
    if (!availableGroups.includes(selectedGroup)) setSelectedGroup(ALL_GROUP);
  }, [availableGroups, selectedGroup]);
  useEffect(() => {
    if (!availableCompanies.includes(selectedCompany)) setSelectedCompany(ALL_COMPANY);
  }, [availableCompanies, selectedCompany]);
  useEffect(() => {
    if (!availableDirections.includes(selectedDirection)) setSelectedDirection(ALL_DIRECTION);
  }, [availableDirections, selectedDirection]);

  const filteredPractices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedPractices.filter(p => {
      const matchPreparation = selectedPreparation === ALL_PREPARATION || p.preparation === selectedPreparation;
      const matchGroup = selectedGroup === ALL_GROUP || p.sheet === selectedGroup;
      const matchCompany = selectedCompany === ALL_COMPANY || p.company === selectedCompany;
      const matchDirection = selectedDirection === ALL_DIRECTION || p.direction === selectedDirection;
      const matchSearch = q === '' || p.topic.toLowerCase().includes(q) || p.company.toLowerCase().includes(q);
      return matchPreparation && matchGroup && matchCompany && matchDirection && matchSearch;
    });
  }, [enrichedPractices, selectedPreparation, selectedGroup, selectedCompany, selectedDirection, searchQuery]);

  const stats = useMemo(() => {
    const total = filteredPractices.length;
    const companies = new Set(filteredPractices.map(p => p.company)).size;
    const groups = new Set(filteredPractices.map(p => p.sheet)).size;
    const counts = {};
    filteredPractices.forEach(p => { counts[p.direction] = (counts[p.direction] || 0) + 1; });
    const topDirections = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([name, count]) => ({ name, count }));
    return { total, companies, groups, topDirections };
  }, [filteredPractices]);

  const isFiltered =
    selectedPreparation !== ALL_PREPARATION ||
    selectedGroup !== ALL_GROUP ||
    selectedCompany !== ALL_COMPANY ||
    selectedDirection !== ALL_DIRECTION ||
    searchQuery !== '';

  const handleReset = () => {
    setSelectedPreparation(ALL_PREPARATION);
    setSelectedGroup(ALL_GROUP);
    setSelectedCompany(ALL_COMPANY);
    setSelectedDirection(ALL_DIRECTION);
    setSearchQuery('');
  };

  // === CRUD практик ===
  const openCreateForm = () => {
    if (!isStaff) return;
    setEditingId(null);
    setFormData(EMPTY_FORM);
    setShowForm(true);
  };

  const openEditForm = (p) => {
    if (!isStaff) return;
    setEditingId(p.id);
    setFormData({ sheet: p.sheet, topic: p.topic, company: p.company, direction: p.direction });
    setShowForm(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!isStaff) return;
    const payload = {
      sheet: formData.sheet.trim(),
      topic: formData.topic.trim(),
      company: formData.company.trim(),
      direction: formData.direction.trim(),
    };
    if (!payload.sheet || !payload.topic || !payload.company || !payload.direction) {
      setError('Заполните все поля формы.');
      return;
    }
    try {
      setSaving(true);
      if (editingId) await updatePractice(editingId, payload);
      else await createPractice(payload);
      setShowForm(false);
      setFormData(EMPTY_FORM);
      await reload();
    } catch (err) {
      console.error(err);
      setError('Не удалось сохранить: ' + (err.message || 'недостаточно прав или ошибка базы'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!isStaff) return;
    if (!window.confirm('Удалить эту практику? Действие применится для всех пользователей.')) return;
    try {
      setSaving(true);
      await deletePractice(id);
      await reload();
    } catch (err) {
      console.error(err);
      setError('Не удалось удалить: ' + (err.message || 'недостаточно прав или ошибка базы'));
    } finally {
      setSaving(false);
    }
  };

  if (loading || !authReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 w-full text-center">
        <Loader2 className="w-10 h-10 text-tusur-blue animate-spin mx-auto mb-4" />
        <p className="text-slate-500">Загрузка данных…</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
      {/* === Верхний правый угол: вход / аккаунт === */}
      <div className="flex justify-end mb-6">
        {session ? (
          <div className="flex flex-wrap items-center gap-3 bg-white border border-slate-200 rounded-2xl px-4 py-2.5 shadow-sm">
            <div className="flex items-center gap-2">
              {isAdmin
                ? <ShieldCheck className="w-5 h-5 text-tusur-green" />
                : isStaff
                  ? <Shield className="w-5 h-5 text-tusur-purple" />
                  : <User className="w-5 h-5 text-tusur-blue" />}
              <span className="text-sm font-semibold text-slate-800">{session.user.email}</span>
              <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                isAdmin ? 'bg-tusur-green/10 text-tusur-green'
                  : isStaff ? 'bg-tusur-purple/10 text-tusur-purple'
                    : 'bg-tusur-lightBlue/20 text-tusur-blue'
              }`}>
                {ROLE_LABELS[role]}
              </span>
            </div>
            {isAdmin && (
              <button
                onClick={openAdmin}
                className="inline-flex items-center gap-2 bg-tusur-purple hover:bg-tusur-purple/90 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-sm hover:shadow-md"
              >
                <Users className="w-4 h-4" /> Сотрудники
              </button>
            )}
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-sm hover:shadow-md"
            >
              <LogOut className="w-4 h-4" /> Выйти
            </button>
          </div>
        ) : (
          <button
            onClick={() => openAuthModal('login')}
            className="inline-flex items-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md"
          >
            <LogIn className="w-4 h-4" /> Войти
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-xl">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-red-700 flex-1">{error}</p>
          <button onClick={reload} className="text-red-700 hover:text-red-900" title="Повторить">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button onClick={() => setError('')} className="text-red-700 hover:text-red-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="mb-8 text-center">
        <h2 className="text-3xl md:text-4xl font-bold text-tusur-blue tracking-tight mb-4">Дашборд практик ТУСУР</h2>
        <p className="text-slate-500 max-w-2xl mx-auto">
          Данные хранятся в облачной базе и обновляются на всех устройствах в реальном времени.
        </p>
      </div>

      {/* === Панель фильтров === */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8 lg:sticky lg:top-24 lg:z-30">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch mb-4">
          <div className="flex-1 flex flex-col">
            <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2 h-6">
              <GraduationCap className="text-tusur-purple w-4 h-4 flex-shrink-0" />
              Направление подготовки
            </label>
            <div className="relative flex-1 flex items-center">
              <select
                value={selectedPreparation}
                onChange={(e) => setSelectedPreparation(e.target.value)}
                className="w-full h-12 appearance-none bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl focus:ring-2 focus:ring-tusur-blue focus:border-tusur-blue px-4 pr-10 transition-all cursor-pointer"
              >
                {availablePreparations.map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2 h-6">
              <Layers className="text-tusur-purple w-4 h-4 flex-shrink-0" />
              Группа
            </label>
            <div className="relative flex-1 flex items-center">
              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value)}
                className="w-full h-12 appearance-none bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl focus:ring-2 focus:ring-tusur-blue focus:border-tusur-blue px-4 pr-10 transition-all cursor-pointer"
              >
                {availableGroups.map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2 h-6">
              <Building2 className="text-tusur-purple w-4 h-4 flex-shrink-0" />
              Место практики
            </label>
            <div className="relative flex-1 flex items-center">
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full h-12 appearance-none bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl focus:ring-2 focus:ring-tusur-blue focus:border-tusur-blue px-4 pr-10 transition-all cursor-pointer"
              >
                {availableCompanies.map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            </div>
          </div>

          <div className="flex-1 flex flex-col">
            <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2 h-6">
              <Briefcase className="text-tusur-purple w-4 h-4 flex-shrink-0" />
              Направление практики
            </label>
            <div className="relative flex-1 flex items-center">
              <select
                value={selectedDirection}
                onChange={(e) => setSelectedDirection(e.target.value)}
                className="w-full h-12 appearance-none bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl focus:ring-2 focus:ring-tusur-blue focus:border-tusur-blue px-4 pr-10 transition-all cursor-pointer"
              >
                {availableDirections.map(v => <option key={v} value={v}>{v}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            </div>
          </div>

          <div className="lg:w-64 flex flex-col">
            <label className="block text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2 h-6">
              <Search className="text-tusur-purple w-4 h-4 flex-shrink-0" />
              Тема практики
            </label>
            <div className="relative flex-1 flex items-center">
              <input
                type="text"
                placeholder="Поиск..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-12 bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl focus:ring-2 focus:ring-tusur-blue focus:border-tusur-blue px-4 pl-10 transition-all"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            </div>
          </div>
        </div>

        {isStaff && (
          <div className="flex justify-end">
            <button
              onClick={openCreateForm}
              disabled={saving}
              className="inline-flex items-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50"
            >
              <Plus className="w-4 h-4" /> Добавить практику
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <h3 className="text-lg font-semibold text-slate-900">
          Найдено практик: <span className="text-tusur-blue font-bold">{filteredPractices.length}</span>
        </h3>
        {isFiltered && (
          <button
            onClick={handleReset}
            className="text-sm text-tusur-purple hover:text-tusur-blue font-semibold flex items-center gap-1 transition-colors self-start sm:self-auto"
          >
            <X className="w-4 h-4" /> Сбросить фильтры
          </button>
        )}
      </div>

      <div className="flex flex-col lg:flex-row gap-8 items-start lg:pb-24">
        {/* Дашборд */}
        <aside className="w-full lg:w-80 flex flex-col gap-6 flex-shrink-0 lg:sticky lg:top-48 lg:z-20">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-all">
            <div className="p-3 bg-tusur-blue/10 rounded-xl mb-3"><Layers className="text-tusur-blue w-6 h-6" /></div>
            <p className="text-sm text-slate-500 font-medium">Всего практик</p>
            <p className="text-3xl font-bold text-slate-800 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-all">
            <div className="p-3 bg-tusur-purple/10 rounded-xl mb-3"><Building2 className="text-tusur-purple w-6 h-6" /></div>
            <p className="text-sm text-slate-500 font-medium">Предприятий-партнёров</p>
            <p className="text-3xl font-bold text-slate-800 mt-1">{stats.companies}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-all">
            <div className="p-3 bg-tusur-green/10 rounded-xl mb-3"><GraduationCap className="text-tusur-green w-6 h-6" /></div>
            <p className="text-sm text-slate-500 font-medium">Групп в выборке</p>
            <p className="text-3xl font-bold text-slate-800 mt-1">{stats.groups}</p>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <h4 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <Target className="text-tusur-green w-4 h-4" /> Топ направлений
            </h4>
            <div className="space-y-4">
              {stats.topDirections.map((dir, i) => {
                const pct = stats.total > 0 ? (dir.count / stats.total) * 100 : 0;
                return (
                  <div key={dir.name}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-slate-600 font-medium truncate pr-2" title={dir.name}>{dir.name}</span>
                      <span className="text-slate-800 font-bold flex-shrink-0">{dir.count}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.6, ease: 'easeOut', delay: i * 0.1 }}
                        className={`${barColors[i % barColors.length]} h-2.5 rounded-full`}
                      />
                    </div>
                  </div>
                );
              })}
              {stats.topDirections.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-4">Нет данных</p>
              )}
            </div>
          </div>
        </aside>

        {/* Карточки */}
        <div className="flex-1 w-full">
          <AnimatePresence mode="popLayout">
            {filteredPractices.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-6">
                {filteredPractices.map(practice => (
                  <motion.div
                    key={practice.id}
                    layout
                    initial={{ opacity: 0, y: 20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                    className="bg-white rounded-2xl border border-slate-200 hover:shadow-lg hover:border-tusur-blue/30 transition-all duration-300 flex flex-col overflow-hidden group"
                  >
                    <div className="p-6 flex-1 relative">
                      <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-20 transition-opacity">
                        <FileText className="w-24 h-24 text-tusur-blue" />
                      </div>
                      <div className="flex flex-wrap gap-2 mb-3 relative z-10">
                        <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-tusur-lightBlue/20 text-tusur-blue">{practice.sheet}</span>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-tusur-purple/10 text-tusur-purple">{practice.direction}</span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900 mb-3 line-clamp-2 leading-tight relative z-10">{practice.topic}</h3>
                      <div className="flex items-center gap-2 text-slate-600 relative z-10">
                        <Building2 className="w-4 h-4 flex-shrink-0 text-tusur-green" />
                        <span className="text-sm font-medium truncate">{practice.company}</span>
                      </div>
                    </div>
                    {isStaff && (
                      <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
                        <button
                          onClick={() => openEditForm(practice)}
                          className="inline-flex items-center gap-1 bg-white hover:bg-slate-100 text-tusur-purple border border-slate-200 text-xs font-semibold px-3 py-2 rounded-lg transition-all shadow-sm hover:shadow-md"
                        >
                          <Edit2 className="w-3 h-3" /> Редактировать
                        </button>
                        <button
                          onClick={() => handleDelete(practice.id)}
                          className="inline-flex items-center gap-1 bg-white hover:bg-red-50 text-red-600 border border-slate-200 text-xs font-semibold px-3 py-2 rounded-lg transition-all shadow-sm hover:shadow-md"
                        >
                          <Trash2 className="w-3 h-3" /> Удалить
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-300"
              >
                <div className="w-16 h-16 bg-tusur-lightBlue/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  {practices.length === 0 ? <Database className="w-8 h-8 text-tusur-blue" /> : <Search className="w-8 h-8 text-tusur-blue" />}
                </div>
                <h3 className="text-lg font-semibold text-slate-900 mb-2">
                  {practices.length === 0 ? 'База практик пуста' : 'Практики не найдены'}
                </h3>
                <p className="text-slate-500 max-w-md mx-auto mb-4">
                  {practices.length === 0
                    ? 'В базе пока нет записей.'
                    : 'Попробуйте изменить параметры фильтрации или сбросить фильтры.'}
                </p>
                {practices.length === 0 && isStaff && (
                  <button
                    onClick={openCreateForm}
                    disabled={saving}
                    className="inline-flex items-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" /> Добавить первую практику
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* === Модальное окно входа / регистрации === */}
      <AnimatePresence>
        {showAuthModal && !session && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowAuthModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">
                  {authMode === 'login' ? 'Вход в систему' : 'Регистрация'}
                </h2>
                <button onClick={() => setShowAuthModal(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6">
                <div className="flex p-1 bg-slate-100 rounded-xl mb-5">
                  {[
                    { id: 'login', label: 'Вход' },
                    { id: 'register', label: 'Регистрация' },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => { setAuthMode(tab.id); setAuthError(''); setAuthNotice(''); }}
                      className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all ${
                        authMode === tab.id ? 'bg-white text-tusur-blue shadow-sm' : 'text-slate-600 hover:text-tusur-blue'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {authError && (
                  <p className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{authError}</p>
                )}
                {authNotice && (
                  <p className="mb-4 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">{authNotice}</p>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                      placeholder="ivanov@tusur.ru"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-2">Пароль</label>
                    <input
                      type="password"
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                      placeholder="Минимум 6 символов"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full inline-flex items-center justify-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white font-semibold px-5 py-3 rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50"
                  >
                    {authBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                    {authMode === 'login' ? 'Войти' : 'Создать аккаунт'}
                  </button>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === Форма практики === */}
      <AnimatePresence>
        {showForm && isStaff && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-slate-200">
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId ? 'Редактировать практику' : 'Добавить новую практику'}
                </h2>
              </div>
              <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Группа</label>
                  <input
                    type="text"
                    value={formData.sheet}
                    onChange={(e) => setFormData(p => ({ ...p, sheet: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    placeholder="053-М" required
                  />
                  <p className="text-xs text-slate-500 mt-1">
                    Префикс задаёт направление подготовки: 01 — Инноватика, 02 — ИВТ, 03 — Мехатроника, 05 — Управление качеством
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Тема практики</label>
                  <textarea
                    value={formData.topic}
                    onChange={(e) => setFormData(p => ({ ...p, topic: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    rows="3" placeholder="Введите тему практики" required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Место практики</label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData(p => ({ ...p, company: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    placeholder="ООО 'Пример'" required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">Направление практики</label>
                  <input
                    type="text"
                    value={formData.direction}
                    onChange={(e) => setFormData(p => ({ ...p, direction: e.target.value }))}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                    placeholder="Разработка, Аудит, Анализ..." required
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button type="button" onClick={() => setShowForm(false)}
                    className="px-5 py-2.5 text-slate-600 hover:text-slate-800 font-semibold transition-colors">
                    Отмена
                  </button>
                  <button type="submit" disabled={saving}
                    className="inline-flex items-center gap-2 bg-tusur-blue hover:bg-tusur-blue/90 text-white font-semibold px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md disabled:opacity-50">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    {editingId ? 'Сохранить изменения' : 'Добавить практику'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* === Админ-панель === */}
      <AnimatePresence>
        {showAdmin && isAdmin && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowAdmin(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-tusur-purple" /> Управление пользователями
                </h2>
                <button onClick={() => setShowAdmin(false)} className="p-2 hover:bg-slate-100 rounded-full">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {adminError && (
                  <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{adminError}</p>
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
                      className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                      placeholder="email сотрудника"
                      required
                    />
                    <input
                      type="text"
                      value={newStaffPassword}
                      onChange={(e) => setNewStaffPassword(e.target.value)}
                      className="flex-1 px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-tusur-blue focus:border-transparent"
                      placeholder="временный пароль (6+ символов)"
                      required
                    />
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-2 bg-tusur-green hover:bg-tusur-green/90 text-white text-sm font-semibold px-4 py-2.5 rounded-lg transition-all disabled:opacity-50"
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
                  <div className="border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-slate-600">
                        <tr>
                          <th className="text-left px-4 py-3 font-semibold">Email</th>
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
                              <td className="px-4 py-3 text-slate-800">
                                {u.email}
                                {isSelf && <span className="ml-2 text-xs text-slate-400">(вы)</span>}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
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
    </div>
  );
}