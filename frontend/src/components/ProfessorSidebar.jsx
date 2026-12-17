import React from 'react';
import { Home, BookOpen, FileText, Clock, Calendar, Megaphone, ShieldAlert, LogOut, Menu, X, Users } from 'lucide-react';
import emsiLogo from '../assets/emsi_logo.png';

const navItems = [
  { id: 'home', label: 'Home', icon: <Home size={20} /> },
  { id: 'students', label: 'Gérer Étudiants', icon: <Users size={20} /> },
  { id: 'modules', label: 'My Modules', icon: <BookOpen size={20} /> },
  { id: 'grades', label: 'Add/Edit Grade', icon: <FileText size={20} /> },
  { id: 'attendance', label: 'Update Attendance', icon: <Clock size={20} /> },
  { id: 'schedule', label: 'View Schedule', icon: <Calendar size={20} /> },
  { id: 'announcements', label: 'Announcements', icon: <Megaphone size={20} /> },
  { id: 'discipline', label: 'Discipline', icon: <ShieldAlert size={20} /> },
];

const ProfessorSidebar = ({ activeTab, onTabChange, onLogout, sidebarOpen, onToggleSidebar, user }) => {
  const initials = user?.full_name
    ? user.full_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'PR';

  return (
    <>
      {/* Mobile Toggle */}
      <button
        onClick={onToggleSidebar}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 bg-[#1B72D2] text-white rounded-xl shadow-lg"
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
          onClick={onToggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-[#1B72D2] text-white flex flex-col shadow-2xl transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>

        {/* Logo Section */}
        <div className="w-full flex flex-col items-center justify-center py-4 px-2 border-b border-white/10">
          <div className="w-full max-w-[140px] flex items-center justify-center">
            <img
              src={emsiLogo}
              alt="EMSI Logo"
              className="w-full h-auto object-contain"
            />
          </div>
          <div className="mt-2 text-center">
            <h2 className="text-[11px] font-extrabold text-white uppercase tracking-[0.2em] leading-tight">Portail Enseignant</h2>
            <p className="text-[9px] text-blue-300/60 italic font-medium">EMSI - 3ème Année IIR</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 mt-4 px-4 overflow-y-auto">
          <div className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  onTabChange(item.id);
                  onToggleSidebar();
                }}
                className={`w-full flex items-center gap-3 py-3 px-4 rounded-2xl transition-all text-sm font-medium ${activeTab === item.id
                  ? 'bg-white text-[#1B72D2] shadow-md'
                  : 'hover:bg-white/10 text-white hover:text-white'
                  }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </nav>

        {/* Logout */}
        <div className="px-4 pb-6">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 py-3 px-4 rounded-2xl text-red-300/80 hover:bg-red-500/10 hover:text-red-200 transition-all text-sm font-medium"
          >
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default ProfessorSidebar;
