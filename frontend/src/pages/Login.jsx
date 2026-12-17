import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock, Mail, AlertCircle, Eye, EyeOff, ChevronDown,
  FlaskConical, Loader2, UserRound,
} from 'lucide-react';
import emsiLogo from '../assets/emsi-logo-login.png';
import apiClient, { isBackendUnavailable, startDemoSession } from '../services/apiClient';
import { demoUsers } from '../services/demoData';
import { homeForRole } from '../services/routes';

const userTypes = [
  { role: 'student', label: 'Étudiant' },
  { role: 'professor', label: 'Enseignant' },
  { role: 'admin', label: 'Administration' },
];

const Login = () => {
  const [userType, setUserType] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [backendDown, setBackendDown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setBackendDown(false);
    setLoading(true);
    try {
      const response = await apiClient.post('/api/auth/login', {
        email: email.trim(),
        password,
        userType,
      });
      const payload = response.data || {};
      const user = payload.data || payload.user;
      if (!payload.success || !user) {
        setError(payload.message || 'Identifiants incorrects. Veuillez réessayer.');
        return;
      }
      localStorage.removeItem('demo');
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('token', payload.token || 'session');
      const role = user.role || 'student';
      localStorage.setItem('role', role);
      // Admins were previously sent to the student dashboard by mistake.
      navigate(homeForRole(role), { replace: true });
    } catch (err) {
      if (isBackendUnavailable(err)) {
        setBackendDown(true);
        setError('Le serveur est injoignable pour le moment. Vous pouvez explorer le portail en mode démo ci-dessous.');
      } else {
        setError(err.response?.data?.message || 'Identifiants incorrects. Veuillez réessayer.');
      }
    } finally {
      setLoading(false);
    }
  };

  const enterDemo = () => {
    startDemoSession(userType, demoUsers[userType]);
    navigate(homeForRole(userType), { replace: true });
  };

  // Real EMSI login field: light gray-green fill, dark-gray underline.
  const fieldClass =
    'w-full rounded-t-lg rounded-b-none border-0 border-b-2 border-[#575756] bg-[#EEF2EE] py-2.5 pl-11 pr-4 text-[15px] text-[#1A1A1A] sm:py-3 ' +
    'placeholder:text-[#575756]/70 outline-none transition ' +
    'focus:border-[#22A86E] focus:bg-[#E8F3EA] focus:ring-0';

  return (
    <main className="flex h-dvh items-center justify-center overflow-hidden bg-[#FAFAF9] px-4 py-4">
      <div className="w-full max-w-[430px] animate-fade-in">
        {/* Centered rounded card, EMSI student-login style */}
        <section className="overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-[0_18px_45px_-24px_rgba(0,0,0,0.28)]">
          <div className="px-6 pb-6 pt-6 sm:px-10 sm:pb-8 sm:pt-8 [@media(max-height:720px)]:pb-5 [@media(max-height:720px)]:pt-4">
            {/* Logo area */}
            <div className="flex justify-center">
              <img
                src={emsiLogo}
                alt="EMSI — École Marocaine des Sciences de l’Ingénieur"
                className="h-12 w-auto object-contain sm:h-16 [@media(max-height:720px)]:h-10"
              />
            </div>

            <h1 className="mt-4 text-center text-[28px] font-bold leading-tight text-[#1A1A1A] sm:mt-6 [@media(max-height:720px)]:mt-2">
              Connexion
            </h1>
            <p className="mt-1.5 text-center text-sm text-[#575756]">
              Portail Étudiant — EMSI
            </p>

            {error && (
              <div
                role="alert"
                className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-5 space-y-4 sm:mt-7 sm:space-y-5 [@media(max-height:720px)]:mt-4 [@media(max-height:720px)]:space-y-3">
              {/* User type dropdown */}
              <div>
                <label
                  htmlFor="login-user-type"
                  className="mb-1.5 block text-sm font-semibold text-[#575756]"
                >
                  Type d’utilisateur
                </label>
                <div className="relative">
                  <UserRound
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#575756]/70"
                    size={18}
                    aria-hidden
                  />
                  <select
                    id="login-user-type"
                    value={userType}
                    onChange={(e) => setUserType(e.target.value)}
                    className={`${fieldClass} appearance-none pr-11`}
                  >
                    {userTypes.map(({ role, label }) => (
                      <option key={role} value={role}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#575756]/70"
                    size={18}
                    aria-hidden
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-semibold text-[#575756]"
                >
                  Email
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#575756]/70"
                    size={18}
                    aria-hidden
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    className={fieldClass}
                    placeholder="prenom.nom@emsi.ma"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-semibold text-[#575756]"
                >
                  Mot de passe
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#575756]/70"
                    size={18}
                    aria-hidden
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    className={`${fieldClass} pr-11`}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#575756]/70 transition hover:text-[#22A86E]"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Full-width button */}
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white py-3.5 text-base font-bold text-[#1A1A1A] transition hover:border-[#22A86E] hover:bg-[#F0F7F1] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? <Loader2 size={19} className="animate-spin" aria-hidden /> : null}
                {loading ? 'Connexion…' : 'Se connecter'}
              </button>
            </form>

            {/* Clearly-labelled demo entry: fictional data, nothing is saved. */}
            <div className="mt-5 flex items-center gap-3 sm:mt-7 [@media(max-height:720px)]:mt-4" aria-hidden>
              <span className="h-px flex-1 bg-neutral-200" />
              <span className="text-xs font-medium uppercase tracking-wider text-[#575756]/70">ou</span>
              <span className="h-px flex-1 bg-neutral-200" />
            </div>
            <button
              type="button"
              onClick={enterDemo}
              className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-semibold transition active:scale-[0.99] sm:mt-5 ${
                backendDown
                  ? 'border-[#D73F16]/50 bg-[#FDECE7] text-[#1A1A1A]'
                  : 'border-neutral-300 bg-white text-[#575756] hover:border-[#22A86E] hover:text-[#22A86E]'
              }`}
            >
              <FlaskConical size={17} className="text-[#D73F16]" aria-hidden />
              Explorer en mode démo
            </button>
            <p className="mt-3 text-center text-xs leading-relaxed text-[#575756]/70">
              Mode démo : données fictives, rien n’est enregistré.
            </p>
          </div>
        </section>

        <p className="mt-4 hidden text-center text-xs text-[#575756]/70 min-[400px]:block [@media(max-height:720px)]:hidden">
          École Marocaine des Sciences de l’Ingénieur
        </p>
      </div>
    </main>
  );
};

export default Login;
