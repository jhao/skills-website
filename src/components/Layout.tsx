import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { loginWithGoogle, logout } from '../firebase';
import { Code2, LogIn, LogOut, PlusCircle, Settings, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Layout() {
  const { user, isAdmin } = useAuth();
  const { t, i18n } = useTranslation();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link to="/" className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 transition-colors">
              <Code2 className="w-8 h-8" />
              <span className="font-bold text-xl tracking-tight">{t('app_name')}</span>
            </Link>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 text-slate-500">
                <Globe className="w-4 h-4" />
                <select 
                  value={i18n.language} 
                  onChange={(e) => i18n.changeLanguage(e.target.value)}
                  className="bg-transparent border-none text-sm outline-none cursor-pointer hover:text-slate-900"
                >
                  <option value="zh">中文</option>
                  <option value="en">English</option>
                  <option value="ja">日本語</option>
                </select>
              </div>

              {isAdmin && (
                <>
                  <Link to="/create" className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">
                    <PlusCircle className="w-4 h-4" />
                    <span>{t('create_skill')}</span>
                  </Link>
                  <Link to="/admin" className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-indigo-600 transition-colors">
                    <Settings className="w-4 h-4" />
                    <span>{t('admin')}</span>
                  </Link>
                </>
              )}
              
              {user ? (
                <div className="flex items-center gap-4 ml-4 pl-4 border-l border-slate-200">
                  <div className="flex items-center gap-2">
                    <img src={user.photoURL || ''} alt="Profile" className="w-8 h-8 rounded-full" referrerPolicy="no-referrer" />
                    <span className="text-sm font-medium hidden sm:block">{user.displayName}</span>
                  </div>
                  <button onClick={logout} className="p-2 text-slate-400 hover:text-slate-600 transition-colors rounded-full hover:bg-slate-100" title={t('logout')}>
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={loginWithGoogle}
                  className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t('owner_login')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
      
      <footer className="bg-white border-t border-slate-200 py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-slate-500 text-sm">
          &copy; {new Date().getFullYear()} {t('footer')}
        </div>
      </footer>
    </div>
  );
}
