import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Edit2, Trash2, Save, X, Users, Plus, Key, UserPlus, Calendar, FileText, LogOut } from 'lucide-react';

export default function AdminDashboard({ onLogout }) {
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState({ full_name: '', email: '', password: '', role: 'student' });
  const [editingUser, setEditingUser] = useState(null);
  const [editFormData, setEditFormData] = useState({ full_name: '', email: '', password: '', role: 'student' });
  const [loading, setLoading] = useState(false);
  const [passwordChangeUser, setPasswordChangeUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const token = localStorage.getItem('token');

  const fetchUsers = async () => {
    try {
      const response = await axios.get('http://localhost:3000/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      console.error('Erreur lors du chargement des utilisateurs', error);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('http://localhost:3000/api/admin/users', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Utilisateur créé avec succès !');
      setFormData({ full_name: '', email: '', password: '', role: 'student' });
      fetchUsers();
    } catch (error) {
      alert('Erreur : ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (window.confirm('Voulez-vous vraiment supprimer cet utilisateur ?')) {
      try {
        await axios.delete(`http://localhost:3000/api/admin/users/${id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        fetchUsers();
      } catch (error) {
        alert('Erreur lors de la suppression.');
      }
    }
  };

  const handleChangePassword = (user) => {
    setPasswordChangeUser(user);
    setNewPassword('');
    setShowPasswordModal(true);
  };

  const handleUpdatePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      alert('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    try {
      await axios.put(`http://localhost:3000/api/admin/users/${passwordChangeUser.id}`, {
        password: newPassword
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Mot de passe mis à jour avec succès!');
      setShowPasswordModal(false);
      setPasswordChangeUser(null);
      setNewPassword('');
    } catch (error) {
      alert('Erreur lors de la mise à jour du mot de passe.');
    }
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    setEditFormData({
      full_name: user.full_name,
      email: user.email,
      password: '',
      role: user.role
    });
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const updateData = { ...editFormData };
      if (!updateData.password) delete updateData.password;

      await axios.put(`http://localhost:3000/api/admin/users/${editingUser.id}`, updateData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Utilisateur mis à jour avec succès !');
      setEditingUser(null);
      setEditFormData({ full_name: '', email: '', password: '', role: 'student' });
      fetchUsers();
    } catch (error) {
      alert('Erreur : ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const handleCancelEdit = () => {
    setEditingUser(null);
    setEditFormData({ full_name: '', email: '', password: '', role: 'student' });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      {/* Sidebar Admin */}
      <div className="w-64 bg-[#003366] text-white p-6 flex flex-col h-screen fixed left-0 top-0">
        <div className="mb-8">
          <h2 className="text-sm font-bold tracking-wider">EMSI Portal</h2>
          <p className="text-xs text-blue-300">Espace Administration</p>
        </div>

        <nav className="flex-1 space-y-2">
          <div className="px-4 py-3 rounded-xl bg-white/10 text-white text-sm font-medium flex items-center gap-3">
            <Users size={18} /> Gérer Utilisateurs
          </div>
        </nav>

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-red-200 hover:bg-red-500/20 transition-all duration-200 mt-auto"
        >
          <LogOut size={18} /> Déconnexion
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 ml-64 p-10">
        <header className="mb-10">
          <h1 className="text-2xl font-bold text-slate-800">Gestion des Comptes</h1>
          <p className="text-sm text-slate-500">Contrôle global des comptes (Professeurs et Étudiants)</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* نموذج الإضافة */}
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm h-fit">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-3">
              <UserPlus className="text-orange-500" size={20} /> Créer un utilisateur
            </h3>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">Nom complet</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:border-orange-400 text-sm"
                  value={formData.full_name}
                  onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">Email</label>
                <input
                  type="email"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:border-orange-400 text-sm"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">Mot de passe</label>
                <input
                  type="password"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:border-orange-400 text-sm"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">Rôle / Statut</label>
                <select
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:border-orange-400 text-sm bg-white"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                >
                  <option value="student">Étudiant</option>
                  <option value="professor">Professeur</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-orange-500 to-amber-600 text-white font-semibold py-3.5 rounded-2xl text-sm shadow-xl shadow-orange-500/10 mt-2 disabled:opacity-50"
              >
                {loading ? 'Création...' : 'Enregistrer'}
              </button>
            </form>
          </div>

          {/* جدول المستخدمين */}
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm lg:col-span-2">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex justify-between items-center">
              <span>Liste des utilisateurs</span>
              <span className="text-xs text-slate-400 font-normal">Total: {users.length} comptes</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm text-slate-600">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-400 uppercase tracking-wider">
                    <th className="pb-3">Nom</th>
                    <th className="pb-3">Email</th>
                    <th className="pb-3">Rôle</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {users.map((user) => (
                    <tr key={user.id}>
                      {editingUser?.id === user.id ? (
                        <>
                          <td className="py-4">
                            <input
                              type="text"
                              className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                              value={editFormData.full_name}
                              onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value })}
                            />
                          </td>
                          <td className="py-4">
                            <input
                              type="email"
                              className="w-full px-2 py-1 border border-slate-200 rounded text-sm"
                              value={editFormData.email}
                              onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                            />
                          </td>
                          <td className="py-4">
                            <select
                              className="px-2 py-1 border border-slate-200 rounded text-sm"
                              value={editFormData.role}
                              onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value })}
                            >
                              <option value="student">Étudiant</option>
                              <option value="professor">Professeur</option>
                              <option value="admin">Administrateur</option>
                            </select>
                          </td>
                          <td className="py-4 text-right">
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={handleUpdateUser}
                                className="p-2 bg-green-50 text-green-500 rounded-xl hover:bg-green-100 transition"
                                title="Sauvegarder"
                              >
                                <Save size={16} />
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="p-2 bg-gray-50 text-gray-500 rounded-xl hover:bg-gray-100 transition"
                                title="Annuler"
                              >
                                <X size={16} />
                              </button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-4 font-semibold text-slate-800">{user.full_name}</td>
                          <td className="py-4 text-slate-400">{user.email}</td>
                          <td className="py-4">
                            <span
                              className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${user.role === 'professor'
                                ? 'bg-blue-50 text-blue-600'
                                : user.role === 'admin'
                                  ? 'bg-purple-50 text-purple-600'
                                  : 'bg-orange-50 text-orange-500'
                                }`}
                            >
                              {user.role}
                            </span>
                          </td>
                          <td className="py-4 text-right">
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => handleEditUser(user)}
                                className="p-2 bg-blue-50 text-blue-500 rounded-xl hover:bg-blue-100 transition"
                                title="Modifier"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => handleChangePassword(user)}
                                className="p-2 bg-green-50 text-green-500 rounded-xl hover:bg-green-100 transition"
                                title="Modifier le mot de passe"
                              >
                                <Key size={16} />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="p-2 bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition"
                                title="Supprimer"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Password Change Modal */}
        {showPasswordModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl p-6 w-full max-w-md">
              <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Key size={20} />
                Modifier le mot de passe
              </h3>
              <p className="text-sm text-slate-600 mb-4">
                Utilisateur: <span className="font-semibold">{passwordChangeUser?.full_name}</span>
              </p>
              <div className="mb-4">
                <label className="block text-sm font-semibold text-slate-600 mb-2">
                  Nouveau mot de passe
                </label>
                <input
                  type="password"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:border-blue-400 text-sm"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Entrez le nouveau mot de passe"
                  autoFocus
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleUpdatePassword}
                  className="flex-1 bg-blue-500 text-white font-semibold py-3 rounded-2xl text-sm hover:bg-blue-600 transition"
                >
                  Mettre à jour
                </button>
                <button
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordChangeUser(null);
                    setNewPassword('');
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 font-semibold py-3 rounded-2xl text-sm hover:bg-gray-200 transition"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
