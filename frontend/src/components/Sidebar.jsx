import React from 'react';
import { LogOut, Menu } from 'lucide-react';

const Sidebar = ({ logo, menuCategories, activeTab, onTabChange, onLogout, sidebarOpen, onToggleSidebar }) => {
  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={onToggleSidebar}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-[#1B72D2] text-white rounded-lg shadow-lg"
      >
        <Menu size={24} />
      </button>

      {/* Sidebar Overlay for Mobile */}
      {sidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={onToggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-[#1B72D2] text-white flex flex-col shadow-xl transform transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        {/* Logo Section */}
        <div className="w-full flex flex-col items-center justify-center py-4 px-2 border-b border-white/10">
          <div className="w-full max-w-[140px] flex items-center justify-center">
            <img src={logo} alt="EMSI Logo" className="w-full h-auto object-contain" />
          </div>
          <div className="mt-2 text-center">
            <h2 className="text-[11px] font-extrabold text-white uppercase tracking-[0.2em] leading-tight">
              Portail Étudiant
            </h2>
            <p className="text-[9px] text-blue-300/60 italic font-medium">EMSI - 3ème Année IIR</p>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 mt-6 px-6 overflow-y-auto">
          {menuCategories.map((category) => (
            <div key={category.title} className="mb-8">
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider mb-4 px-2">
                {category.title}
              </h3>
              <div className="space-y-1">
                {category.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      onTabChange(item.id);
                      onToggleSidebar();
                    }}
                    className={`w-full flex items-center gap-3 py-3 px-6 rounded-lg transition-all text-sm ${activeTab === item.id
                      ? 'bg-white text-[#1B72D2] shadow-md font-medium border-l-4 border-yellow-400'
                      : 'hover:bg-white/10 text-white hover:text-white'
                      }`}
                  >
                    {item.icon}
                    <span className="font-medium">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Logout Button */}
        <button
          onClick={onLogout}
          className="m-6 flex items-center gap-3 text-red-300/70 hover:text-red-100 border-t border-white/10 pt-6 transition-colors"
        >
          <LogOut size={20} />
          <span className="font-medium">Déconnexion</span>
        </button>
      </aside>
    </>
  );
};

export default Sidebar;
