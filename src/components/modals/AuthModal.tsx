import React, { useState } from 'react';
import { X, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { Logo } from '../common/Logo';
import { useI18n } from '../../i18n/I18nContext';
import { useStore } from '../../store/StoreContext';
import { useTheme } from '../../theme/ThemeContext';

export const AuthModal: React.FC = () => {
  const { t } = useI18n();
  const { isDark } = useTheme();
  const { isAuthModalOpen, setAuthModalOpen, loginWithApi, registerWithApi, apiStatus } = useStore();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await registerWithApi(name.trim(), email.trim(), password);
      } else {
        await loginWithApi(email.trim(), password);
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[1px]"
        onClick={() => !submitting && setAuthModalOpen(false)}
      />
      <div className="relative z-10 w-full max-w-sm bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-in">
        <div className="p-5 pb-3 flex items-center justify-between border-b border-slate-100">
          <Logo variant={isDark ? 'light' : 'dark'} size="sm" />
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                apiStatus === 'online'
                  ? 'bg-emerald-50 text-[#067D62] border border-emerald-200'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  apiStatus === 'online' ? 'bg-emerald-500' : 'bg-slate-400'
                }`}
              />
              {apiStatus === 'online' ? 'JWT' : 'OFFLINE'}
            </span>
            <button
              onClick={() => setAuthModalOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-sm">
          <h2 className="text-lg font-extrabold text-[#0F1111]">
            {mode === 'signin' ? t('signInTitle') : t('createAccountTitle')}
          </h2>

          {error && (
            <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-bold mb-1">{t('name')}</label>
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Layla Hassan"
                className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-[#FF9900]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">{t('email')}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:ring-2 focus:ring-[#FF9900]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold">{t('password')}</label>
              {mode === 'signup' && (
                <span className="text-[10px] text-slate-400">{t('passwordMinHint')}</span>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-md border border-slate-300 px-3 py-2 pe-10 outline-none focus:ring-2 focus:ring-[#FF9900]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-full bg-[#FFD814] hover:bg-[#F7CA00] disabled:opacity-70 text-sm font-bold text-[#0F1111] shadow-xs flex items-center justify-center gap-2 transition"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting
              ? mode === 'signin'
                ? t('signingIn')
                : t('creatingAccount')
              : mode === 'signin'
              ? t('signIn')
              : t('createAccount')}
          </button>

          <div className="pt-2 border-t border-slate-200 text-center text-xs">
            {mode === 'signin' ? (
              <span>
                {t('newToMySouk')}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                  }}
                  className="text-[#007185] font-bold hover:underline"
                >
                  {t('createAccount')}
                </button>
              </span>
            ) : (
              <span>
                {t('alreadyHaveAccount')}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setError('');
                  }}
                  className="text-[#007185] font-bold hover:underline"
                >
                  {t('signIn')}
                </button>
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
