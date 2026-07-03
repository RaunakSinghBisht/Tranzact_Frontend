import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const [activeTab, setActiveTab] = useState('login');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await login(loginEmail, loginPassword);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await register(regName, regEmail, regPassword);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="bg-surface-container-low min-h-screen flex items-center justify-center p-4">
      {/* Ambient background gradients */}
      <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden opacity-30">
        <div className="w-[800px] h-[800px] rounded-full bg-gradient-to-tr from-secondary-fixed-dim/20 to-transparent blur-3xl absolute top-[-20%] right-[-10%]" />
        <div className="w-[600px] h-[600px] rounded-full bg-gradient-to-bl from-primary-fixed/20 to-transparent blur-3xl absolute bottom-[-10%] left-[-10%]" />
      </div>

      <main className="w-full max-w-md relative z-10 animate-fade-in">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <h1 className="text-headline-xl text-primary tracking-tight">Tranzact</h1>
          <p className="text-label-md text-on-surface-variant uppercase tracking-widest mt-2">
            Ledger System
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-surface-container-lowest rounded-xl ambient-shadow border border-surface-variant overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-surface-variant">
            <button
              className={`flex-1 py-4 text-label-md tab-btn transition-colors ${
                activeTab === 'login'
                  ? 'text-primary active'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
              onClick={() => { setActiveTab('login'); setError(''); }}
            >
              Login
            </button>
            <button
              className={`flex-1 py-4 text-label-md tab-btn transition-colors ${
                activeTab === 'register'
                  ? 'text-primary active'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
              onClick={() => { setActiveTab('register'); setError(''); }}
            >
              Register
            </button>
          </div>

          <div className="p-8">
            {/* Error Message */}
            {error && (
              <div className="mb-4 p-3 rounded-lg bg-danger-red/10 border border-danger-red/20 text-danger-red text-body-sm flex items-center gap-2 animate-fade-in">
                <span className="material-symbols-outlined text-[18px]">error</span>
                <span>{error}</span>
              </div>
            )}

            {/* Login Form */}
            {activeTab === 'login' && (
              <form className="space-y-4" onSubmit={handleLogin}>
                <div>
                  <label className="block text-label-sm text-on-surface-variant mb-1" htmlFor="login-email">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                      mail
                    </span>
                    <input
                      id="login-email"
                      type="email"
                      placeholder="name@company.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-2 bg-surface-container-lowest border border-border-slate rounded-lg focus:ring-1 focus:ring-secondary focus:border-secondary text-body-md text-primary transition-all outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-label-sm text-on-surface-variant" htmlFor="login-password">
                      Password
                    </label>
                  </div>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                      lock
                    </span>
                    <input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-2 bg-surface-container-lowest border border-border-slate rounded-lg focus:ring-1 focus:ring-secondary focus:border-secondary text-body-md text-primary transition-all outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 mt-4 bg-secondary text-on-secondary text-label-md rounded-lg hover:bg-on-secondary-container transition-all flex items-center justify-center gap-2 ambient-shadow disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="material-symbols-outlined text-[18px] loading-spinner">progress_activity</span>
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Access Ledger</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Register Form */}
            {activeTab === 'register' && (
              <form className="space-y-4" onSubmit={handleRegister}>
                <div>
                  <label className="block text-label-sm text-on-surface-variant mb-1" htmlFor="reg-name">
                    Full Name
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                      person
                    </span>
                    <input
                      id="reg-name"
                      type="text"
                      placeholder="Jane Doe"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-2 bg-surface-container-lowest border border-border-slate rounded-lg focus:ring-1 focus:ring-secondary focus:border-secondary text-body-md text-primary transition-all outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-label-sm text-on-surface-variant mb-1" htmlFor="reg-email">
                    Professional Email
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                      domain
                    </span>
                    <input
                      id="reg-email"
                      type="email"
                      placeholder="jane@enterprise.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-2 bg-surface-container-lowest border border-border-slate rounded-lg focus:ring-1 focus:ring-secondary focus:border-secondary text-body-md text-primary transition-all outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-label-sm text-on-surface-variant mb-1" htmlFor="reg-password">
                    Secure Password
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                      lock
                    </span>
                    <input
                      id="reg-password"
                      type="password"
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-2 bg-surface-container-lowest border border-border-slate rounded-lg focus:ring-1 focus:ring-secondary focus:border-secondary text-body-md text-primary transition-all outline-none"
                    />
                  </div>
                  <p className="text-body-sm text-text-muted mt-1 text-xs">
                    Must be at least 12 characters with symbols.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 mt-4 bg-secondary text-on-secondary text-label-md rounded-lg hover:bg-on-secondary-container transition-all flex items-center justify-center gap-2 ambient-shadow disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <span className="material-symbols-outlined text-[18px] loading-spinner">progress_activity</span>
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Account</span>
                      <span className="material-symbols-outlined text-[18px]">add_circle</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Security Footer */}
          <div className="bg-surface-container-low py-4 px-6 flex items-center justify-center gap-2 border-t border-surface-variant">
            <span
              className="material-symbols-outlined text-success-green text-[18px] fill"
            >
              shield
            </span>
            <span className="text-label-sm text-on-surface-variant">
              Enterprise-grade encryption enabled
            </span>
          </div>
        </div>

        {/* Terms footer */}
        <div className="text-center mt-8">
          <p className="text-body-sm text-outline text-xs">
            By proceeding, you agree to the{' '}
            <a className="underline hover:text-primary transition-colors" href="#">
              Terms of Service
            </a>{' '}
            &amp;{' '}
            <a className="underline hover:text-primary transition-colors" href="#">
              Privacy Policy
            </a>
          </p>
        </div>
      </main>
    </div>
  );
}
