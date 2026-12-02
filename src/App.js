import { useState, useEffect } from 'react';
import { LogIn } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import InternshipPlatform from './components/InternshipPlatform';
import ResumeBuilder from './components/ResumeBuilder';
import LoadingScreen from './components/LoadingScreen';
import AuthModal from './components/AuthModal';
import AdminPanel from './components/AdminPanel';
import AccountMenu from './components/AccountMenu';

function Shell() {
  const [isLoading, setIsLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('dashboard');
  const [showAuth, setShowAuth] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const { session, authReady } = useAuth();

  useEffect(() => {
    document.body.style.overflow = isLoading ? 'hidden' : 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [isLoading]);

  if (isLoading) {
    return <LoadingScreen onComplete={() => setIsLoading(false)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans">
      {/* === Единая навигационная панель (адаптивная) === */}
      <header className="bg-tusur-blue text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8">
          <div className="flex items-center h-14 sm:h-16 lg:h-20 gap-1 sm:gap-2 lg:gap-4">

            {/* Логотип слева — не сжимается, уменьшается на мобильных */}
            <a
              href="https://tusur.ru"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 min-w-0"
              aria-label="Сайт ТУСУР"
            >
              <img
                src="/logo.svg"
                alt="ТУСУР"
                className="h-7 sm:h-9 lg:h-12 w-auto max-w-[110px] sm:max-w-[140px] lg:max-w-none"
              />
            </a>

            {/* Пустой spacer — прижимает навигацию к центру на больших экранах */}
            <div className="flex-1 hidden md:block" />

            {/* Навигация по центру — на мобильных компактная (только иконки) */}
            <nav className="flex items-center gap-0.5 sm:gap-1 lg:gap-2 bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-0.5 sm:p-1 flex-shrink-0">
              <button
                onClick={() => setActiveSection('dashboard')}
                className={`px-2 sm:px-3 lg:px-5 py-1.5 sm:py-2 lg:py-2.5 rounded-md sm:rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-1 sm:gap-2 ${
                  activeSection === 'dashboard'
                    ? 'bg-white text-tusur-blue shadow-md'
                    : 'text-white hover:bg-white/20'
                }`}
                aria-label="Дашборд практик"
                title="Дашборд практик"
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span className="hidden md:inline whitespace-nowrap">Дашборд практик</span>
              </button>
              <button
                onClick={() => setActiveSection('resume')}
                className={`px-2 sm:px-3 lg:px-5 py-1.5 sm:py-2 lg:py-2.5 rounded-md sm:rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-1 sm:gap-2 ${
                  activeSection === 'resume'
                    ? 'bg-white text-tusur-blue shadow-md'
                    : 'text-white hover:bg-white/20'
                }`}
                aria-label="Создание резюме"
                title="Создание резюме"
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span className="hidden md:inline whitespace-nowrap">Создание резюме</span>
              </button>
            </nav>

            {/* Пустой spacer справа — выравнивает по центру на больших экранах */}
            <div className="flex-1 hidden md:block" />

            {/* Авторизация справа — не сжимается */}
            <div className="flex-shrink-0 min-w-0 flex justify-end">
              {!authReady ? (
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/20 animate-pulse" />
              ) : session ? (
                <AccountMenu onOpenAdmin={() => setShowAdmin(true)} />
              ) : (
                <button
                  onClick={() => setShowAuth(true)}
                  className="inline-flex items-center gap-1.5 sm:gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs sm:text-sm font-semibold px-2 sm:px-4 py-1.5 sm:py-2 lg:py-2.5 rounded-lg sm:rounded-xl transition-all duration-200"
                  aria-label="Войти"
                  title="Войти"
                >
                  <LogIn className="w-4 h-4 flex-shrink-0" />
                  <span className="hidden sm:inline whitespace-nowrap">Войти</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow">
        {activeSection === 'dashboard' ? <InternshipPlatform /> : <ResumeBuilder />}
      </main>

      <footer className="bg-tusur-blue text-white py-8 sm:py-10 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <img src="/logo.svg" alt="ТУСУР" className="h-8 sm:h-10 w-auto" />
              <span className="text-xs sm:text-sm font-sans opacity-90 text-center md:text-left">
                © 2026 Томский государственный университет систем управления и радиоэлектроники
              </span>
            </div>
            <div className="flex gap-6 md:gap-8 text-xs sm:text-sm font-sans flex-wrap justify-center">
              <a href="https://tusur.ru" className="hover:text-tusur-lightBlue transition-colors flex items-center gap-2">
                <span>Сайт университета</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                </svg>
              </a>
              <a href="https://engineers.tusur.ru" className="hover:text-tusur-lightBlue transition-colors flex items-center gap-2">
                <span>ПИШ ТУСУР</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>

      <AuthModal open={showAuth} onClose={() => setShowAuth(false)} />
      <AdminPanel open={showAdmin} onClose={() => setShowAdmin(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}