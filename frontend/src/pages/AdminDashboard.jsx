import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Edit2, Trash2, Save, X, Users, Key, UserPlus, LogOut, Search,
  GraduationCap, BookOpenCheck, ShieldCheck, Menu,
} from 'lucide-react';
import emsiLogo from '../assets/app_logo_emsi.png';
import AlertMessage from '../components/AlertMessage';
import DemoBanner from '../components/DemoBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import apiClient, { initialsOf, isBackendUnavailable, isDemoSession } from '../services/apiClient';
import { demoAdminUsers } from '../services/demoData';

const roleLabels = { student: 'Étudiant', professor: 'Enseignant', admin: 'Administrateur' };
const roleStyles = {
  student: 'bg-primary-50 text-primary-700',
  professor: 'bg-accent-soft text-accent-dark',
  admin: 'bg-amber-50 text-amber-700',
};
const emptyForm = { full_name: '', email: '', password: '', role: 'student' };

export default function AdminDashboard({ onLogout }) {
  const [users, setUsers] = useState(() => (isDemoSession() ? demoAdminUsers : []));
  const [formData, setFormData] = useState(emptyForm);
  const [editingUser, setEditingUser] = useState(null);
  const [editFormData, setEditFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(() => !isDemoSession());
  const [saving, setSaving] = useState(false);
  const [demo, setDemo] = useState(() => isDemoSession());
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [passwordChangeUser, setPasswordChangeUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const response = await apiClient.get('/api/admin/users');
      // Accept both a bare array and a { data: [...] } envelope.
      return { ok: true, users: Array.isArray(response.data) ? response.data : response.data?.data || [] };
    } catch (err) {
      return {
        ok: false,
        unavailable: isBackendUnavailable(err),
        message: err.response?.data?.message,
      };
    }
  }, []);

  const applyResult = useCallback((result) => {
    if (result.ok) {
      setUsers(result.users);
      setDemo(false);
    } else if (result.unavailable) {
      setUsers(demoAdminUsers);
      setDemo(true);
    } else {
      setError(result.message || 'Erreur lors du chargement des utilisateurs.');
    }
    setLoading(false);
  }, []);

  const load = useCallback(async () => {
    applyResult(await fetchUsers());
  }, [applyResult, fetchUsers]);

  useEffect(() => {
    if (isDemoSession()) return undefined;
    let cancelled = false;
    fetchUsers().then((result) => {
      if (!cancelled) applyResult(result);
    });
    return () => { cancelled = true; };
  }, [applyResult, fetchUsers]);

  // Close the password modal with Escape.
  useEffect(() => {
    if (!passwordChangeUser) return undefined;
    const onKey = (e) => e.key === 'Escape' && setPasswordChangeUser(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [passwordChangeUser]);

  const counts = useMemo(
    () => ({
      student: users.filter((u) => u.role === 'student').length,
      professor: users.filter((u) => u.role === 'professor').length,
      admin: users.filter((u) => u.role === 'admin').length,
    }),
    [users],
  );

  const visibleUsers = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesSearch = `${u.full_name} ${u.email}`.toLowerCase().includes(search.trim().toLowerCase());
    return matchesRole && matchesSearch;
  });

  const notifyDemo = () =>
    setSuccess('Mode démo : action appliquée localement, rien n’a été enregistré sur un serveur.');

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (demo) {
      setUsers((prev) => [...prev, { id: `demo-${Date.now()}`, full_name: formData.full_name, email: formData.email, role: formData.role }]);
      setFormData(emptyForm);
      notifyDemo();
      return;
    }
    setSaving(true);
    try {
      await apiClient.post('/api/admin/users', formData);
      setSuccess('Utilisateur créé avec succès.');
      setFormData(emptyForm);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la création de l’utilisateur.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Supprimer le compte de ${user.full_name} ?`)) return;
    setError(''); setSuccess('');
    if (demo) {
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
      notifyDemo();
      return;
    }
    try {
      await apiClient.delete(`/api/admin/users/${user.id}`);
      setSuccess('Utilisateur supprimé.');
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la suppression.');
    }
  };

  const handleUpdateUser = async () => {
    setError(''); setSuccess('');
    if (demo) {
      setUsers((prev) =>
        prev.map((u) => (u.id === editingUser.id ? { ...u, full_name: editFormData.full_name, email: editFormData.email, role: editFormData.role } : u)),
      );
      setEditingUser(null);
      notifyDemo();
      return;
    }
    try {
      const updateData = { ...editFormData };
      if (!updateData.password) delete updateData.password;
      await apiClient.put(`/api/admin/users/${editingUser.id}`, updateData);
      setSuccess('Utilisateur mis à jour avec succès.');
      setEditingUser(null);
      setEditFormData(emptyForm);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour.');
    }
  };

  const handleUpdatePassword = async () => {
    setError(''); setSuccess('');
    if (newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (demo) {
      setPasswordChangeUser(null);
      setNewPassword('');
      notifyDemo();
      return;
    }
    try {
      await apiClient.put(`/api/admin/users/${passwordChangeUser.id}`, { password: newPassword });
      setSuccess('Mot de passe mis à jour avec succès.');
      setPasswordChangeUser(null);
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Erreur lors de la mise à jour du mot de passe.');
    }
  };

  const inputClass = 'input';

  return (
    <div className="flex min-h-screen bg-cream">
      <button
        type="button"
        onClick={() => setSidebarOpen((v) => !v)}
        aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
        aria-expanded={sidebarOpen}
        className="fixed left-4 top-4 z-50 rounded-xl bg-primary p-2.5 text-cream shadow-lift lg:hidden"
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-primary-950/50 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} aria-hidden />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col bg-primary text-cream shadow-lift transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="border-b border-cream/10 px-6 pb-5 pt-6">
          <div>
            <img src={emsiLogo} alt="EMSI" className="mx-auto h-10 w-auto object-contain" />
          </div>
          <p className="mt-4 text-center text-[11px] font-extrabold uppercase tracking-[0.22em]">Administration</p>
          <p className="mt-1 text-center text-[11px] text-cream/60">Portail EMSI</p>
        </div>
        <nav className="flex-1 px-4 py-5" aria-label="Navigation administration">
          <span className="relative flex items-center gap-3 rounded-xl bg-cream px-3.5 py-2.5 text-sm font-semibold text-primary shadow-card">
            <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-accent" aria-hidden />
            <Users size={19} className="text-accent" aria-hidden /> Gérer les utilisateurs
          </span>
        </nav>
        <div className="border-t border-cream/10 p-4">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-cream/80 transition hover:bg-accent/15 hover:text-cream"
          >
            <LogOut size={18} aria-hidden /> Déconnexion
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 px-5 py-6 pl-16 lg:px-10 lg:py-10 lg:pl-10">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-primary">Gestion des comptes</h1>
            <p className="mt-1 text-sm text-muted">Étudiants, enseignants et administrateurs du portail.</p>
          </div>
          {demo && (
            <span className="rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">Mode démo</span>
          )}
        </header>

        {loading ? (
          <LoadingSpinner label="Chargement des comptes…" />
        ) : (
          <div className="animate-fade-in">
            {demo && <DemoBanner onRetry={isDemoSession() ? undefined : load} />}
            <AlertMessage type="error" message={error} onDismiss={() => setError('')} />
            <AlertMessage type="success" message={success} onDismiss={() => setSuccess('')} />

            <div className="mb-6 grid gap-5 sm:grid-cols-3">
              <StatCard title="Étudiants" value={counts.student} icon={<GraduationCap size={22} />} />
              <StatCard title="Enseignants" value={counts.professor} icon={<BookOpenCheck size={22} />} tone="accent" />
              <StatCard title="Administrateurs" value={counts.admin} icon={<ShieldCheck size={22} />} tone="amber" />
            </div>

            <div className="grid items-start gap-6 xl:grid-cols-3">
              <section className="card p-6">
                <h3 className="mb-5 flex items-center gap-2.5 font-display text-lg font-bold text-primary">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-accent">
                    <UserPlus size={18} aria-hidden />
                  </span>
                  Créer un utilisateur
                </h3>
                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div>
                    <label htmlFor="admin-name" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Nom complet</label>
                    <input id="admin-name" className={inputClass} value={formData.full_name} autoComplete="name" required
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor="admin-email" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Email</label>
                    <input id="admin-email" type="email" className={inputClass} value={formData.email} autoComplete="email" required
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor="admin-password" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Mot de passe</label>
                    <input id="admin-password" type="password" className={inputClass} value={formData.password} autoComplete="new-password" required
                      placeholder="6 caractères minimum"
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })} />
                  </div>
                  <div>
                    <label htmlFor="admin-role" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Rôle</label>
                    <select id="admin-role" className={inputClass} value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}>
                      <option value="student">Étudiant</option>
                      <option value="professor">Enseignant</option>
                      <option value="admin">Administrateur</option>
                    </select>
                  </div>
                  <button type="submit" disabled={saving} className="btn-accent w-full !py-3">
                    {saving ? 'Création…' : 'Créer le compte'}
                  </button>
                </form>
              </section>

              <section className="card p-6 xl:col-span-2">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-primary">
                    Utilisateurs{' '}
                    <span className="font-sans text-sm font-medium text-muted">({visibleUsers.length}/{users.length})</span>
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <div className="relative">
                      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
                      <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
                        placeholder="Rechercher…" aria-label="Rechercher un utilisateur" className="input !w-44 !py-2 pl-9" />
                    </div>
                    <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
                      aria-label="Filtrer par rôle" className="input !w-auto !py-2">
                      <option value="all">Tous les rôles</option>
                      <option value="student">Étudiants</option>
                      <option value="professor">Enseignants</option>
                      <option value="admin">Administrateurs</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-primary-900/10">
                  <table className="min-w-full border-collapse bg-white text-sm">
                    <thead>
                      <tr className="bg-primary text-left text-cream">
                        <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wider">Nom</th>
                        <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wider">Email</th>
                        <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wider">Rôle</th>
                        <th scope="col" className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-primary-900/5">
                      {visibleUsers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-10 text-center text-muted">
                            {users.length ? 'Aucun utilisateur ne correspond aux filtres.' : 'Aucun compte pour le moment.'}
                          </td>
                        </tr>
                      ) : (
                        visibleUsers.map((user) => (
                          <tr key={user.id} className="transition hover:bg-primary-50/70">
                            {editingUser?.id === user.id ? (
                              <>
                                <td className="px-4 py-3">
                                  <input className="input !py-1.5" aria-label="Nom complet" value={editFormData.full_name}
                                    onChange={(e) => setEditFormData({ ...editFormData, full_name: e.target.value })} />
                                </td>
                                <td className="px-4 py-3">
                                  <input className="input !py-1.5" aria-label="Email" type="email" value={editFormData.email}
                                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })} />
                                </td>
                                <td className="px-4 py-3">
                                  <select className="input !py-1.5" aria-label="Rôle" value={editFormData.role}
                                    onChange={(e) => setEditFormData({ ...editFormData, role: e.target.value })}>
                                    <option value="student">Étudiant</option>
                                    <option value="professor">Enseignant</option>
                                    <option value="admin">Administrateur</option>
                                  </select>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex justify-end gap-2">
                                    <button type="button" onClick={handleUpdateUser} title="Sauvegarder" aria-label="Sauvegarder"
                                      className="rounded-xl bg-primary p-2 text-cream transition hover:bg-primary-800">
                                      <Save size={16} />
                                    </button>
                                    <button type="button" onClick={() => setEditingUser(null)} title="Annuler" aria-label="Annuler"
                                      className="rounded-xl bg-cream p-2 text-muted transition hover:bg-primary-50">
                                      <X size={16} />
                                    </button>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className="px-4 py-3">
                                  <span className="flex items-center gap-2.5 font-semibold text-ink">
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary">
                                      {initialsOf(user.full_name, 'UT')}
                                    </span>
                                    {user.full_name}
                                  </span>
                                </td>
                                <td className="px-4 py-3 text-muted">{user.email}</td>
                                <td className="px-4 py-3">
                                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${roleStyles[user.role] || roleStyles.student}`}>
                                    {roleLabels[user.role] || user.role}
                                  </span>
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex justify-end gap-1.5">
                                    <button type="button" title="Modifier" aria-label={`Modifier ${user.full_name}`}
                                      onClick={() => {
                                        setEditingUser(user);
                                        setEditFormData({ full_name: user.full_name, email: user.email, password: '', role: user.role });
                                      }}
                                      className="rounded-xl bg-primary-50 p-2 text-primary transition hover:bg-primary-100">
                                      <Edit2 size={16} />
                                    </button>
                                    <button type="button" title="Changer le mot de passe" aria-label={`Changer le mot de passe de ${user.full_name}`}
                                      onClick={() => { setPasswordChangeUser(user); setNewPassword(''); }}
                                      className="rounded-xl bg-accent-soft p-2 text-accent-dark transition hover:bg-accent/20">
                                      <Key size={16} />
                                    </button>
                                    <button type="button" title="Supprimer" aria-label={`Supprimer ${user.full_name}`}
                                      onClick={() => handleDeleteUser(user)}
                                      className="rounded-xl bg-red-50 p-2 text-red-600 transition hover:bg-red-100">
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </td>
                              </>
                            )}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>

      {passwordChangeUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-primary-950/50 p-4 backdrop-blur-sm"
          onClick={() => setPasswordChangeUser(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="password-modal-title"
            className="card w-full max-w-md animate-fade-in p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="password-modal-title" className="mb-2 flex items-center gap-2 font-display text-lg font-bold text-primary">
              <Key size={19} className="text-accent" aria-hidden /> Modifier le mot de passe
            </h3>
            <p className="mb-4 text-sm text-muted">
              Utilisateur : <strong className="text-ink">{passwordChangeUser.full_name}</strong>
            </p>
            <label htmlFor="new-password" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
              Nouveau mot de passe
            </label>
            <input
              id="new-password"
              type="password"
              autoFocus
              autoComplete="new-password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleUpdatePassword()}
              placeholder="6 caractères minimum"
            />
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={handleUpdatePassword} className="btn-accent flex-1">
                Mettre à jour
              </button>
              <button type="button" onClick={() => setPasswordChangeUser(null)} className="btn-ghost flex-1">
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
