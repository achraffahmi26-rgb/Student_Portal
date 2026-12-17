import { LogOut, Menu, X } from 'lucide-react';

/**
 * Student sidebar. On mobile it becomes a drawer; selecting an item closes
 * the drawer (previously it toggled it, which could reopen it on desktop).
 */
const Sidebar = ({ menuCategories, activeTab, onTabChange, onLogout, sidebarOpen, onToggleSidebar, onCloseSidebar, profile, onProfile }) => {
  const close = onCloseSidebar || (() => sidebarOpen && onToggleSidebar());

  return (
    <>
      <button
        type="button"
        onClick={onToggleSidebar}
        aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
        aria-expanded={sidebarOpen}
        className="fixed left-4 top-3 z-50 rounded-lg p-2 text-white lg:hidden"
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
        className={`fixed bottom-0 left-0 top-16 z-50 flex min-h-0 w-72 shrink-0 flex-col border-r border-gray-200 bg-white text-gray-900 shadow-lift lg:shadow-none transition-transform duration-300 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >

        <nav className="min-h-0 flex-1 overflow-y-auto px-4 py-5" aria-label="Navigation étudiant">
          {menuCategories.map((category) => (
            <div key={category.title} className="mb-6 last:mb-0">
              <h3 className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-gray-900">
                {category.title}
              </h3>
              <div className="space-y-1">
                {category.items.map((item) => {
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
                          ? 'bg-primary-50 font-semibold text-gray-900 shadow-[inset_3px_0_0_#148a55]'
                          : 'text-gray-800 hover:bg-gray-50'
                      }`}
                    >
                      <span className={active ? 'text-primary' : 'text-gray-700'}>{item.icon}</span>
                      <span className="min-w-0 truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-gray-200 p-4">
          {profile && (
            <button
              type="button"
              onClick={() => { onProfile?.(); close(); }}
              className="mb-1 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition hover:bg-gray-50"
              aria-label="Mon profil"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                {profile.initials}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold text-gray-900">{profile.name}</span>
                {profile.subtitle && <span className="block truncate text-xs text-gray-500">{profile.subtitle}</span>}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-accent-dark transition hover:bg-red-50"
          >
            <LogOut size={18} aria-hidden />
            Déconnexion
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
