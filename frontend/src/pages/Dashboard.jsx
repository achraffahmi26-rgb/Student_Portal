import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Calendar, AlertTriangle, Clock, FileText, Award,
  Home, CheckCircle2, XCircle, ShieldAlert, Megaphone,
  TrendingUp, CalendarCheck2, PartyPopper, QrCode, Bot, FileBadge, Bell, Building2, GraduationCap, Users, ArrowRight,
} from 'lucide-react';

import emsiLogo from '../assets/app_logo_emsi.png';
import Sidebar from '../components/Sidebar';
import LoadingSpinner from '../components/LoadingSpinner';
import DataTable from '../components/DataTable';
import DemoBanner from '../components/DemoBanner';
import StatCard from '../components/StatCard';
import PresenceQr from '../components/student/PresenceQr';
import AssistantIa from '../components/student/AssistantIa';
import AttestationGpa from '../components/student/AttestationGpa';
import Calendrier from '../components/student/Calendrier';
import apiClient, { clearSession, initialsOf, isBackendUnavailable, isDemoSession, readStoredUser } from '../services/apiClient';
import { demoStudentStatus } from '../services/demoData';

const menuCategories = [
  {
    title: 'Accueil',
    items: [
      { id: 'accueil', label: 'Accueil', icon: <Home size={19} /> },
      { id: 'infos', label: 'Informations générales', icon: <User size={19} /> },
    ],
  },
  {
    title: 'Mon emploi du temps',
    items: [
      { id: 'calendrier', label: 'Calendrier', icon: <Calendar size={19} /> },
    ],
  },
  {
    title: 'Assiduité et discipline',
    items: [
      { id: 'discipline', label: 'Mesures disciplinaires', icon: <AlertTriangle size={19} /> },
      { id: 'assiduite-s2', label: 'Absences aux cours S2', icon: <Clock size={19} /> },
      { id: 'assiduite-s1', label: 'Absences aux cours S1', icon: <Clock size={19} /> },
      { id: 'assiduite-controles-s1', label: 'Absences aux contrôles S1', icon: <Clock size={19} /> },
      { id: 'assiduite-examens-s1', label: 'Absences aux examens S1', icon: <Clock size={19} /> },
      { id: 'fraudes-s1', label: 'Fraudes S1', icon: <ShieldAlert size={19} /> },
    ],
  },
  {
    title: 'Communication',
    items: [
      { id: 'annonces', label: 'Annonces', icon: <Megaphone size={19} /> },
    ],
  },
  {
    title: 'Résultats',
    items: [
      { id: 'notes-s2', label: 'Notes pédagogiques S2', icon: <FileText size={19} /> },
      { id: 'resultats', label: 'Relevé de notes S1', icon: <Award size={19} /> },
    ],
  },
  {
    title: 'Services étudiants',
    items: [
      { id: 'presence-qr', label: 'Présence QR', icon: <QrCode size={19} /> },
      { id: 'assistant-ia', label: 'Assistant IA', icon: <Bot size={19} /> },
      { id: 'attestation-gpa', label: 'Attestation & GPA', icon: <FileBadge size={19} /> },
    ],
  },
];

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAY_FR = { Monday: 'Lundi', Tuesday: 'Mardi', Wednesday: 'Mercredi', Thursday: 'Jeudi', Friday: 'Vendredi', Saturday: 'Samedi', Sunday: 'Dimanche' };
const toMinutes = (t) => { const [h, m] = String(t || '').split(':').map(Number); return Number.isNaN(h) ? null : h * 60 + (m || 0); };

/** Next upcoming course from the real schedule: later today first, then the
 *  following days of the week (wrapping). Returns {course, offsetDays}. */
const findNextCourse = (schedules, now = new Date()) => {
  if (!schedules.length) return null;
  const todayIdx = (now.getDay() + 6) % 7; // Monday = 0
  const nowMin = now.getHours() * 60 + now.getMinutes();
  for (let offset = 0; offset < 7; offset += 1) {
    const day = DAY_ORDER[(todayIdx + offset) % 7];
    const dayCourses = schedules
      .filter((c) => c.day === day)
      .sort((a, b) => (toMinutes(a.start_time) ?? 0) - (toMinutes(b.start_time) ?? 0));
    const candidate = offset === 0
      ? dayCourses.find((c) => (toMinutes(c.end_time) ?? 0) > nowMin)
      : dayCourses[0];
    if (candidate) return { course: candidate, offsetDays: offset };
  }
  return null;
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
};

const markBadge = (mark) => {
  const value = Number(mark);
  if (Number.isNaN(value)) return <span className="text-muted">—</span>;
  const ok = value >= 10;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${ok ? 'bg-primary-50 text-primary-700' : 'bg-red-50 text-red-700'}`}>
      {value.toFixed(2).replace(/\.?0+$/, '')} / 20
      <span className={`rounded px-1 text-[10px] ${ok ? 'bg-primary text-cream' : 'bg-red-600 text-white'}`}>{ok ? 'V' : 'R'}</span>
    </span>
  );
};

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('accueil');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(() => !isDemoSession());
  const [demo, setDemo] = useState(() => isDemoSession());
  const [data, setData] = useState(() =>
    isDemoSession()
      ? demoStudentStatus
      : { grades: [], absences: [], disciplines: [], announcements: [], schedules: [], stats: null },
  );
  const navigate = useNavigate();
  const user = useMemo(() => readStoredUser(), []);
  const displayName = user.full_name || user.name || 'Étudiant EMSI';

  const applyResult = useCallback(
    (result) => {
      if (result.ok) {
        const payload = result.payload;
        setData({
          grades: payload.grades || [],
          absences: payload.absences || [],
          disciplines: payload.disciplines || [],
          announcements: payload.announcements || [],
          schedules: payload.schedules || payload.schedule || [],
          stats: payload.stats || null,
        });
        setDemo(false);
      } else if (result.unavailable) {
        // Graceful fallback: clearly-labelled fictional data, never a blank page.
        setData(demoStudentStatus);
        setDemo(true);
      } else if (result.unauthorized) {
        clearSession();
        navigate('/login', { replace: true });
      }
      setLoading(false);
    },
    [navigate],
  );

  const fetchStatus = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/student/my-status');
      return { ok: true, payload: res.data?.data || {} };
    } catch (error) {
      return {
        ok: false,
        unavailable: isBackendUnavailable(error),
        unauthorized: error.response?.status === 401,
      };
    }
  }, []);

  // Retry button (event handler, not an effect).
  const load = useCallback(async () => {
    setLoading(true);
    applyResult(await fetchStatus());
  }, [applyResult, fetchStatus]);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      navigate('/login', { replace: true });
      return undefined;
    }
    if (isDemoSession()) return undefined;
    let cancelled = false;
    fetchStatus().then((result) => {
      if (!cancelled) applyResult(result);
    });
    return () => { cancelled = true; };
  }, [applyResult, fetchStatus, navigate]);

  const handleLogout = () => {
    clearSession();
    navigate('/login', { replace: true });
  };

  const { grades, absences, disciplines, announcements, schedules } = data;
  const stats = useMemo(() => {
    if (data.stats) return data.stats;
    const marks = grades.map((g) => Number(g.mark)).filter((m) => !Number.isNaN(m));
    return {
      average: marks.length ? Math.round((marks.reduce((a, b) => a + b, 0) / marks.length) * 100) / 100 : 0,
      totalAbsences: absences.length,
      unjustifiedAbsences: absences.filter((a) => a.status !== 'justified').length,
    };
  }, [data.stats, grades, absences]);


  const gradesTable = (semester) => {
    const rows = grades.filter((g) => !g.semester || g.semester === semester);
    const marks = rows.map((g) => Number(g.mark)).filter((m) => !Number.isNaN(m));
    const average = marks.length ? marks.reduce((a, b) => a + b, 0) / marks.length : null;
    return (
      <>
        <DataTable
          caption={`Relevé de notes ${semester}`}
          headers={[
            { label: 'Module' },
            { label: 'Évaluation', align: 'center' },
            { label: 'Note', align: 'center' },
          ]}
          rows={rows.map((grade, i) => ({
            key: grade.id ?? i,
            cells: [
              { content: <span className="font-semibold">{grade.module?.name || grade.module_name || 'Module'}</span> },
              { content: grade.exam_type || '—', align: 'center' },
              { content: markBadge(grade.mark), align: 'center' },
            ],
          }))}
          emptyMessage={`Aucune note enregistrée pour le ${semester} pour le moment.`}
        />
        {average !== null && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-primary px-5 py-4 text-cream">
            <span className="text-xs font-bold uppercase tracking-wider text-cream/70">
              Moyenne {semester} ({marks.filter((m) => m >= 10).length}/{marks.length} modules validés)
            </span>
            <span className="flex items-center gap-3">
              <strong className="font-display text-2xl">{average.toFixed(2)} / 20</strong>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${average >= 10 ? 'bg-cream text-primary' : 'bg-accent text-white'}`}>
                {average >= 10 ? 'ADMIS' : 'AJOURNÉ'}
              </span>
            </span>
          </div>
        )}
      </>
    );
  };

  const absencesView = (semester, kind) => {
    const types =
      kind === 'controles' ? ['Exam', 'Control', 'Contrôle'] : kind === 'examens' ? ['Final Exam', 'Examen'] : ['Course', 'TD', 'TP', 'Cours'];
    const rows = absences.filter(
      (a) => (!a.semester || a.semester === semester) && (!a.type || types.includes(a.type)),
    );
    const unjustified = rows.filter((a) => a.status !== 'justified').length;
    return (
      <section className="card animate-fade-in p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-xl font-bold text-primary">
            Absences aux {kind} — {semester}
          </h3>
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent-dark">
            {rows.length} absence{rows.length > 1 ? 's' : ''} · {unjustified} non justifiée{unjustified > 1 ? 's' : ''}
          </span>
        </div>
        <DataTable
          caption={`Absences ${semester}`}
          headers={[{ label: 'Date' }, { label: 'Matière' }, { label: 'Statut', align: 'center' }, { label: 'Motif' }]}
          rows={rows.map((absence, i) => ({
            key: absence.id ?? i,
            cells: [
              { content: formatDate(absence.date) },
              { content: <span className="font-semibold">{absence.module?.name || absence.module_name || 'Matière'}</span> },
              {
                content:
                  absence.status === 'justified' ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2.5 py-1 text-xs font-bold text-primary-700">
                      <CheckCircle2 size={13} aria-hidden /> Justifiée
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">
                      <XCircle size={13} aria-hidden /> Non justifiée
                    </span>
                  ),
                align: 'center',
              },
              { content: <span className="italic text-muted">{absence.reason || '—'}</span> },
            ],
          }))}
          emptyMessage={`Aucune absence enregistrée pour les ${kind} du ${semester}.`}
        />
      </section>
    );
  };

  const disciplineView = (title, items, emptyText) => (
    <section className="card mx-auto max-w-2xl animate-fade-in p-8 text-center">
      {items.length === 0 ? (
        <>
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-700">
            <PartyPopper size={30} aria-hidden />
          </span>
          <h3 className="mt-4 font-display text-xl font-bold text-primary">{title}</h3>
          <p className="mt-2 text-sm text-muted">{emptyText}</p>
        </>
      ) : (
        <>
          <ShieldAlert className="mx-auto text-accent" size={44} aria-hidden />
          <h3 className="mt-3 font-display text-xl font-bold text-primary">{title}</h3>
          <div className="mt-5 space-y-3 text-left">
            {items.map((disc, i) => (
              <article key={disc.id ?? i} className="rounded-2xl border border-red-200 bg-red-50 p-4">
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-red-700">{disc.type || 'Mesure'}</span>
                  <span className="text-xs text-muted">{formatDate(disc.date || disc.createdAt)}</span>
                </div>
                <p className="text-sm text-ink">{disc.reason || disc.content || '—'}</p>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );

  const renderContent = () => {
    if (loading) return <LoadingSpinner label="Chargement de votre espace…" />;

    switch (activeTab) {
      case 'accueil': {
        const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
        const todayCourses = schedules
          .filter((c) => c.day === todayName)
          .sort((a, b) => (toMinutes(a.start_time) ?? 0) - (toMinutes(b.start_time) ?? 0));
        const nextInfo = findNextCourse(schedules);
        const next = nextInfo?.course;
        const nextWhen = !nextInfo ? '' : nextInfo.offsetDays === 0 ? "Aujourd'hui" : nextInfo.offsetDays === 1 ? 'Demain' : (DAY_FR[next.day] || next.day);
        const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
        const firstName = displayName.trim().split(/\s+/)[0] || displayName;
        // Badges only from account/demo-profile fields that actually exist.
        const badges = [
          user.academic_year && { icon: <Calendar size={15} />, text: `Année ${user.academic_year}` },
          user.campus && { icon: <Building2 size={15} />, text: user.campus },
          (user.section || user.program) && { icon: <GraduationCap size={15} />, text: user.section || user.program },
          user.level && { icon: null, text: user.level },
          user.group && { icon: <Users size={15} />, text: user.group },
        ].filter(Boolean);
        const marks = grades.map((g) => Number(g.mark)).filter((m) => !Number.isNaN(m));
        const validated = marks.filter((m) => m >= 10).length;
        const hasSituation = grades.length > 0 || absences.length > 0;
        const profileFields = [
          ['Email', user.email],
          ['Matricule', user.matricule || user.student_code],
          ['Programme', user.program],
          ['Section', user.section],
          ['Campus', user.campus],
          ['Groupe', user.group],
        ].filter(([, v]) => v);
        return (
          <div className="animate-fade-in space-y-6">
            <section className="rounded-2xl border border-gray-200 bg-gradient-to-r from-white to-primary-50 p-7 shadow-card">
              <div className="flex flex-wrap items-end justify-between gap-6 xl:flex-nowrap">
                <div>
                  <h2 className="text-4xl font-extrabold text-gray-900">Bonjour {firstName} !</h2>
                  <p className="mt-1 capitalize text-gray-500">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
                  {badges.length > 0 && (
                    <div className="mt-5 flex flex-wrap gap-2 text-sm font-semibold text-gray-800">
                      {badges.map((b) => (
                        <span key={b.text} className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1.5">{b.icon}{b.text}</span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="w-80 shrink-0">
                  <p className="text-lg font-semibold italic text-gray-900">Chaque apprentissage est une étape vers ton avenir.</p>
                  <div className="mt-3 h-1 rounded bg-gradient-to-r from-[#22a86e] to-[#148a55]" />
                </div>
              </div>
            </section>
            <div className="grid gap-6 xl:grid-cols-3">
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-card">
                <h3 className="flex items-center gap-3 text-xl font-bold"><span className="rounded-xl bg-primary-50 p-2.5 text-primary"><Clock size={20} /></span> Prochain cours</h3>
                {next ? (<>
                  <h4 className="mt-6 text-3xl font-extrabold leading-tight text-gray-900">{next.module?.name || next.module_name}</h4>
                  <ul className="mt-5 space-y-3 font-semibold text-gray-800">
                    <li className="flex gap-3"><Calendar size={18} /> {nextWhen} · {DAY_FR[next.day] || next.day}</li>
                    <li className="flex gap-3"><Clock size={18} /> {next.start_time} – {next.end_time}</li>
                    {next.room && <li className="flex gap-3"><Building2 size={18} /> Salle {next.room}</li>}
                  </ul>
                  <button type="button" onClick={() => setActiveTab('calendrier')} className="mt-5 inline-flex items-center gap-2 font-semibold text-primary">Voir le calendrier <ArrowRight size={16} /></button>
                </>) : <p className="mt-6 text-gray-500">Aucun cours programmé.</p>}
              </section>
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-card">
                <h3 className="flex items-center justify-between text-xl font-bold"><span className="flex items-center gap-3"><span className="rounded-xl bg-primary-50 p-2.5 text-primary"><Calendar size={20} /></span> Aujourd'hui</span><span className="text-sm">{todayCourses.length} cours</span></h3>
                <div className="mt-5 space-y-3">
                  {todayCourses.length ? todayCourses.map((c) => {
                    const ongoing = (toMinutes(c.start_time) ?? 0) <= nowMin && nowMin < (toMinutes(c.end_time) ?? 0);
                    return (
                      <article key={c.id} className={`border-l-4 pl-4 ${ongoing ? 'border-[#148a55]' : 'border-gray-200'}`}>
                        <p className="font-bold text-gray-500">{c.start_time} – {c.end_time}{ongoing && <span className="ml-2 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700">En cours</span>}</p>
                        <p className="font-bold text-gray-700">{c.module?.name || c.module_name}</p>
                        {c.room && <p className="text-sm text-gray-400">Salle {c.room}</p>}
                      </article>
                    );
                  }) : <p className="text-gray-500">Aucun cours aujourd'hui.</p>}
                </div>
              </section>
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-card">
                <h3 className="flex items-center gap-3 text-xl font-bold"><span className="rounded-xl bg-primary-50 p-2.5 text-primary"><Megaphone size={20} /></span> Dernières annonces</h3>
                <button type="button" onClick={() => setActiveTab('annonces')} className="mt-4 inline-flex items-center gap-2 font-semibold text-primary">Voir toutes <ArrowRight size={16} /></button>
                <div className="mt-4 divide-y divide-gray-100">
                  {announcements.length ? announcements.slice(0, 3).map((ann, i) => (
                    <article key={ann.id ?? i} className="py-4">
                      <h4 className="font-bold text-gray-900">{ann.title}</h4>
                      <time className="text-sm text-gray-500">{formatDate(ann.createdAt || ann.date)}</time>
                      <p className="mt-1 line-clamp-2 text-sm text-gray-700">{ann.content}</p>
                    </article>
                  )) : <p className="py-4 text-gray-500">Aucune annonce pour le moment.</p>}
                </div>
              </section>
            </div>
            {hasSituation && (
              <section aria-label="Ma situation">
                <h3 className="mb-4 text-xl font-bold text-gray-900">Ma situation</h3>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard title="Moyenne générale" value={stats.average ? `${stats.average} / 20` : '—'} icon={<TrendingUp size={22} />} />
                  <StatCard title="Modules validés" value={marks.length ? `${validated} / ${marks.length}` : '—'} icon={<Award size={22} />} />
                  <StatCard title="Absences totales" value={stats.totalAbsences ?? absences.length} icon={<CalendarCheck2 size={22} />} tone="amber" />
                  <StatCard title="Absences non justifiées" value={stats.unjustifiedAbsences ?? 0} icon={<AlertTriangle size={22} />} tone="accent" />
                </div>
              </section>
            )}
            {profileFields.length > 0 && (
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-card" aria-label="Mon profil">
                <div className="flex flex-wrap items-center gap-5">
                  <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary text-xl font-bold text-white">{initialsOf(displayName, 'ET')}</span>
                  <div className="min-w-0">
                    <h3 className="truncate text-2xl font-extrabold text-gray-900">{displayName}</h3>
                    <p className="text-gray-500">{[user.program, user.level].filter(Boolean).join(' · ')}</p>
                  </div>
                  <button type="button" onClick={() => setActiveTab('infos')} className="ml-auto inline-flex items-center gap-2 font-semibold text-primary">Informations générales <ArrowRight size={16} /></button>
                </div>
                <dl className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                  {profileFields.map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</dt>
                      <dd className="mt-0.5 break-words font-semibold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
          </div>
        );
      }
      case 'infos':
        return (
          <div className="animate-fade-in space-y-6">
            <section className="card overflow-hidden">
              <div className="flex flex-wrap items-center gap-5 bg-primary px-6 py-7 text-cream sm:px-8">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-cream/25 bg-accent font-display text-2xl font-bold text-white">
                  {initialsOf(displayName, 'ET')}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-display text-3xl font-bold">{displayName}</h3>
                  <p className="mt-1 text-cream/80">{user.program || 'Ingénierie Informatique et Réseaux'}</p>
                  <p className="text-sm text-cream/60">
                    {[user.section, user.campus].filter(Boolean).join(' · ') || 'EMSI Casablanca'}
                  </p>
                </div>
                {demo && (
                  <span className="ml-auto rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wider">
                    Compte démo
                  </span>
                )}
              </div>
              {/* Only fields actually provided by the account are shown —
                  no personal data is hard-coded in the frontend. */}
              <dl className="grid gap-x-8 gap-y-4 px-6 py-6 sm:grid-cols-2 sm:px-8 lg:grid-cols-3">
                {[
                  ['Nom complet', displayName],
                  ['Email', user.email],
                  ['Matricule', user.matricule || user.student_code],
                  ['Programme', user.program],
                  ['Section', user.section],
                  ['Campus', user.campus],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-[11px] font-bold uppercase tracking-wider text-muted">{label}</dt>
                      <dd className="mt-0.5 break-words font-semibold text-ink">{value}</dd>
                    </div>
                  ))}
              </dl>
            </section>

            <div className="grid gap-5 sm:grid-cols-3">
              <StatCard title="Moyenne générale" value={stats.average ? `${stats.average} / 20` : '—'} icon={<TrendingUp size={22} />} />
              <StatCard title="Absences totales" value={stats.totalAbsences ?? 0} icon={<CalendarCheck2 size={22} />} tone="amber" />
              <StatCard title="Absences non justifiées" value={stats.unjustifiedAbsences ?? 0} icon={<AlertTriangle size={22} />} tone="accent" />
            </div>

            <section className="card p-6 sm:p-8">
              <h4 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-primary">
                <Megaphone size={19} className="text-accent" aria-hidden /> Annonces & informations
              </h4>
              {announcements.length ? (
                <div className="space-y-3">
                  {announcements.map((ann, i) => (
                    <article key={ann.id ?? i} className="rounded-2xl border-l-4 border-accent bg-cream/70 p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h5 className="font-bold text-ink">{ann.title}</h5>
                        <time className="text-xs text-muted">{formatDate(ann.createdAt || ann.date)}</time>
                      </div>
                      <p className="mt-1 text-sm text-muted">{ann.content}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-sm italic text-muted">Aucune annonce pour le moment.</p>
              )}
            </section>
          </div>
        );

      case 'annonces':
        return (
          <section className="card animate-fade-in p-6 sm:p-8">
            <h3 className="mb-5 flex items-center gap-2 font-display text-xl font-bold text-primary">
              <Megaphone size={19} className="text-accent" aria-hidden /> Annonces
            </h3>
            {announcements.length ? (
              <div className="space-y-3">
                {announcements.map((ann, i) => (
                  <article key={ann.id ?? i} className="rounded-2xl border-l-4 border-[#148a55] bg-cream/70 p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="font-bold text-ink">{ann.title}</h4>
                      <time className="text-xs text-muted">{formatDate(ann.createdAt || ann.date)}</time>
                    </div>
                    <p className="mt-1 text-sm text-muted">{ann.content}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="text-sm italic text-muted">Aucune annonce pour le moment.</p>
            )}
          </section>
        );

      case 'calendrier':
        return <Calendrier schedules={schedules} />;

      case 'presence-qr':
        return <PresenceQr demo={demo} user={user} />;

      case 'assistant-ia':
        return <AssistantIa demo={demo} grades={grades} absences={absences} schedules={schedules} />;

      case 'attestation-gpa':
        return <AttestationGpa demo={demo} grades={grades} />;

      case 'notes-s2':
        return (
          <div className="animate-fade-in space-y-6">
            <section className="card p-6">
              <h3 className="mb-5 font-display text-xl font-bold text-primary">Notes du semestre 2</h3>
              {gradesTable('S2')}
            </section>
            <section className="card p-6">
              <h3 className="mb-5 flex items-center gap-2 font-display text-xl font-bold text-primary">
                <Megaphone size={19} className="text-accent" aria-hidden /> Annonces pédagogiques
              </h3>
              {announcements.length ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {announcements.map((ann, i) => (
                    <article key={ann.id ?? i} className="overflow-hidden rounded-2xl border border-primary-900/10 bg-white shadow-card">
                      <div className={`h-1.5 ${ann.type === 'exam' ? 'bg-accent' : 'bg-primary-600'}`} />
                      <div className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="font-bold text-ink">{ann.title}</h4>
                          <time className="shrink-0 text-xs text-muted">{formatDate(ann.createdAt || ann.date)}</time>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-muted">{ann.content}</p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-sm italic text-muted">Aucune annonce pédagogique pour le moment.</p>
              )}
            </section>
          </div>
        );

      case 'resultats':
        return (
          <section className="card animate-fade-in p-6">
            <h3 className="mb-5 font-display text-xl font-bold text-primary">Relevé de notes — Semestre 1</h3>
            {gradesTable('S1')}
          </section>
        );

      case 'assiduite-s1':
        return absencesView('S1', 'cours');
      case 'assiduite-s2':
        return absencesView('S2', 'cours');
      case 'assiduite-controles-s1':
        return absencesView('S1', 'controles');
      case 'assiduite-examens-s1':
        return absencesView('S1', 'examens');
      case 'fraudes-s1':
        return disciplineView(
          'Fraudes — Semestre 1',
          disciplines.filter((d) => /fraude/i.test(d.type || '') && (!d.semester || d.semester === 'S1')),
          'Aucune fraude enregistrée pour le S1. Continuez ainsi !',
        );
      case 'discipline':
        return disciplineView(
          'Mesures disciplinaires',
          disciplines,
          'Aucune mesure disciplinaire enregistrée. Votre dossier est propre.',
        );
      default:
        return null;
    }
  };

  return (
    <div className="h-screen overflow-hidden bg-gray-50">
      <header className="no-print fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between bg-[linear-gradient(90deg,#22a86e_0%,#1a9e63_45%,#148a55_100%)] px-4 pl-14 text-white shadow-md lg:px-6">
        <img src={emsiLogo} alt="EMSI" className="h-9 w-auto max-w-[148px] bg-transparent object-contain sm:h-11 sm:max-w-none" />
        <div className="flex items-center gap-4 sm:gap-5">
          {demo && <span className="hidden rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider sm:inline-block">Démo</span>}
          <button
            type="button"
            onClick={() => setActiveTab('annonces')}
            aria-label={`Annonces${announcements.length ? ` (${announcements.length})` : ''}`}
            className="relative rounded-full p-1 transition hover:bg-white/15"
          >
            <Bell size={22} aria-hidden />
            {announcements.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                {announcements.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('infos')}
            aria-label="Mon profil"
            title={displayName}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-bold text-primary transition hover:ring-2 hover:ring-white/60"
          >
            {initialsOf(displayName, 'ET')}
          </button>
        </div>
      </header>
      <div className="flex h-full min-h-0 pt-16">
        <Sidebar
          menuCategories={menuCategories}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onLogout={handleLogout}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          onCloseSidebar={() => setSidebarOpen(false)}
          profile={{
            name: displayName,
            subtitle: [user.section, user.campus].filter(Boolean).join(' · ') || user.email || '',
            initials: initialsOf(displayName, 'ET'),
          }}
          onProfile={() => setActiveTab('infos')}
        />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1500px] p-5 lg:p-7">
            {demo && !loading && <DemoBanner onRetry={isDemoSession() ? undefined : load} retrying={loading} />}
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;
