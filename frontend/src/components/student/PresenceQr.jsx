import { useCallback, useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  BadgeCheck, Clock, FlaskConical, History, MapPin, QrCode,
  RefreshCw, ScanLine, Timer, User,
} from 'lucide-react';

import apiClient, { isBackendUnavailable } from '../../services/apiClient';

const QR_TTL_SECONDS = 120;
const HISTORY_KEY = 'emsi-presence-history';

// Clearly fictional course, used ONLY in demo mode / when the backend is
// unreachable, and always labelled as such on screen.
const demoCourse = {
  id: 'demo-course',
  module_name: 'Développement Web (cours fictif)',
  room: 'Lab 3 (démo)',
  professor: 'Enseignant Démo',
  start_time: '10:30',
  end_time: '12:20',
  demo: true,
};

const demoHistory = [
  {
    id: 'demo-h1', course: 'Base de données (démo)', at: '2026-02-09T08:34:00',
    status: 'validated', demo: true,
  },
  {
    id: 'demo-h2', course: 'Réseaux (démo)', at: '2026-02-10T08:31:00',
    status: 'validated', demo: true,
  },
];

const normaliseCourse = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const course = raw.course || raw.current_course || raw.session || raw;
  if (!course || (!course.module && !course.module_name && !course.name && !course.title)) return null;
  return {
    id: course.id ?? course.schedule_id ?? 'current',
    module_name: course.module?.name || course.module_name || course.name || course.title,
    room: course.room || course.classroom || '',
    professor: course.professor?.full_name || course.professor_name || course.professor || '',
    start_time: course.start_time || course.startTime || '',
    end_time: course.end_time || course.endTime || '',
    token: course.qr_token || course.token || raw.qr_token || raw.token || '',
  };
};

const loadHistory = (demo) => {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    if (Array.isArray(saved) && saved.length) return saved;
  } catch { /* corrupted storage: fall through to seed */ }
  return demo ? demoHistory : [];
};

const formatClock = (seconds) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

const formatWhen = (iso) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? String(iso)
    : date.toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

/**
 * "Présence QR" tab.
 * Real mode: current course from GET /api/schedule/current, presence
 * confirmation posted to POST /api/presence/validate.
 * Demo mode (demo session or backend unreachable): fictional course,
 * clearly labelled, everything stays local.
 */
const PresenceQr = ({ demo: demoSession = false, user = {} }) => {
  const [course, setCourse] = useState(() => (demoSession ? demoCourse : null));
  const [demo, setDemo] = useState(demoSession);
  const [loading, setLoading] = useState(!demoSession);
  const [noCourse, setNoCourse] = useState(false);
  const [qr, setQr] = useState(null); // { payload, expiresAt, nonce }
  const [remaining, setRemaining] = useState(0);
  const [validated, setValidated] = useState(false);
  const [validating, setValidating] = useState(false);
  const [notice, setNotice] = useState('');
  const [history, setHistory] = useState(() => loadHistory(demoSession));
  const timerRef = useRef(null);

  const fetchCurrent = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/schedule/current');
      const found = normaliseCourse(res.data?.data ?? res.data);
      return { course: found, demo: false };
    } catch (error) {
      if (isBackendUnavailable(error) || error.response?.status === 404) {
        // No backend (or endpoint not deployed yet): demo fallback.
        return { course: demoCourse, demo: true };
      }
      return { course: null, demo: false };
    }
  }, []);

  const reload = useCallback(async () => {
    setLoading(true);
    setQr(null);
    setValidated(false);
    setNotice('');
    const result = await fetchCurrent();
    setCourse(result.course);
    setDemo(result.demo);
    setNoCourse(!result.course);
    if (result.demo) setHistory((h) => (h.length ? h : demoHistory));
    setLoading(false);
  }, [fetchCurrent]);

  useEffect(() => {
    if (demoSession) return undefined;
    let cancelled = false;
    fetchCurrent().then((result) => {
      if (cancelled) return;
      setCourse(result.course);
      setDemo(result.demo);
      setNoCourse(!result.course);
      if (result.demo) setHistory((h) => (h.length ? h : demoHistory));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [demoSession, fetchCurrent]);

  // 2-minute countdown; the QR is dead once it reaches zero.
  useEffect(() => {
    if (!qr) return undefined;
    const tick = () => setRemaining(Math.max(0, Math.ceil((qr.expiresAt - Date.now()) / 1000)));
    tick();
    timerRef.current = setInterval(tick, 500);
    return () => clearInterval(timerRef.current);
  }, [qr]);

  const expired = Boolean(qr) && remaining <= 0 && !validated;

  const generateQr = async () => {
    if (!demo) {
      try {
        const res = await apiClient.post('/api/presence/generate', {});
        const d = res.data?.data || {};
        const expiresAt = d.expiresAt ? new Date(d.expiresAt).getTime() : Date.now() + QR_TTL_SECONDS * 1000;
        setQr({ payload: d.qrPayload || d.token, token: d.token, expiresAt, nonce: d.presence?.nonce || '' });
        setRemaining(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
        setValidated(false); setNotice(d.isDemo ? 'Présence de démonstration (aucun cours en cours).' : '');
        if (d.isDemo) setDemo(true);
        return;
      } catch (e) { setNotice(e.response?.data?.message || 'Génération impossible pour le moment.'); return; }
    }
    const nonce = Math.random().toString(36).slice(2, 10).toUpperCase();
    const expiresAt = Date.now() + QR_TTL_SECONDS * 1000;
    const payload = JSON.stringify({
      type: 'emsi-presence',
      courseId: course?.id,
      course: course?.module_name,
      student: user.email || user.full_name || user.name || 'etudiant',
      token: course?.token || nonce,
      nonce,
      issuedAt: new Date().toISOString(),
      expiresAt: new Date(expiresAt).toISOString(),
      demo,
    });
    setQr({ payload, expiresAt, nonce });
    setRemaining(QR_TTL_SECONDS);
    setValidated(false);
    setNotice('');
  };

  const pushHistory = (entry) => {
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* storage full/blocked */ }
      return next;
    });
  };

  const validatePresence = async () => {
    if (!qr || expired || validated) return;
    setValidating(true);
    setNotice('');
    let confirmedByServer = false;
    let rejected = '';
    if (!demo) {
      try {
        await apiClient.post('/api/presence/validate', { token: qr.token || qr.payload });
        confirmedByServer = true;
      } catch (error) {
        const status = error.response?.status;
        if (status && status !== 404 && status !== 501) {
          rejected = error.response?.data?.message || 'Le serveur a refusé la validation. Réessayez ou contactez l’administration.';
        }
        // 404/501/network: endpoint unavailable -> honest local confirmation.
      }
    }
    setValidating(false);
    if (rejected) {
      setNotice(rejected);
      return;
    }
    setValidated(true);
    pushHistory({
      id: `p-${Date.now()}`,
      course: course?.module_name || 'Séance',
      at: new Date().toISOString(),
      status: 'validated',
      demo: demo || !confirmedByServer,
    });
    setNotice(
      confirmedByServer
        ? 'Présence validée et enregistrée par le serveur.'
        : 'Présence confirmée localement (mode démo) — rien n’a été transmis au serveur.',
    );
  };

  if (loading) {
    return (
      <section className="card animate-fade-in p-10 text-center text-sm text-muted" role="status">
        Recherche du cours en cours…
      </section>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card p-6 sm:p-8 lg:col-span-3">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold text-primary">
            <ScanLine size={20} className="text-accent" aria-hidden /> Cours en cours
          </h3>

          {noCourse || !course ? (
            <div className="mt-6 rounded-2xl border border-dashed border-primary-900/15 bg-cream/60 p-6 text-center">
              <Clock className="mx-auto text-muted" size={32} aria-hidden />
              <p className="mt-3 font-semibold text-ink">Aucun cours en cours pour le moment.</p>
              <p className="mt-1 text-sm text-muted">
                Le QR de présence sera disponible pendant votre prochaine séance.
              </p>
              <button type="button" onClick={reload} className="btn-ghost mt-4">
                <RefreshCw size={15} aria-hidden /> Vérifier à nouveau
              </button>
            </div>
          ) : (
            <>
              {demo && (
                <p className="mt-4 flex items-center gap-2 rounded-xl border border-accent/40 bg-accent-soft px-3.5 py-2.5 text-sm text-ink" role="status">
                  <FlaskConical size={16} className="shrink-0 text-accent-dark" aria-hidden />
                  <span><strong>Mode démo</strong> — cours fictif affiché à titre d’exemple, aucune présence réelle n’est enregistrée.</span>
                </p>
              )}
              <div className="mt-5 rounded-2xl bg-primary px-5 py-5 text-cream">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cream/60">
                  {demo ? 'Séance fictive (démo)' : 'Séance actuelle'}
                </p>
                <p className="mt-1 font-display text-2xl font-bold">{course.module_name}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-cream/85">
                  {(course.start_time || course.end_time) && (
                    <span className="flex items-center gap-1.5">
                      <Clock size={14} aria-hidden /> {course.start_time}{course.end_time ? ` → ${course.end_time}` : ''}
                    </span>
                  )}
                  {course.room && (
                    <span className="flex items-center gap-1.5">
                      <MapPin size={14} aria-hidden /> Salle {course.room}
                    </span>
                  )}
                  {course.professor && (
                    <span className="flex items-center gap-1.5">
                      <User size={14} aria-hidden /> {course.professor}
                    </span>
                  )}
                </div>
              </div>

              <ol className="mt-5 space-y-2 text-sm text-muted">
                <li><strong className="text-ink">1.</strong> Générez votre QR de présence (valable 2 minutes).</li>
                <li><strong className="text-ink">2.</strong> Présentez-le à l’enseignant pour le scan.</li>
                <li><strong className="text-ink">3.</strong> Confirmez votre présence avec le bouton ci-contre.</li>
              </ol>
            </>
          )}
        </section>

        <section className="card flex flex-col items-center p-6 sm:p-8 lg:col-span-2" aria-label="QR code de présence">
          {!qr ? (
            <div className="flex flex-1 flex-col items-center justify-center py-6 text-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-50 text-primary-700">
                <QrCode size={40} aria-hidden />
              </span>
              <p className="mt-4 max-w-[240px] text-sm text-muted">
                Aucun QR généré. Il restera valable <strong className="text-ink">2 minutes</strong> après génération.
              </p>
              <button type="button" onClick={generateQr} disabled={!course} className="btn-accent mt-5">
                <QrCode size={16} aria-hidden /> Générer le QR de présence
              </button>
            </div>
          ) : (
            <>
              <div className={`relative rounded-3xl border border-primary-900/10 bg-white p-4 shadow-card ${expired ? 'opacity-30 grayscale' : ''}`}>
                <QRCodeSVG
                  value={qr.payload}
                  size={208}
                  level="M"
                  fgColor="#22A86E"
                  bgColor="#FFFFFF"
                  title="QR code de présence"
                />
                {validated && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-bold text-cream shadow-lift">
                      <BadgeCheck size={16} aria-hidden /> Validée
                    </span>
                  </span>
                )}
              </div>

              <div className="mt-5 w-full" aria-live="polite">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 font-semibold text-ink">
                    <Timer size={15} className={remaining <= 30 && !validated ? 'text-accent' : 'text-primary-700'} aria-hidden />
                    {validated ? 'Présence confirmée' : expired ? 'QR expiré' : 'Expire dans'}
                  </span>
                  {!validated && (
                    <span className={`font-display text-xl font-bold tabular-nums ${remaining <= 30 ? 'text-accent-dark' : 'text-primary'}`}>
                      {formatClock(remaining)}
                    </span>
                  )}
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-primary-50" role="progressbar"
                  aria-valuemin={0} aria-valuemax={QR_TTL_SECONDS} aria-valuenow={remaining}
                  aria-label="Temps restant avant expiration du QR">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${remaining <= 30 ? 'bg-accent' : 'bg-primary-600'}`}
                    style={{ width: `${(remaining / QR_TTL_SECONDS) * 100}%` }}
                  />
                </div>
                <p className="mt-2 text-center text-xs text-muted">
                  Code de séance : <span className="font-mono font-bold text-ink">{qr.nonce}</span>
                  {demo && ' · démo'}
                </p>
              </div>

              <div className="mt-5 flex w-full flex-col gap-2.5">
                <button
                  type="button"
                  onClick={validatePresence}
                  disabled={expired || validated || validating}
                  className="btn-primary w-full"
                >
                  <BadgeCheck size={16} aria-hidden />
                  {validated ? 'Présence validée' : validating ? 'Validation…' : 'Valider ma présence'}
                </button>
                <button type="button" onClick={generateQr} className="btn-ghost w-full">
                  <RefreshCw size={15} aria-hidden /> {expired ? 'Générer un nouveau QR' : 'Régénérer le QR'}
                </button>
              </div>
            </>
          )}
          {notice && (
            <p className="mt-4 w-full rounded-xl bg-primary-50 px-3.5 py-2.5 text-center text-sm font-medium text-primary-700" role="status">
              {notice}
            </p>
          )}
        </section>
      </div>

      <section className="card p-6 sm:p-8">
        <h3 className="flex items-center gap-2 font-display text-xl font-bold text-primary">
          <History size={20} className="text-accent" aria-hidden /> Historique des présences
        </h3>
        {history.length ? (
          <ul className="mt-5 divide-y divide-primary-900/5">
            {history.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center gap-3 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                  <BadgeCheck size={18} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-ink">{entry.course}</span>
                  <span className="text-xs text-muted">{formatWhen(entry.at)}</span>
                </span>
                <span className="rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700">
                  Présent{entry.demo ? ' · démo' : ''}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm italic text-muted">
            Aucune présence validée pour le moment. Votre historique apparaîtra ici après la première validation.
          </p>
        )}
      </section>
    </div>
  );
};

export default PresenceQr;
