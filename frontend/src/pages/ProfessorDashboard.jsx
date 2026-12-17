import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, Users, FileText, AlertCircle, Save, Clock,
  Calendar, Megaphone, ShieldAlert, Plus
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

import ProfessorSidebar from '../components/ProfessorSidebar';
import StatCard from '../components/StatCard';
import AlertMessage from '../components/AlertMessage';
import FormCard from '../components/FormCard';
import FormField from '../components/FormField';
import SubmitButton from '../components/SubmitButton';
import LoadingSpinner from '../components/LoadingSpinner';
import { professorService } from '../services/professorService';

const gradeDistributionData = [
  { module: 'SQL Server', average: 14.2 },
  { module: 'Java', average: 11.8 },
  { module: 'Réseaux', average: 13.5 },
  { module: 'English', average: 15.1 },
  { module: 'Comm. Pro.', average: 16.0 },
  { module: 'Big Data', average: 12.3 },
];

const ProfessorDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [students, setStudents] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));

  const [studentCreateForm, setStudentCreateForm] = useState({
    full_name: '',
    email: '',
    password: ''
  });
  const [studentEditId, setStudentEditId] = useState(null);
  const [studentEditForm, setStudentEditForm] = useState({
    full_name: '',
    email: '',
    password: ''
  });

  const [gradeForm, setGradeForm] = useState({
    type: 'grade', student_id: '', module_id: '', mark: '', exam_type: 'CC', semester: 'S1'
  });
  const [absenceForm, setAbsenceForm] = useState({
    type: 'absence', student_id: '', module_id: '',
    date: new Date().toISOString().split('T')[0], status: 'unjustified', reason: ''
  });
  const [calendarForm, setCalendarForm] = useState({
    module_id: '', day: 'Monday', start_time: '08:30', end_time: '10:20', room: ''
  });
  const [announcementForm, setAnnouncementForm] = useState({
    title: '', content: '', type: 'general'
  });
  const [disciplineForm, setDisciplineForm] = useState({
    student_id: '', type: 'warning', reason: ''
  });

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [studentsRes, modulesRes] = await Promise.all([
        professorService.getStudents(),
        professorService.getModules()
      ]);
      setStudents(studentsRes.data.data);
      setModules(modulesRes.data.data);
    } catch (err) {
      setError('Erreur lors du chargement des données.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const refreshStudents = async () => {
    const studentsRes = await professorService.getStudents();
    setStudents(studentsRes.data.data);
  };

  const handleFormSubmit = async (e, requestFn, data, resetForm) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const response = await requestFn(data);
      if (response.data?.success) {
        setSuccess(response.data.message || 'Opération réussie !');
        resetForm();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Une erreur est survenue.');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/login');
  };

  const studentOptions = [
    { value: '', label: 'Sélectionner un étudiant' },
    ...students.map(s => ({ value: s.id, label: s.full_name }))
  ];
  const moduleOptions = [
    { value: '', label: 'Sélectionner un module' },
    ...modules.map(m => ({ value: m.id, label: m.name }))
  ];

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-[#f8fafc]">
      <LoadingSpinner />
    </div>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <div className="space-y-8 animate-fade-in">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
              <StatCard
                title="Active Modules"
                value={modules.length || 4}
                icon={<BookOpen size={24} />}
              />
              <StatCard
                title="Total Students"
                value={students.length || 120}
                icon={<Users size={24} />}
              />
              <StatCard
                title="Exams Created"
                value={3}
                icon={<FileText size={24} />}
              />
              <StatCard
                title="Pending Validations"
                value={1}
                icon={<AlertCircle size={24} />}
                accent
                accentColor="orange"
              />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Grade Distribution Chart */}
              <div className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-bold text-primary">Grade Distribution</h3>
                    <p className="text-xs text-gray-400 mt-1">Average grades per module</p>
                  </div>
                  <button className="px-4 py-2 bg-orange-500 text-white text-xs font-bold rounded-xl hover:bg-orange-600 transition-all shadow-sm">
                    Check Now
                  </button>
                </div>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={gradeDistributionData} barSize={32}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="module" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 20]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.08)', fontSize: '12px' }}
                      formatter={(value) => [`${value}/20`, 'Average']}
                    />
                    <Bar radius={[8, 8, 0, 0]} dataKey="average">
                      {gradeDistributionData.map((entry, index) => (
                        <Cell key={index} fill={entry.average >= 14 ? '#1b72d2' : entry.average >= 10 ? '#3b82f6' : '#f97316'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Quick Actions / Upcoming */}
              <div className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-gray-100">
                <h3 className="text-lg font-bold text-primary mb-4">Upcoming Schedule</h3>
                <div className="space-y-3">
                  {[
                    { time: '08:30', module: 'SQL Server', room: 'Salle LI23', day: 'Monday' },
                    { time: '10:30', module: 'Java EE', room: 'Salle TP 12', day: 'Monday' },
                    { time: '13:30', module: 'Réseaux', room: 'Labo Res 3', day: 'Wednesday' },
                    { time: '08:30', module: 'Big Data', room: 'Salle Info 5', day: 'Thursday' },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-4 p-3 rounded-2xl hover:bg-gray-50 transition-colors">
                      <div className="w-12 h-12 rounded-xl bg-blue-50 flex flex-col items-center justify-center text-primary">
                        <span className="text-[10px] font-bold leading-none">{item.day.slice(0, 3)}</span>
                        <span className="text-xs font-extrabold">{item.time}</span>
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-800">{item.module}</p>
                        <p className="text-xs text-gray-400">{item.room}</p>
                      </div>
                      <div className="w-2 h-2 rounded-full bg-green-400"></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );

      case 'modules':
        return (
          <div className="animate-fade-in">
            <h2 className="text-xl font-bold text-primary mb-6">My Modules</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(modules.length > 0 ? modules : [
                { id: 1, name: 'SQL Server', code: 'BD501' },
                { id: 2, name: 'Java EE', code: 'PROG402' },
                { id: 3, name: 'Réseaux Avancés', code: 'NET301' },
                { id: 4, name: 'Big Data', code: 'BD601' },
              ]).map((mod, i) => (
                <div key={mod.id || i} className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-gray-100 hover:shadow-[0_12px_40px_rgba(0,0,0,0.08)] transition-all">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-primary">
                      <BookOpen size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-800">{mod.name}</h4>
                      <p className="text-xs text-gray-400">{mod.code || `Module ${mod.id}`}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{students.length || 30} étudiants</span>
                    <span className="px-2 py-1 bg-green-50 text-green-600 rounded-lg font-semibold">Active</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'students':
        return (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-primary">Gérer Étudiants</h2>
              <button
                onClick={async () => {
                  setError('');
                  setSuccess('');
                  try {
                    await refreshStudents();
                    setSuccess('Liste mise à jour.');
                  } catch (err) {
                    setError(err.response?.data?.message || 'Erreur lors du rafraîchissement.');
                  }
                }}
                className="px-4 py-2 rounded-xl bg-white border border-gray-200 shadow-sm hover:shadow-md transition-all text-sm font-semibold text-gray-700"
              >
                Rafraîchir
              </button>
            </div>

            <FormCard title="Ajouter Étudiant" icon={<Users size={20} className="text-blue-600" />} maxWidth="max-w-3xl">
              <form
                onSubmit={(e) => handleFormSubmit(
                  e,
                  professorService.createStudent,
                  studentCreateForm,
                  async () => {
                    setStudentCreateForm({ full_name: '', email: '', password: '' });
                    await refreshStudents();
                  }
                )}
                className="grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <FormField
                  label="Nom complet"
                  type="text"
                  required
                  value={studentCreateForm.full_name}
                  onChange={(e) => setStudentCreateForm({ ...studentCreateForm, full_name: e.target.value })}
                  placeholder="Ex: Ahmed Benali"
                />
                <FormField
                  label="Email"
                  type="email"
                  required
                  value={studentCreateForm.email}
                  onChange={(e) => setStudentCreateForm({ ...studentCreateForm, email: e.target.value })}
                  placeholder="student@emsi.ma"
                />
                <FormField
                  label="Mot de passe"
                  type="password"
                  required
                  value={studentCreateForm.password}
                  onChange={(e) => setStudentCreateForm({ ...studentCreateForm, password: e.target.value })}
                  placeholder="min 6 chars"
                />
                <div className="md:col-span-3">
                  <SubmitButton label="Ajouter" icon={<Plus size={18} />} />
                </div>
              </form>
            </FormCard>

            <div className="bg-white rounded-3xl p-6 shadow-[0_8px_30px_rgba(0,0,0,0.04)] border border-gray-100">
              <h3 className="text-lg font-bold text-primary mb-4">Liste des Étudiants</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-primary text-white">
                      <th className="px-4 py-3 text-left font-semibold">Nom</th>
                      <th className="px-4 py-3 text-left font-semibold">Email</th>
                      <th className="px-4 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.length === 0 ? (
                      <tr>
                        <td className="px-4 py-6 text-center text-gray-500" colSpan={3}>Aucun étudiant</td>
                      </tr>
                    ) : (
                      students.map((s) => (
                        <tr key={s.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="px-4 py-3">
                            {studentEditId === s.id ? (
                              <input
                                className="w-full px-3 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-[#003366]"
                                value={studentEditForm.full_name}
                                onChange={(e) => setStudentEditForm({ ...studentEditForm, full_name: e.target.value })}
                              />
                            ) : (
                              <span className="font-semibold text-gray-800">{s.full_name}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {studentEditId === s.id ? (
                              <input
                                className="w-full px-3 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-[#003366]"
                                value={studentEditForm.email}
                                onChange={(e) => setStudentEditForm({ ...studentEditForm, email: e.target.value })}
                              />
                            ) : (
                              <span className="text-gray-600">{s.email}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-2">
                              {studentEditId === s.id ? (
                                <>
                                  <button
                                    onClick={async () => {
                                      setError('');
                                      setSuccess('');
                                      try {
                                        await professorService.updateStudent(s.id, {
                                          full_name: studentEditForm.full_name,
                                          email: studentEditForm.email,
                                          ...(studentEditForm.password ? { password: studentEditForm.password } : {})
                                        });
                                        await refreshStudents();
                                        setStudentEditId(null);
                                        setStudentEditForm({ full_name: '', email: '', password: '' });
                                        setSuccess('Étudiant mis à jour.');
                                      } catch (err) {
                                        setError(err.response?.data?.message || 'Erreur lors de la mise à jour.');
                                      }
                                    }}
                                    className="px-3 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-blue-900 transition-all"
                                  >
                                    Enregistrer
                                  </button>
                                  <button
                                    onClick={() => {
                                      setStudentEditId(null);
                                      setStudentEditForm({ full_name: '', email: '', password: '' });
                                    }}
                                    className="px-3 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition-all"
                                  >
                                    Annuler
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    onClick={() => {
                                      setStudentEditId(s.id);
                                      setStudentEditForm({ full_name: s.full_name || '', email: s.email || '', password: '' });
                                    }}
                                    className="px-3 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition-all"
                                  >
                                    Modifier
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (!confirm('Supprimer cet étudiant ?')) return;
                                      setError('');
                                      setSuccess('');
                                      try {
                                        await professorService.deleteStudent(s.id);
                                        await refreshStudents();
                                        setSuccess('Étudiant supprimé.');
                                      } catch (err) {
                                        setError(err.response?.data?.message || 'Erreur lors de la suppression.');
                                      }
                                    }}
                                    className="px-3 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 transition-all"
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
            </div>
          </div>
        );

      case 'grades':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
            <FormCard title="Saisie des Notes" icon={<FileText size={20} className="text-blue-600" />}>
              <form
                onSubmit={(e) => handleFormSubmit(
                  e,
                  professorService.upsertGrade,
                  {
                    student_id: gradeForm.student_id,
                    module_id: gradeForm.module_id,
                    mark: gradeForm.mark,
                    exam_type: gradeForm.exam_type,
                    semester: gradeForm.semester
                  },
                  () => setGradeForm({ ...gradeForm, mark: '' })
                )}
                className="space-y-4"
              >
                <FormField label="Étudiant" type="select" required value={gradeForm.student_id} onChange={e => setGradeForm({ ...gradeForm, student_id: e.target.value })} options={studentOptions} />
                <FormField label="Module" type="select" required value={gradeForm.module_id} onChange={e => setGradeForm({ ...gradeForm, module_id: e.target.value })} options={moduleOptions} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField label="Note (0-20)" type="number" step="0.25" min="0" max="20" required value={gradeForm.mark} onChange={e => setGradeForm({ ...gradeForm, mark: e.target.value })} placeholder="15.5" />
                  <FormField label="Type Examen" type="select" value={gradeForm.exam_type} onChange={e => setGradeForm({ ...gradeForm, exam_type: e.target.value })} options={[{ value: 'CC', label: 'CC' }, { value: 'Exam', label: 'Final' }]} />
                </div>
                <SubmitButton label="Enregistrer la Note" icon={<Save size={18} />} />
              </form>
            </FormCard>
            <FormCard title="Saisie des Absences" icon={<Clock size={20} className="text-orange-600" />}>
              <form
                onSubmit={(e) => handleFormSubmit(
                  e,
                  professorService.addAbsence,
                  {
                    student_id: absenceForm.student_id,
                    module_id: absenceForm.module_id,
                    date: absenceForm.date,
                    status: absenceForm.status,
                    reason: absenceForm.reason
                  },
                  () => setAbsenceForm({ ...absenceForm, reason: '' })
                )}
                className="space-y-4"
              >
                <FormField label="Étudiant" type="select" required value={absenceForm.student_id} onChange={e => setAbsenceForm({ ...absenceForm, student_id: e.target.value })} options={studentOptions} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField label="Date" type="date" required value={absenceForm.date} onChange={e => setAbsenceForm({ ...absenceForm, date: e.target.value })} />
                  <FormField label="Statut" type="select" value={absenceForm.status} onChange={e => setAbsenceForm({ ...absenceForm, status: e.target.value })} options={[{ value: 'unjustified', label: 'Non Justifiée' }, { value: 'justified', label: 'Justifiée' }]} />
                </div>
                <FormField label="Motif" type="textarea" rows={2} value={absenceForm.reason} onChange={e => setAbsenceForm({ ...absenceForm, reason: e.target.value })} placeholder="Optionnel..." />
                <SubmitButton label="Enregistrer l'Absence" icon={<Save size={18} />} bgColor="bg-orange-600" hoverColor="hover:bg-orange-700" />
              </form>
            </FormCard>
          </div>
        );

      case 'attendance':
        return (
          <div className="animate-fade-in">
            <FormCard title="Update Attendance" icon={<Clock size={20} className="text-orange-600" />}>
              <form
                onSubmit={(e) => handleFormSubmit(
                  e,
                  professorService.addAbsence,
                  {
                    student_id: absenceForm.student_id,
                    module_id: absenceForm.module_id,
                    date: absenceForm.date,
                    status: absenceForm.status,
                    reason: absenceForm.reason
                  },
                  () => setAbsenceForm({ ...absenceForm, reason: '' })
                )}
                className="space-y-4 max-w-2xl"
              >
                <FormField label="Étudiant" type="select" required value={absenceForm.student_id} onChange={e => setAbsenceForm({ ...absenceForm, student_id: e.target.value })} options={studentOptions} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField label="Date" type="date" required value={absenceForm.date} onChange={e => setAbsenceForm({ ...absenceForm, date: e.target.value })} />
                  <FormField label="Statut" type="select" value={absenceForm.status} onChange={e => setAbsenceForm({ ...absenceForm, status: e.target.value })} options={[{ value: 'unjustified', label: 'Non Justifiée' }, { value: 'justified', label: 'Justifiée' }]} />
                </div>
                <FormField label="Motif" type="textarea" rows={2} value={absenceForm.reason} onChange={e => setAbsenceForm({ ...absenceForm, reason: e.target.value })} placeholder="Optionnel..." />
                <SubmitButton label="Enregistrer l'Absence" icon={<Save size={18} />} bgColor="bg-orange-600" hoverColor="hover:bg-orange-700" />
              </form>
            </FormCard>
          </div>
        );

      case 'schedule':
        return (
          <div className="animate-fade-in">
            <FormCard title="Gestion de l'Emploi du Temps" icon={<Calendar size={20} className="text-blue-600" />}>
              <form
                onSubmit={(e) => handleFormSubmit(
                  e,
                  professorService.addSchedule,
                  calendarForm,
                  () => setCalendarForm({ ...calendarForm, room: '' })
                )}
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
              >
                <FormField label="Module" type="select" required value={calendarForm.module_id} onChange={e => setCalendarForm({ ...calendarForm, module_id: e.target.value })} options={[{ value: '', label: 'Sélectionner' }, ...modules.map(m => ({ value: m.id, label: m.name }))]} />
                <FormField label="Jour" type="select" value={calendarForm.day} onChange={e => setCalendarForm({ ...calendarForm, day: e.target.value })} options={[{ value: 'Monday', label: 'Lundi' }, { value: 'Tuesday', label: 'Mardi' }, { value: 'Wednesday', label: 'Mercredi' }, { value: 'Thursday', label: 'Jeudi' }, { value: 'Friday', label: 'Vendredi' }]} />
                <FormField label="Début" type="select" value={calendarForm.start_time} onChange={e => setCalendarForm({ ...calendarForm, start_time: e.target.value })} options={[{ value: '08:30', label: '08:30' }, { value: '10:30', label: '10:30' }, { value: '13:30', label: '13:30' }, { value: '15:30', label: '15:30' }]} />
                <FormField label="Fin" type="select" value={calendarForm.end_time} onChange={e => setCalendarForm({ ...calendarForm, end_time: e.target.value })} options={[{ value: '10:20', label: '10:20' }, { value: '12:20', label: '12:20' }, { value: '15:20', label: '15:20' }, { value: '17:20', label: '17:20' }]} />
                <FormField label="Salle" type="text" required value={calendarForm.room} onChange={e => setCalendarForm({ ...calendarForm, room: e.target.value })} placeholder="Ex: Salle 104" />
                <div className="flex items-end">
                  <SubmitButton label="Ajouter Séance" icon={<Plus size={18} />} />
                </div>
              </form>
            </FormCard>
          </div>
        );

      case 'announcements':
        return (
          <div className="animate-fade-in">
            <FormCard title="Publier une Annonce" icon={<Megaphone size={20} className="text-yellow-600" />} maxWidth="max-w-2xl mx-auto">
              <form
                onSubmit={(e) => handleFormSubmit(
                  e,
                  professorService.addAnnouncement,
                  announcementForm,
                  () => setAnnouncementForm({ title: '', content: '', type: 'general' })
                )}
                className="space-y-4"
              >
                <FormField label="Titre de l'annonce" type="text" required value={announcementForm.title} onChange={e => setAnnouncementForm({ ...announcementForm, title: e.target.value })} placeholder="Ex: Report d'examen" />
                <FormField label="Type d'annonce" type="select" value={announcementForm.type} onChange={e => setAnnouncementForm({ ...announcementForm, type: e.target.value })} options={[{ value: 'general', label: 'Général' }, { value: 'exam', label: 'Examen' }, { value: 'event', label: 'Événement' }]} />
                <FormField label="Message" type="textarea" required rows={4} value={announcementForm.content} onChange={e => setAnnouncementForm({ ...announcementForm, content: e.target.value })} placeholder="Détails de l'annonce..." />
                <SubmitButton label="Publier l'Annonce" icon={<Megaphone size={18} />} bgColor="bg-yellow-500" hoverColor="hover:bg-yellow-600" />
              </form>
            </FormCard>
          </div>
        );

      case 'discipline':
        return (
          <div className="animate-fade-in">
            <FormCard title="Mesure Disciplinaire" icon={<ShieldAlert size={20} className="text-red-600" />} maxWidth="max-w-2xl mx-auto">
              <form
                onSubmit={(e) => handleFormSubmit(
                  e,
                  professorService.addDiscipline,
                  disciplineForm,
                  () => setDisciplineForm({ ...disciplineForm, reason: '' })
                )}
                className="space-y-4"
              >
                <FormField label="Étudiant concerné" type="select" required value={disciplineForm.student_id} onChange={e => setDisciplineForm({ ...disciplineForm, student_id: e.target.value })} options={[{ value: '', label: 'Sélectionner' }, ...students.map(s => ({ value: s.id, label: s.full_name }))]} />
                <FormField label="Nature de la mesure" type="select" value={disciplineForm.type} onChange={e => setDisciplineForm({ ...disciplineForm, type: e.target.value })} options={[{ value: 'warning', label: 'Avertissement' }, { value: 'remark', label: 'Remarque' }, { value: 'suspension', label: 'Exclusion temporaire' }]} />
                <FormField label="Motif détaillé" type="textarea" required rows={4} value={disciplineForm.reason} onChange={e => setDisciplineForm({ ...disciplineForm, reason: e.target.value })} placeholder="Raison de la sanction..." />
                <SubmitButton label="Enregistrer la Sanction" icon={<ShieldAlert size={18} />} bgColor="bg-red-600" hoverColor="hover:bg-red-700" />
              </form>
            </FormCard>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen bg-[#f8fafc] font-sans">
      {/* Sidebar */}
      <ProfessorSidebar
        activeTab={activeTab}
        onTabChange={(tab) => { setActiveTab(tab); setError(''); setSuccess(''); }}
        onLogout={handleLogout}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        user={user}
      />

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Header */}
        <header className="bg-white border-b border-gray-100 px-6 lg:px-10 py-5 sticky top-0 z-30 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-primary capitalize">
                {activeTab === 'home' ? 'Dashboard' : activeTab === 'grades' ? 'Grades & Attendance' : activeTab === 'attendance' ? 'Update Attendance' : activeTab === 'schedule' ? 'Schedule' : activeTab === 'announcements' ? 'Announcements' : activeTab === 'discipline' ? 'Discipline' : activeTab === 'modules' ? 'My Modules' : 'Dashboard'}
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">Academic Year 2025/2026</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500 font-medium hidden md:block">
                {user?.full_name || 'Professor'}
              </span>
              <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white text-sm font-bold shadow-md">
                {user?.full_name ? user.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'PR'}
              </div>
            </div>
          </div>
        </header>

        {/* Content */}
        <div className="p-6 lg:p-10">
          <AlertMessage type="error" message={error} />
          <AlertMessage type="success" message={success} />
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default ProfessorDashboard;
