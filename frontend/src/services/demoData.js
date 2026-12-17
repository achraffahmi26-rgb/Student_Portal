// Fictional data used ONLY in demo mode (backend unreachable or the visitor
// explicitly chose "Mode démo" on the login screen). Every screen that shows
// this data also shows a visible "Mode démo" banner, so it can never be
// mistaken for real academic records.

export const demoUsers = {
  student: {
    full_name: 'Étudiant Démo',
    email: 'demo.etudiant@emsi.ma',
    role: 'student',
    program: 'Ingénierie Informatique et Réseaux',
    section: 'IIR',
    campus: 'Casablanca',
    academic_year: '2026-2027',
    level: '4ème année',
    group: 'Groupe Démo',
  },
  professor: {
    full_name: 'Enseignant Démo',
    email: 'demo.enseignant@emsi.ma',
    role: 'professor',
  },
  admin: {
    full_name: 'Administrateur Démo',
    email: 'demo.admin@emsi.ma',
    role: 'admin',
  },
};

export const demoStudentStatus = {
  grades: [
    { id: 'd-g1', semester: 'S1', exam_type: 'Examen', mark: 14.5, module: { name: 'Base de données' } },
    { id: 'd-g2', semester: 'S1', exam_type: 'Examen', mark: 12.75, module: { name: 'Programmation Java' } },
    { id: 'd-g3', semester: 'S1', exam_type: 'CC', mark: 16, module: { name: 'Réseaux' } },
    { id: 'd-g4', semester: 'S1', exam_type: 'Examen', mark: 9.5, module: { name: 'Systèmes d’exploitation' } },
    { id: 'd-g5', semester: 'S2', exam_type: 'CC', mark: 15.25, module: { name: 'Développement Web' } },
    { id: 'd-g6', semester: 'S2', exam_type: 'CC', mark: 13, module: { name: 'Big Data' } },
  ],
  absences: [
    { id: 'd-a1', semester: 'S1', type: 'Course', date: '2025-11-04', status: 'justified', reason: 'Certificat médical (démo)', module: { name: 'Réseaux' } },
    { id: 'd-a2', semester: 'S1', type: 'TP', date: '2025-11-18', status: 'unjustified', reason: '', module: { name: 'Base de données' } },
    { id: 'd-a3', semester: 'S2', type: 'Course', date: '2026-02-10', status: 'unjustified', reason: '', module: { name: 'Développement Web' } },
  ],
  disciplines: [],
  announcements: [
    {
      id: 'd-n1',
      title: 'Bienvenue en mode démo',
      content: 'Ceci est une annonce fictive. Connectez le backend pour voir les vraies annonces de l’administration.',
      createdAt: '2026-01-05T09:00:00',
      type: 'general',
    },
    {
      id: 'd-n2',
      title: 'Exemple : rattrapage',
      content: 'Exemple d’annonce de rattrapage (données fictives).',
      createdAt: '2026-01-12T09:00:00',
      type: 'exam',
    },
  ],
  schedules: [
    { id: 'd-s1', day: 'Monday', start_time: '08:30', end_time: '10:20', room: 'A12', module: { name: 'Base de données' } },
    { id: 'd-s2', day: 'Monday', start_time: '10:30', end_time: '12:20', room: 'Lab 3', module: { name: 'Développement Web' } },
    { id: 'd-s3', day: 'Tuesday', start_time: '08:30', end_time: '10:20', room: 'B04', module: { name: 'Réseaux' } },
    { id: 'd-s4', day: 'Wednesday', start_time: '13:30', end_time: '15:20', room: 'Lab 1', module: { name: 'Big Data' } },
    { id: 'd-s5', day: 'Thursday', start_time: '10:30', end_time: '12:20', room: 'A07', module: { name: 'Programmation Java' } },
    { id: 'd-s6', day: 'Friday', start_time: '15:30', end_time: '17:20', room: 'C02', module: { name: 'Communication professionnelle' } },
  ],
  stats: { average: 13.5, totalAbsences: 3, unjustifiedAbsences: 2 },
};

export const demoModules = [
  { id: 'd-m1', name: 'Base de données', code: 'BD-DEMO' },
  { id: 'd-m2', name: 'Développement Web', code: 'WEB-DEMO' },
  { id: 'd-m3', name: 'Réseaux', code: 'NET-DEMO' },
  { id: 'd-m4', name: 'Big Data', code: 'DATA-DEMO' },
];

export const demoStudents = [
  { id: 'd-u1', full_name: 'Étudiant Démo 1', email: 'demo1@emsi.ma' },
  { id: 'd-u2', full_name: 'Étudiant Démo 2', email: 'demo2@emsi.ma' },
  { id: 'd-u3', full_name: 'Étudiant Démo 3', email: 'demo3@emsi.ma' },
];

export const demoAdminUsers = [
  { id: 'd-u1', full_name: 'Étudiant Démo 1', email: 'demo1@emsi.ma', role: 'student' },
  { id: 'd-u2', full_name: 'Étudiant Démo 2', email: 'demo2@emsi.ma', role: 'student' },
  { id: 'd-p1', full_name: 'Enseignant Démo', email: 'demo.enseignant@emsi.ma', role: 'professor' },
  { id: 'd-ad1', full_name: 'Administrateur Démo', email: 'demo.admin@emsi.ma', role: 'admin' },
];
