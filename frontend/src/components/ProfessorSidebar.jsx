import { Home, BookOpen, FileText, Clock, Calendar, Megaphone, ShieldAlert, LogOut, Menu, X, Users } from 'lucide-react';
import emsiLogo from '../assets/app_logo_emsi.png';

const navItems = [
  { id: 'home', label: 'Accueil', icon: <Home size={19} /> },
  { id: 'students', label: 'Gérer les étudiants', icon: <Users size={19} /> },
  { id: 'modules', label: 'Mes modules', icon: <BookOpen size={19} /> },
  { id: 'grades', label: 'Notes & absences', icon: <FileText size={19} /> },
  { id: 'attendance', label: 'Assiduité', icon: <Clock size={19} /> },
  { id: 'schedule', label: 'Emploi du temps', icon: <Calendar size={19} /> },
  { id: 'announcements', label: 'Annonces', icon: <Megaphone size={19} /> },
  { id: 'discipline', label: 'Discipline', icon: <ShieldAlert size={19} /> },
];

const ProfessorSidebar = ({ activeTab, onTabChange, onLogout, sidebarOpen, onToggleSidebar, onCloseSidebar }) => {
  const close = onCloseSidebar || (() => sidebarOpen && onToggleSidebar());

  return (
    <>
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
        aria-expanded={sidebarOpen}
        className="fixed left-4 top-4 z-50 rounded-xl bg-primary p-2.5 text-cream shadow-lift lg:hidden"
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-primary-950/50 backdrop-blur-sm lg:hidden"
          onClick={close}
          aria-hidden
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col bg-primary text-cream shadow-lift transition-transform duration-300 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="border-b border-cream/10 px-6 pb-5 pt-6">
          <div>
            <img src={emsiLogo} alt="EMSI" className="mx-auto h-10 w-auto object-contain" />
          </div>
          <p className="mt-4 text-center text-[11px] font-extrabold uppercase tracking-[0.22em]">
            Portail Enseignant
          </p>
          <p className="mt-1 text-center text-[11px] text-cream/60">
            Ingénierie Informatique et Réseaux
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-5" aria-label="Navigation enseignant">
          <div className="space-y-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    onTabChange(item.id);
                    close();
                  }}
                  className={`relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                    active
                      ? 'bg-cream font-semibold text-primary shadow-card'
                      : 'text-cream/85 hover:bg-cream/10 hover:text-cream'
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r bg-accent" aria-hidden />
                  )}
                  <span className={active ? 'text-accent' : 'text-cream/60'}>{item.icon}</span>
                  <span className="min-w-0 truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <div className="border-t border-cream/10 p-4">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-cream/80 transition hover:bg-accent/15 hover:text-cream"
          >
            <LogOut size={18} aria-hidden />
            Déconnexion
          </button>
        </div>
      </aside>
    </>
  );
};

export default ProfessorSidebar;
