import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Users, FileText, AlertCircle, Save, Clock, Search,
  Calendar, Megaphone, ShieldAlert, Plus, Home,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';

import ProfessorSidebar from '../components/ProfessorSidebar';
import StatCard from '../components/StatCard';
import AlertMessage from '../components/AlertMessage';
import FormCard from '../components/FormCard';
import FormField from '../components/FormField';
import SubmitButton from '../components/SubmitButton';
import LoadingSpinner from '../components/LoadingSpinner';
import DemoBanner from '../components/DemoBanner';
import { professorService } from '../services/professorService';
import { clearSession, initialsOf, isBackendUnavailable, isDemoSession, readStoredUser } from '../services/apiClient';
import { demoModules, demoStudents } from '../services/demoData';

// Illustrative only — labelled as such in the UI until the backend exposes
// real per-module averages.
const exampleAverages = [
  { module: 'BDD', average: 14.2 },
  { module: 'Java', average: 11.8 },
  { module: 'Réseaux', average: 13.5 },
  { module: 'English', average: 15.1 },
  { module: 'Comm.', average: 16.0 },
  { module: 'Big Data', average: 12.3 },
];

const tabTitles = {
  home: 'Tableau de bord',
  students: 'Gérer les étudiants',
  modules: 'Mes modules',
  grades: 'Notes & absences',
  attendance: 'Assiduité',
  schedule: 'Emploi du temps',
  announcements: 'Annonces',
  discipline: 'Discipline',
};

const emptyStudent = { full_name: '', email: '', password: '' };

const ProfessorDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [students, setStudents] = useState(() => (isDemoSession() ? demoStudents : []));
  const [modules, setModules] = useState(() => (isDemoSession() ? demoModules : []));
  const [loading, setLoading] = useState(() => !isDemoSession());
  const [demo, setDemo] = useState(() => isDemoSession());
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const user = useMemo(() => readStoredUser(), []);
  const displayName = user.full_name || user.name || 'Enseignant';

  const [studentCreateForm, setStudentCreateForm] = useState(emptyStudent);
  const [studentEditId, setStudentEditId] = useState(null);
  const [studentEditForm, setStudentEditForm] = useState(emptyStudent);
  const [gradeForm, setGradeForm] = useState({ student_id: '', module_id: '', mark: '', exam_type: 'CC', semester: 'S1' });
  const [absenceForm, setAbsenceForm] = useState({
    student_id: '', module_id: '', date: new Date().toISOString().split('T')[0], status: 'unjustified', reason: '',
  });
  const [calendarForm, setCalendarForm] = useState({ module_id: '', day: 'Monday', start_time: '08:30', end_time: '10:20', room: '' });
  const [announcementForm, setAnnouncementForm] = useState({ title: '', content: '', type: 'general' });
  const [disciplineForm, setDisciplineForm] = useState({ student_id: '', type: 'warning', reason: '' });

  const fetchAll = useCallback(async () => {
    try {
      const [studentsRes, modulesRes] = await Promise.all([
        professorService.getStudents(),
        professorService.getModules(),
      ]);
      return {
        ok: true,
        students: studentsRes.data?.data || studentsRes.data || [],
        modules: modulesRes.data?.data || modulesRes.data || [],
      };
    } catch (err) {
      return {
        ok: false,
        unavailable: isBackendUnavailable(err),
        unauthorized: err.response?.status === 401,
        message: err.response?.data?.message,
      };
    }
  }, []);

  const applyResult = useCallback(
    (result) => {
      if (result.ok) {
        setStudents(result.students);
        setModules(result.modules);
        setDemo(false);
      } else if (result.unavailable) {
        setStudents(demoStudents);
        setModules(demoModules);
        setDemo(true);
      } else if (result.unauthorized) {
        clearSession();
        navigate('/login', { replace: true });
      } else {
        setError(result.message || 'Erreur lors du chargement des données.');
      }
      setLoading(false);
    },
    [navigate],
  );

  const load = useCallback(async () => {
    setLoading(true);
    applyResult(await fetchAll());
  }, [applyResult, fetchAll]);

  useEffect(() => {
    if (isDemoSession()) return undefined;
    let cancelled = false;
    fetchAll().then((result) => {
      if (!cancelled) applyResult(result);
    });
    return () => { cancelled = true; };
  }, [applyResult, fetchAll]);

  const refreshStudents = async () => {
    const res = await professorService.getStudents();
    setStudents(res.data?.data || res.data || []);
  };

  /**
   * Runs a write against the backend, or — in demo mode — applies it locally
   * and says so, instead of pretending it was saved on a server.
   */
  const submit = async (e, requestFn, payload, { onDemo, reset, validate } = {}) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (validate) {
      const problem = validate();
      if (problem) { setError(problem); return; }
    }
    if (demo) {
      onDemo?.();
      reset?.();
      setSuccess('Mode démo : action appliquée localement, rien n’a été enregistré sur un serveur.');
      return;
    }
    try {
      const response = await requestFn(payload);
      if (response.data?.success === false) {
        setError(response.data.message || 'Une erreur est survenue.');
        return;
      }
      setSuccess(response.data?.message || 'Opération réussie !');
      await reset?.();
    } catch (err) {
      setError(
        isBackendUnavailable(err)
          ? 'Serveur injoignable : l’action n’a pas été enregistrée.'
          : err.response?.data?.message || 'Une erreur est survenue.',
      );
    }
  };

  const handleLogout = () => {
    clearSession();
    navigate('/login', { replace: true });
  };

  const studentOptions = [
    { value: '', label: 'Sélectionner un étudiant' },
    ...students.map((s) => ({ value: s.id, label: s.full_name })),
  ];
  const moduleOptions = [
    { value: '', label: 'Sélectionner un module' },
    ...modules.map((m) => ({ value: m.id, label: m.name })),
  ];
  const visibleStudents = students.filter((s) =>
    `${s.full_name} ${s.email}`.toLowerCase().includes(studentSearch.trim().toLowerCase()),
  );

  const absenceFields = (
    <>
      <FormField label="Étudiant" type="select" required value={absenceForm.student_id}
        onChange={(e) => setAbsenceForm({ ...absenceForm, student_id: e.target.value })} options={studentOptions} />
      {/* The module selector was missing here, so absences were sent with an empty module_id. */}
      <FormField label="Module" type="select" required value={absenceForm.module_id}
        onChange={(e) => setAbsenceForm({ ...absenceForm, module_id: e.target.value })} options={moduleOptions} />
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Date" type="date" required value={absenceForm.date}
          onChange={(e) => setAbsenceForm({ ...absenceForm, date: e.target.value })} />
        <FormField label="Statut" type="select" value={absenceForm.status}
          onChange={(e) => setAbsenceForm({ ...absenceForm, status: e.target.value })}
          options={[{ value: 'unjustified', label: 'Non justifiée' }, { value: 'justified', label: 'Justifiée' }]} />
      </div>
      <FormField label="Motif" type="textarea" rows={2} value={absenceForm.reason}
        onChange={(e) => setAbsenceForm({ ...absenceForm, reason: e.target.value })} placeholder="Optionnel…" />
    </>
  );

  const absenceSubmit = (e) =>
    submit(e, professorService.addAbsence, absenceForm, {
      reset: () => setAbsenceForm({ ...absenceForm, reason: '' }),
    });

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="animate-fade-in space-y-6">
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard title="Modules actifs" value={modules.length} icon={<BookOpen size={22} />} />
              <StatCard title="Étudiants" value={students.length} icon={<Users size={22} />} />
              <StatCard title="Annonces" value="—" hint="via l’onglet Annonces" icon={<Megaphone size={22} />} tone="amber" />
              <StatCard title="Mode" value={demo ? 'Démo' : 'Connecté'} icon={<AlertCircle size={22} />} tone={demo ? 'accent' : 'forest'} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="card p-6">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-primary">Moyennes par module</h3>
                    <p className="mt-0.5 text-xs text-muted">Données d’exemple — en attente des moyennes réelles du backend.</p>
                  </div>
                  <button type="button" onClick={() => setActiveTab('modules')} className="btn-ghost !px-3 !py-1.5 text-xs">
                    Voir mes modules
                  </button>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={exampleAverages} barSize={32}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e7dfca" />
                    <XAxis dataKey="module" tick={{ fontSize: 11, fill: '#575756' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 20]} tick={{ fontSize: 11, fill: '#575756' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: 12, border: '1px solid rgba(87,87,86,0.12)', fontSize: 12 }}
                      formatter={(value) => [`${value}/20`, 'Moyenne (exemple)']}
                    />
                    <Bar radius={[8, 8, 0, 0]} dataKey="average">
                      {exampleAverages.map((entry) => (
                        <Cell key={entry.module} fill={entry.average >= 14 ? '#22A86E' : entry.average >= 10 ? '#22A86E' : '#D73F16'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </section>

              <section className="card p-6">
                <h3 className="mb-4 font-display text-lg font-bold text-primary">Mes modules</h3>
                {modules.length ? (
                  <ul className="space-y-2">
                    {modules.slice(0, 5).map((mod) => (
                      <li key={mod.id} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition hover:bg-primary-50">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                          <BookOpen size={18} aria-hidden />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">{mod.name}</span>
                          <span className="block text-xs text-muted">{mod.code || `Module ${mod.id}`}</span>
                        </span>
                        <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-700">Actif</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm italic text-muted">Aucun module assigné pour le moment.</p>
                )}
              </section>
            </div>
          </div>
        );

      case 'modules':
        return (
          <div className="animate-fade-in">
            {modules.length ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {modules.map((mod) => (
                  <article key={mod.id} className="card p-6 transition hover:-translate-y-0.5 hover:shadow-lift">
                    <div className="mb-4 flex items-center gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary-50 text-primary">
                        <BookOpen size={20} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <h4 className="truncate font-bold text-ink">{mod.name}</h4>
                        <p className="text-xs text-muted">{mod.code || `Module ${mod.id}`}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted">
                      <span>{students.length} étudiant{students.length > 1 ? 's' : ''}</span>
                      <span className="rounded-full bg-primary-50 px-2 py-0.5 font-bold text-primary-700">Actif</span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="card p-8 text-center text-sm italic text-muted">Aucun module assigné pour le moment.</p>
            )}
          </div>
        );

      case 'students':
        return (
          <div className="animate-fade-in space-y-6">
            <FormCard title="Ajouter un étudiant" icon={<Users size={18} />} maxWidth="max-w-3xl">
              <form
                className="grid gap-4 md:grid-cols-3"
                onSubmit={(e) =>
                  submit(e, professorService.createStudent, studentCreateForm, {
                    onDemo: () =>
                      setStudents((prev) => [
                        ...prev,
                        { id: `demo-${Date.now()}`, full_name: studentCreateForm.full_name, email: studentCreateForm.email },
                      ]),
                    reset: async () => {
                      setStudentCreateForm(emptyStudent);
                      if (!demo) await refreshStudents();
                    },
                    validate: () =>
                      studentCreateForm.password.length < 6
                        ? 'Le mot de passe doit contenir au moins 6 caractères.'
                        : '',
                  })
                }
              >
                <FormField label="Nom complet" required value={studentCreateForm.full_name} autoComplete="name"
                  onChange={(e) => setStudentCreateForm({ ...studentCreateForm, full_name: e.target.value })} placeholder="Ex : Ahmed Benali" />
                <FormField label="Email" type="email" required value={studentCreateForm.email} autoComplete="email"
                  onChange={(e) => setStudentCreateForm({ ...studentCreateForm, email: e.target.value })} placeholder="etudiant@emsi.ma" />
                <FormField label="Mot de passe" type="password" required value={studentCreateForm.password} autoComplete="new-password"
                  onChange={(e) => setStudentCreateForm({ ...studentCreateForm, password: e.target.value })} placeholder="6 caractères min." />
                <div className="md:col-span-3">
                  <SubmitButton label="Ajouter l’étudiant" icon={<Plus size={18} />} />
                </div>
              </form>
            </FormCard>

            <section className="card p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-primary">
                  Étudiants <span className="text-sm font-sans font-medium text-muted">({visibleStudents.length}/{students.length})</span>
                </h3>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Rechercher un étudiant…"
                    aria-label="Rechercher un étudiant"
                    className="input !py-2 pl-9"
                  />
                </div>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-primary-900/10">
                <table className="min-w-full border-collapse bg-white text-sm">
                  <thead>
                    <tr className="bg-primary text-left text-cream">
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wider">Nom</th>
                      <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wider">Email</th>
                      <th scope="col" className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-primary-900/5">
                    {visibleStudents.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-4 py-10 text-center text-muted">
                          {students.length ? 'Aucun étudiant ne correspond à la recherche.' : 'Aucun étudiant pour le moment.'}
                        </td>
                      </tr>
                    ) : (
                      visibleStudents.map((s) => (
                        <tr key={s.id} className="transition hover:bg-primary-50/70">
                          <td className="px-4 py-3">
                            {studentEditId === s.id ? (
                              <input className="input !py-1.5" aria-label="Nom complet" value={studentEditForm.full_name}
                                onChange={(e) => setStudentEditForm({ ...studentEditForm, full_name: e.target.value })} />
                            ) : (
                              <span className="flex items-center gap-2.5 font-semibold text-ink">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary">
                                  {initialsOf(s.full_name, 'ET')}
                                </span>
                                {s.full_name}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted">
                            {studentEditId === s.id ? (
                              <input className="input !py-1.5" aria-label="Email" type="email" value={studentEditForm.email}
                                onChange={(e) => setStudentEditForm({ ...studentEditForm, email: e.target.value })} />
                            ) : (
                              s.email
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              {studentEditId === s.id ? (
                                <>
                                  <button
                                    type="button"
                                    className="btn-primary !px-3 !py-1.5 text-xs"
                                    onClick={async () => {
                                      setError(''); setSuccess('');
                                      if (demo) {
                                        setStudents((prev) => prev.map((x) => (x.id === s.id ? { ...x, ...studentEditForm, password: undefined } : x)));
                                        setSuccess('Mode démo : modification appliquée localement.');
                                      } else {
                                        try {
                                          await professorService.updateStudent(s.id, {
                                            full_name: studentEditForm.full_name,
                                            email: studentEditForm.email,
                                            ...(studentEditForm.password ? { password: studentEditForm.password } : {}),
                                          });
                                          await refreshStudents();
                                          setSuccess('Étudiant mis à jour.');
                                        } catch (err) {
                                          setError(err.response?.data?.message || 'Erreur lors de la mise à jour.');
                                          return;
                                        }
                                      }
                                      setStudentEditId(null);
                                      setStudentEditForm(emptyStudent);
                                    }}
                                  >
                                    Enregistrer
                                  </button>
                                  <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs"
                                    onClick={() => { setStudentEditId(null); setStudentEditForm(emptyStudent); }}>
                                    Annuler
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs"
                                    onClick={() => {
                                      setStudentEditId(s.id);
                                      setStudentEditForm({ full_name: s.full_name || '', email: s.email || '', password: '' });
                                    }}>
                                    Modifier
                                  </button>
                                  <button
                                    type="button"
                                    className="rounded-xl bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-100"
                                    onClick={async () => {
                                      if (!window.confirm(`Supprimer ${s.full_name} ?`)) return;
                                      setError(''); setSuccess('');
                                      if (demo) {
                                        setStudents((prev) => prev.filter((x) => x.id !== s.id));
                                        setSuccess('Mode démo : suppression appliquée localement.');
                                        return;
                                      }
                                      try {
                                        await professorService.deleteStudent(s.id);
                                        await refreshStudents();
                                        setSuccess('Étudiant supprimé.');
                                      } catch (err) {
                                        setError(err.response?.data?.message || 'Erreur lors de la suppression.');
                                      }
                                    }}
                                  >
                                    Supprimer
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        );

      case 'grades':
        return (
          <div className="grid animate-fade-in gap-6 lg:grid-cols-2">
            <FormCard title="Saisie des notes" icon={<FileText size={18} />}>
              <form
                className="space-y-4"
                onSubmit={(e) =>
                  submit(e, professorService.upsertGrade, { ...gradeForm, mark: Number(gradeForm.mark) }, {
                    reset: () => setGradeForm({ ...gradeForm, mark: '' }),
                    validate: () => {
                      const mark = Number(gradeForm.mark);
                      return Number.isNaN(mark) || mark < 0 || mark > 20
                        ? 'La note doit être comprise entre 0 et 20.'
                        : '';
                    },
                  })
                }
              >
                <FormField label="Étudiant" type="select" required value={gradeForm.student_id}
                  onChange={(e) => setGradeForm({ ...gradeForm, student_id: e.target.value })} options={studentOptions} />
                <FormField label="Module" type="select" required value={gradeForm.module_id}
                  onChange={(e) => setGradeForm({ ...gradeForm, module_id: e.target.value })} options={moduleOptions} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField label="Note (0–20)" type="number" step="0.25" min="0" max="20" required value={gradeForm.mark}
                    onChange={(e) => setGradeForm({ ...gradeForm, mark: e.target.value })} placeholder="15.5" />
                  <FormField label="Type d’évaluation" type="select" value={gradeForm.exam_type}
                    onChange={(e) => setGradeForm({ ...gradeForm, exam_type: e.target.value })}
                    options={[{ value: 'CC', label: 'Contrôle continu' }, { value: 'Exam', label: 'Examen final' }]} />
                </div>
                <FormField label="Semestre" type="select" value={gradeForm.semester}
                  onChange={(e) => setGradeForm({ ...gradeForm, semester: e.target.value })}
                  options={[{ value: 'S1', label: 'Semestre 1' }, { value: 'S2', label: 'Semestre 2' }]} />
                <SubmitButton label="Enregistrer la note" icon={<Save size={18} />} />
              </form>
            </FormCard>

            <FormCard title="Saisie des absences" icon={<Clock size={18} />}>
              <form className="space-y-4" onSubmit={absenceSubmit}>
                {absenceFields}
                <SubmitButton label="Enregistrer l’absence" icon={<Save size={18} />} variant="accent" />
              </form>
            </FormCard>
          </div>
        );

      case 'attendance':
        return (
          <div className="animate-fade-in">
            <FormCard title="Mettre à jour l’assiduité" icon={<Clock size={18} />} maxWidth="max-w-2xl">
              <form className="space-y-4" onSubmit={absenceSubmit}>
                {absenceFields}
                <SubmitButton label="Enregistrer l’absence" icon={<Save size={18} />} variant="accent" />
              </form>
            </FormCard>
          </div>
        );

      case 'schedule':
        return (
          <div className="animate-fade-in">
            <FormCard title="Ajouter une séance" icon={<Calendar size={18} />}>
              <form
                className="grid gap-5 md:grid-cols-3"
                onSubmit={(e) =>
                  submit(e, professorService.addSchedule, calendarForm, {
                    reset: () => setCalendarForm({ ...calendarForm, room: '' }),
                    validate: () =>
                      calendarForm.end_time <= calendarForm.start_time
                        ? 'L’heure de fin doit être après l’heure de début.'
                        : '',
                  })
                }
              >
                <FormField label="Module" type="select" required value={calendarForm.module_id}
                  onChange={(e) => setCalendarForm({ ...calendarForm, module_id: e.target.value })} options={moduleOptions} />
                <FormField label="Jour" type="select" value={calendarForm.day}
                  onChange={(e) => setCalendarForm({ ...calendarForm, day: e.target.value })}
                  options={[
                    { value: 'Monday', label: 'Lundi' }, { value: 'Tuesday', label: 'Mardi' },
                    { value: 'Wednesday', label: 'Mercredi' }, { value: 'Thursday', label: 'Jeudi' },
                    { value: 'Friday', label: 'Vendredi' },
                  ]} />
                <FormField label="Salle" required value={calendarForm.room}
                  onChange={(e) => setCalendarForm({ ...calendarForm, room: e.target.value })} placeholder="Ex : Salle 104" />
                <FormField label="Début" type="select" value={calendarForm.start_time}
                  onChange={(e) => setCalendarForm({ ...calendarForm, start_time: e.target.value })}
                  options={['08:30', '10:30', '13:30', '15:30'].map((t) => ({ value: t, label: t }))} />
                <FormField label="Fin" type="select" value={calendarForm.end_time}
                  onChange={(e) => setCalendarForm({ ...calendarForm, end_time: e.target.value })}
                  options={['10:20', '12:20', '15:20', '17:20'].map((t) => ({ value: t, label: t }))} />
                <div className="flex items-end">
                  <SubmitButton label="Ajouter la séance" icon={<Plus size={18} />} />
                </div>
              </form>
            </FormCard>
          </div>
        );

      case 'announcements':
        return (
          <div className="animate-fade-in">
            <FormCard title="Publier une annonce" icon={<Megaphone size={18} />} maxWidth="mx-auto max-w-2xl">
              <form
                className="space-y-4"
                onSubmit={(e) =>
                  submit(e, professorService.addAnnouncement, announcementForm, {
                    reset: () => setAnnouncementForm({ title: '', content: '', type: 'general' }),
                  })
                }
              >
                <FormField label="Titre de l’annonce" required value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })} placeholder="Ex : Report d’examen" />
                <FormField label="Type d’annonce" type="select" value={announcementForm.type}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, type: e.target.value })}
                  options={[
                    { value: 'general', label: 'Général' },
                    { value: 'exam', label: 'Examen / rattrapage' },
                    { value: 'event', label: 'Événement' },
                  ]} />
                <FormField label="Message" type="textarea" required rows={4} value={announcementForm.content}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, content: e.target.value })} placeholder="Détails de l’annonce…" />
                <SubmitButton label="Publier l’annonce" icon={<Megaphone size={18} />} variant="accent" />
              </form>
            </FormCard>
          </div>
        );

      case 'discipline':
        return (
          <div className="animate-fade-in">
            <FormCard title="Mesure disciplinaire" icon={<ShieldAlert size={18} />} maxWidth="mx-auto max-w-2xl">
              <form
                className="space-y-4"
                onSubmit={(e) =>
                  submit(e, professorService.addDiscipline, disciplineForm, {
                    reset: () => setDisciplineForm({ student_id: '', type: 'warning', reason: '' }),
                  })
                }
              >
                <FormField label="Étudiant concerné" type="select" required value={disciplineForm.student_id}
                  onChange={(e) => setDisciplineForm({ ...disciplineForm, student_id: e.target.value })} options={studentOptions} />
                <FormField label="Nature de la mesure" type="select" value={disciplineForm.type}
                  onChange={(e) => setDisciplineForm({ ...disciplineForm, type: e.target.value })}
                  options={[
                    { value: 'warning', label: 'Avertissement' },
                    { value: 'remark', label: 'Remarque' },
                    { value: 'suspension', label: 'Exclusion temporaire' },
                  ]} />
                <FormField label="Motif détaillé" type="textarea" required rows={4} value={disciplineForm.reason}
                  onChange={(e) => setDisciplineForm({ ...disciplineForm, reason: e.target.value })} placeholder="Raison de la mesure…" />
                <SubmitButton label="Enregistrer la mesure" icon={<ShieldAlert size={18} />} variant="danger" />
              </form>
            </FormCard>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-cream">
      <ProfessorSidebar
        activeTab={activeTab}
        onTabChange={(tab) => { setActiveTab(tab); setError(''); setSuccess(''); }}
        onLogout={handleLogout}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onCloseSidebar={() => setSidebarOpen(false)}
      />

      <main className="min-w-0 flex-1 overflow-y-auto">
        <header className="sticky top-0 z-30 border-b border-primary-900/10 bg-cream/90 px-5 py-4 pl-16 backdrop-blur lg:px-8 lg:pl-8">
          <nav aria-label="Fil d’Ariane" className="flex items-center gap-1.5 text-xs font-medium text-muted">
            <Home size={14} aria-hidden />
            <span>Espace enseignant</span>
            <span aria-hidden>/</span>
            <span className="font-bold text-accent-dark">{tabTitles[activeTab]}</span>
          </nav>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-bold text-primary">{tabTitles[activeTab]}</h1>
            <div className="flex items-center gap-3">
              <span className="hidden text-sm font-medium text-muted md:block">{displayName} · 2025/2026</span>
              {demo && (
                <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">Démo</span>
              )}
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-cream shadow-card" title={displayName}>
                {initialsOf(displayName, 'EN')}
              </span>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-6xl p-5 lg:p-8">
          {loading ? (
            <LoadingSpinner label="Chargement de l’espace enseignant…" />
          ) : (
            <>
              {demo && <DemoBanner onRetry={isDemoSession() ? undefined : load} />}
              <AlertMessage type="error" message={error} onDismiss={() => setError('')} />
              <AlertMessage type="success" message={success} onDismiss={() => setSuccess('')} />
              {renderContent()}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default ProfessorDashboard;
