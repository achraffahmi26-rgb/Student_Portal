import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  LayoutDashboard, User, Calendar, AlertTriangle,
  BookOpen, Clock, FileText, GraduationCap,
  Award, TrendingUp, Users, Settings, Home,
  CheckCircle, XCircle, ShieldAlert, Save
} from 'lucide-react';

import emsiLogo from '../assets/emsi_logo.png';
import Sidebar from '../components/Sidebar';
import LoadingSpinner from '../components/LoadingSpinner';
import DataTable from '../components/DataTable';

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState('calendrier');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const [grades, setGrades] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [disciplines, setDisciplines] = useState([]);
  const [stats, setStats] = useState({ average: 0, totalAbsences: 0, unjustifiedAbsences: 0 });
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || '{}'));

  // Menu Categories with Lucide Icons
  const menuCategories = [
    {
      title: 'Général',
      items: [
        { id: 'infos', label: 'Informations générales', icon: <User size={20} /> },
        { id: 'calendrier', label: 'Calendrier', icon: <Calendar size={20} /> },
        { id: 'discipline', label: 'Mesures disciplinaires', icon: <AlertTriangle size={20} /> }
      ]
    },
    {
      title: 'Semestre 2',
      items: [
        { id: 'notes-s2', label: 'Notes pédagogiques S2', icon: <FileText size={20} /> },
        { id: 'assiduite-s2', label: 'Absences aux cours S2', icon: <Clock size={20} /> }
      ]
    },
    {
      title: 'Semestre 1',
      items: [
        { id: 'assiduite-s1', label: 'Absences aux cours S1', icon: <Clock size={20} /> },
        { id: 'assiduite-controles-s1', label: 'Absences aux contrôles S1', icon: <Clock size={20} /> },
        { id: 'assiduite-examens-s1', label: 'Absences aux examens S1', icon: <Clock size={20} /> },
        { id: 'fraudes-s1', label: 'Fraudes S1', icon: <ShieldAlert size={20} /> },
        { id: 'resultats', label: 'Relevé de notes S1', icon: <Award size={20} /> }
      ]
    }
  ];

  // Fetch data from backend with error handling
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const headers = { 'Authorization': `Bearer ${token}` };

        const statusRes = await axios.get('http://localhost:3000/api/student/my-status', { headers });

        if (statusRes.data.success) {
          const { grades, absences, disciplines, announcements, schedules, stats } = statusRes.data.data;
          setGrades(grades || []);
          setAttendance(absences || []);
          setDisciplines(disciplines || []);
          setAnnouncements(announcements || []);
          setSchedule(schedules || []);
          setStats(stats || { average: 0, totalAbsences: 0, unjustifiedAbsences: 0 });
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  // Logout function
  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    navigate('/login');
  };

  // Get breadcrumb text
  const getBreadcrumbText = () => {
    const item = menuCategories.flatMap(cat => cat.items).find(i => i.id === activeTab);
    return item ? item.label : 'Tableau de Bord';
  };

  // Render content based on active tab
  const renderContent = () => {
    switch (activeTab) {
      case 'infos':
        return (
          <div className="animate-fade-in">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-8 rounded-xl border-l-4 border-primary">
              <h3 className="text-2xl font-bold text-primary mb-6">Informations Générales</h3>

              {/* Profile Header */}
              <div className="flex items-center gap-6 mb-8 pb-6 border-b border-blue-200">
                <div className="w-24 h-24 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold border-4 border-white shadow-sm">
                  FA
                </div>
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">FAHMI Achraf</h2>
                  <p className="text-lg text-gray-600">Ingénierie Informatique et Réseaux</p>
                  <p className="text-sm text-gray-500 font-medium">3IIRC G6 - G61</p>
                </div>
              </div>

              {/* Information Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                  <h4 className="text-sm font-semibold text-primary mb-3">Informations Personnelles</h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-500">Nom complet:</span>
                      <p className="font-semibold text-gray-800">FAHMI Achraf</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Email:</span>
                      <p className="font-semibold text-gray-800">abdo@gmail.com</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Téléphone:</span>
                      <p className="font-semibold text-gray-800">+212633119939</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Date de naissance:</span>
                      <p className="font-semibold text-gray-800">26/07/2004</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Lieu de naissance:</span>
                      <p className="font-semibold text-gray-800">CASABLANCA</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">CNE / CNIE:</span>
                      <p className="font-semibold text-gray-800">BH645525</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Adresse:</span>
                      <p className="text-xs font-semibold text-gray-800">SALMIA 02 AV EL JOULANE IMM 74 APPT 05</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                  <h4 className="text-sm font-semibold text-primary mb-3">Informations Académiques</h4>
                  <div className="space-y-2">
                    <div>
                      <span className="text-xs text-gray-500">Matricule:</span>
                      <p className="font-semibold text-gray-800">C-2023-000773</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Campus:</span>
                      <p className="font-semibold text-gray-800">CASA CENTRE</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Programme:</span>
                      <p className="font-semibold text-gray-800 text-xs">Ingénierie Informatique et Réseaux</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500">Section:</span>
                      <p className="font-semibold text-gray-800">3IIRC G6 - G61</p>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                  <h4 className="text-sm font-semibold text-primary mb-3">Tuteur & Statistiques</h4>
                  <div className="space-y-4">
                    <div>
                      <span className="text-xs text-gray-500">Tuteur 1:</span>
                      <p className="font-semibold text-gray-800">abdo</p>
                      <p className="text-[10px] text-gray-400">INGENIEUR INFORMATIQUE</p>
                    </div>
                    <div className="pt-2 border-t border-gray-50">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs text-gray-500">Moyenne:</span>
                        <span className={`font-bold ${stats.average >= 10 ? 'text-green-600' : 'text-red-600'}`}>
                          {stats.average} / 20
                        </span>
                      </div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs text-gray-500">Absences:</span>
                        <span className="font-bold text-orange-600">{stats.totalAbsences}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Announcements Section */}
              <div className="mt-8">
                <h4 className="text-lg font-bold text-primary mb-4 flex items-center gap-2">
                  <FileText size={20} /> Annonces & Informations
                </h4>
                <div className="space-y-4">
                  {announcements.length > 0 ? (
                    announcements.map((ann, index) => (
                      <div key={index} className="bg-white p-4 rounded-lg border-l-4 border-yellow-400 shadow-sm">
                        <div className="flex justify-between items-start mb-1">
                          <h5 className="font-bold text-gray-800">{ann.title}</h5>
                          <span className="text-[10px] text-gray-500">{new Date(ann.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm text-gray-600">{ann.content}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 italic text-sm">Aucune annonce pour le moment.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 'calendrier':
        return (
          <div className="animate-fade-in">
            <div className="overflow-x-auto shadow-sm rounded-lg border border-gray-200">
              <table className="w-full text-sm text-center border-collapse">
                <thead className="sticky top-0 z-20">
                  <tr className="bg-primary text-white">
                    <th className="p-4 border-r border-blue-800 w-32 font-semibold">Heure</th>
                    <th className="p-4 border-r border-blue-800 font-semibold">Lundi</th>
                    <th className="p-4 border-r border-blue-800 font-semibold">Mardi</th>
                    <th className="p-4 border-r border-blue-800 font-semibold">Mercredi</th>
                    <th className="p-4 border-r border-blue-800 font-semibold">Jeudi</th>
                    <th className="p-4 font-semibold">Vendredi</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {/* Matin Section */}
                  <tr>
                    <td colSpan="6" className="bg-gradient-to-r from-blue-50 to-blue-100 p-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="font-bold text-blue-700 text-sm">MATIN (8:30 - 12:20)</span>
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      </div>
                    </td>
                  </tr>
                  {['08:30 - 10:20', '10:30 - 12:20'].map((slot, rowIndex) => (
                    <tr key={rowIndex} className="h-32 hover:bg-gray-50/50 transition-colors border-b border-gray-100">
                      <td className="bg-blue-50/50 font-bold text-primary border-r border-gray-200 text-xs px-4">
                        <div className="flex flex-col items-center gap-1">
                          <Clock size={14} className="text-blue-400" />
                          <span>{slot}</span>
                        </div>
                      </td>
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day, colIndex) => {
                        const session = schedule.find(s => s.day === day && s.start_time.startsWith(slot.split(' - ')[0]));
                        return (
                          <td key={colIndex} className="p-3 border-r border-gray-200 relative group">
                            {session ? (
                              <div className="h-full bg-white p-3 rounded-lg border border-blue-100 shadow-sm flex flex-col justify-between hover:border-blue-300 hover:shadow-md transition-all cursor-default">
                                <div>
                                  <p className="font-bold text-primary text-xs mb-1 line-clamp-2">{session.module?.name}</p>
                                  <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                                    <Home size={10} />
                                    <span>Salle {session.room}</span>
                                  </div>
                                </div>
                                <div className="mt-2 pt-2 border-t border-blue-50 flex items-center justify-between">
                                  <span className="text-[9px] font-bold text-blue-400 uppercase tracking-tighter">IIR 3</span>
                                  <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                </div>
                              </div>
                            ) : (
                              <div className="h-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-[10px] text-gray-300 font-medium italic">Libre</span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}

                  {/* Après-midi Section */}
                  <tr>
                    <td colSpan="6" className="bg-gradient-to-r from-orange-50 to-orange-100 p-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                        <span className="font-bold text-orange-700 text-sm">APRÈS-MIDI (13:30 - 17:20)</span>
                        <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      </div>
                    </td>
                  </tr>
                  {['13:30 - 15:20', '15:30 - 17:20'].map((slot, rowIndex) => (
                    <tr key={rowIndex + 2} className="h-32 hover:bg-gray-50/50 transition-colors border-b border-gray-100">
                      <td className="bg-orange-50/50 font-bold text-primary border-r border-gray-200 text-xs px-4">
                        <div className="flex flex-col items-center gap-1">
                          <Clock size={14} className="text-orange-400" />
                          <span>{slot}</span>
                        </div>
                      </td>
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day, colIndex) => {
                        const session = schedule.find(s => s.day === day && s.start_time.startsWith(slot.split(' - ')[0]));
                        return (
                          <td key={colIndex} className="p-3 border-r border-gray-200 relative group">
                            {session ? (
                              <div className="h-full bg-white p-3 rounded-lg border border-orange-100 shadow-sm flex flex-col justify-between hover:border-orange-300 hover:shadow-md transition-all cursor-default">
                                <div>
                                  <p className="font-bold text-primary text-xs mb-1 line-clamp-2">{session.module?.name}</p>
                                  <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                                    <Home size={10} />
                                    <span>Salle {session.room}</span>
                                  </div>
                                </div>
                                <div className="mt-2 pt-2 border-t border-orange-50 flex items-center justify-between">
                                  <span className="text-[9px] font-bold text-orange-400 uppercase tracking-tighter">IIR 3</span>
                                  <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                                </div>
                              </div>
                            ) : (
                              <div className="h-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <span className="text-[10px] text-gray-300 font-medium italic">Libre</span>
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'notes-s2':
        const mockAnnouncements = [
          { date: '27/04/2026', time: '14:30', title: 'Rattrapage SQL Server', content: 'Lieu: EMSI Centre 1, Salle LI23.', type: 'Rattrapage' },
          { date: '22/04/2026', time: '10:00', title: 'Annulation TP SQL Server', content: 'Le TP prévu aujourd\'hui est annulé et sera reporté.', type: 'Information' },
          { date: '17/04/2026', time: '09:00 - 10:30', title: 'Communication Professionnelle', content: 'Cours magistral en salle de conférence.', type: 'Information' },
          { date: '10/04/2026', time: '10:45 - 12:15', title: 'Intermediate English', content: 'Test de niveau oral.', type: 'Information' },
          { date: '19/03/2026 - 23/03/2026', time: 'Toute la journée', title: 'Vacances AID EL FITR', content: 'L\'établissement sera fermé pendant cette période.', type: 'Information' },
        ];
        return (
          <div className="animate-fade-in space-y-6">
            <h3 className="text-xl font-bold text-primary mb-6">Notes pédagogiques S2</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {mockAnnouncements.map((ann, index) => (
                <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow">
                  <div className={`h-2 ${ann.type === 'Rattrapage' ? 'bg-red-500' : 'bg-green-500'}`}></div>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">{ann.date}</span>
                        <h4 className="text-lg font-bold text-gray-800 mt-1">{ann.title}</h4>
                      </div>
                      <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${ann.type === 'Rattrapage' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                        {ann.type}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm leading-relaxed mb-4">{ann.content}</p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Clock size={14} />
                      <span>{ann.time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      case 'resultats':
        const filteredGrades = grades.filter(g => g.semester === (activeTab === 'notes-s2' ? 'S2' : 'S1'));
        return loading ? <LoadingSpinner /> : (
          <div className="animate-fade-in">
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h3 className="text-xl font-bold text-primary mb-6">
                {activeTab === 'notes-s2' ? 'Notes pédagogiques S2' : 'Relevé de notes S1'}
              </h3>
              <DataTable
                headers={[
                  { label: 'Module', align: 'left' },
                  { label: 'Examen', align: 'center' },
                  { label: 'Note', align: 'center' },
                  { label: 'Résultat', align: 'center' }
                ]}
                rows={filteredGrades.map((grade) => ({
                  cells: [
                    { content: grade.module?.name || 'Inconnu' },
                    { content: grade.exam_type, align: 'center' },
                    { content: <span className={`font-bold ${grade.mark >= 10 ? 'text-green-600' : 'text-red-600'}`}>{grade.mark}</span>, align: 'center' },
                    {
                      content: grade.mark >= 10 ? (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold">V</span>
                      ) : (
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold">R</span>
                      ), align: 'center'
                    }
                  ]
                }))}
                emptyMessage="Aucune note enregistrée pour ce semestre"
              />
            </div>

            {activeTab === 'notes-s2' && stats.average > 0 && (
              <div className="mt-6 flex justify-end">
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 w-full md:w-64">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-600 text-xs font-bold uppercase">Moyenne Générale</span>
                    <span className="text-primary font-black text-xl">{stats.average}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-600 text-xs font-bold uppercase">Résultat</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${stats.average >= 10 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {stats.average >= 10 ? 'ADMIS' : 'AJOURNÉ'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        );

      case 'assiduite-s1':
      case 'assiduite-controles-s1':
      case 'assiduite-examens-s1':
      case 'assiduite-s2':
        const currentSem = activeTab.includes('s1') ? 'S1' : 'S2';
        const absenceType = activeTab.includes('controles') ? 'contrôles' : activeTab.includes('examens') ? 'examens' : 'cours';
        const filteredAbsences = attendance.filter(a => {
          if (activeTab.includes('controles')) return a.type === 'Exam' || a.type === 'Control';
          if (activeTab.includes('examens')) return a.type === 'Final Exam';
          return a.type === 'Course' || a.type === 'TD' || a.type === 'TP';
        });
        return (
          <div className="animate-fade-in">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-primary mb-6">
                Absences aux {absenceType} - {currentSem}
              </h3>
              <DataTable
                headers={[
                  { label: 'Date', align: 'left' },
                  { label: 'Matière', align: 'left' },
                  { label: 'Statut', align: 'center' },
                  { label: 'Motif', align: 'left' }
                ]}
                rows={filteredAbsences.map((absence) => ({
                  cells: [
                    { content: absence.date },
                    { content: absence.module?.name || 'Matière' },
                    {
                      content: absence.status === 'justified' ? (
                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-bold flex items-center justify-center gap-1">
                          <CheckCircle size={12} /> Justifiée
                        </span>
                      ) : (
                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-bold flex items-center justify-center gap-1">
                          <XCircle size={12} /> Non justifiée
                        </span>
                      ), align: 'center'
                    },
                    { content: <span className="italic text-gray-500">{absence.reason || '-'}</span> }
                  ]
                }))}
                emptyMessage={`Aucune absence enregistrée pour les ${absenceType}`}
              />
            </div>
          </div>
        );

      case 'fraudes-s1':
        return (
          <div className="animate-fade-in text-center py-10">
            <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm p-6">
              <ShieldAlert className="mx-auto text-red-500 mb-4" size={64} />
              <h3 className="text-xl font-bold text-primary mb-6">Fraudes S1</h3>
              <div className="space-y-4 text-left">
                {disciplines.filter(d => d.type === 'Fraude' && d.semester === 'S1').length > 0 ? (
                  disciplines.filter(d => d.type === 'Fraude' && d.semester === 'S1').map((disc, index) => (
                    <div key={index} className="p-4 border rounded-lg bg-red-50 border-red-200">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-red-700 uppercase text-xs">{disc.type}</span>
                        <span className="text-xs text-gray-500">{disc.date}</span>
                      </div>
                      <p className="text-gray-700">{disc.reason}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center italic">Aucune fraude enregistrée pour le S1.</p>
                )}
              </div>
            </div>
          </div>
        );

      case 'discipline':
        return (
          <div className="animate-fade-in text-center py-10">
            <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm p-6">
              <AlertTriangle className="mx-auto text-orange-400 mb-4" size={64} />
              <h3 className="text-xl font-bold text-primary mb-6">Mesures Disciplinaires</h3>
              <div className="space-y-4 text-left">
                {disciplines.length > 0 ? (
                  disciplines.map((disc, index) => (
                    <div key={index} className="p-4 border rounded-lg bg-red-50 border-red-200">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-red-700 uppercase text-xs">{disc.type}</span>
                        <span className="text-xs text-gray-500">{disc.date}</span>
                      </div>
                      <p className="text-gray-700">{disc.reason}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-gray-500 text-center italic">Aucune mesure disciplinaire enregistrée.</p>
                )}
              </div>
            </div>
          </div>
        );

      default:
        return (
          <div className="animate-fade-in text-center py-20">
            <LayoutDashboard className="mx-auto text-gray-300 mb-4" size={64} />
            <h3 className="text-xl font-semibold text-gray-700">Tableau de Bord</h3>
            <p className="text-gray-500 mt-2">Sélectionnez une section dans le menu</p>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <Sidebar
        logo={emsiLogo}
        menuCategories={menuCategories}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={handleLogout}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* Main Content Area - Independent scrollbar */}
      <main className="flex-1 overflow-y-auto lg:ml-0">
        {/* Header with Breadcrumb - Clean Design */}
        <header className="bg-white shadow-sm border-b border-gray-200 px-6 lg:px-8 py-6 sticky top-0 z-30">
          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
            <Home size={16} />
            <span>/</span>
            <span>Accueil</span>
            <span>/</span>
            <span className="text-primary font-medium">
              {getBreadcrumbText()}
            </span>
          </div>

          {/* Page Title and User Info - Perfect Alignment */}
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4">
            <h1 className="text-xl lg:text-2xl font-bold text-gray-800 uppercase tracking-wide">
              {getBreadcrumbText()}
            </h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500 font-medium hidden lg:block">Année Universitaire: 2025/2026</span>
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white text-sm font-bold shadow-sm">
                FA
              </div>
            </div>
          </div>
        </header>

        {/* Content Area - Fixed Padding */}
        <div className="p-6 lg:p-8">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
