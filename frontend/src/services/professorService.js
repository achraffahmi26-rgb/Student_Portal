import apiClient from './apiClient';

export const professorService = {
  getStudents: () => apiClient.get('/api/professor/students'),
  createStudent: (payload) => apiClient.post('/api/professor/students', payload),
  updateStudent: (id, payload) => apiClient.put(`/api/professor/students/${id}`, payload),
  deleteStudent: (id) => apiClient.delete(`/api/professor/students/${id}`),

  getModules: () => apiClient.get('/api/professor/modules'),

  upsertGrade: (payload) => apiClient.post('/api/grades', payload),
  addAbsence: (payload) => apiClient.post('/api/attendance', payload),

  addSchedule: (payload) => apiClient.post('/api/professor/calendar', payload),
  addAnnouncement: (payload) => apiClient.post('/api/professor/announcements', payload),
  addDiscipline: (payload) => apiClient.post('/api/professor/discipline', payload)
};
