import React from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LayoutDashboard, FileText, CalendarDays, Image, LinkIcon, Mail, Settings, LogOut, Home } from 'lucide-react';

const sidebarLinks = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/admin/blogs', icon: FileText, label: 'Blog Posts' },
  { to: '/admin/events', icon: CalendarDays, label: 'Events' },
  { to: '/admin/photos', icon: Image, label: 'Photos' },
  { to: '/admin/resources', icon: LinkIcon, label: 'Resources' },
  { to: '/admin/contacts', icon: Mail, label: 'Contact Messages' },
  { to: '/admin/settings', icon: Settings, label: 'Pages & Settings' },
];

export default function AdminLayout() {
  const { logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div data-testid="admin-layout" className="min-h-screen bg-brand-white flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-brand-border flex flex-col shrink-0">
        <div className="p-6 border-b border-brand-border">
          <Link to="/" className="font-heading text-lg font-semibold text-brand-text hover:text-brand-purple transition-colors">
            CMS Admin
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {sidebarLinks.map(link => {
            const isActive = link.exact ? location.pathname === link.to : location.pathname.startsWith(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                data-testid={`admin-nav-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl font-body text-sm transition-all ${
                  isActive
                    ? 'bg-brand-purple/10 text-brand-purple font-medium'
                    : 'text-brand-text-muted hover:bg-brand-gray/30 hover:text-brand-text'
                }`}
              >
                <link.icon size={18} />
                {link.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-brand-border space-y-1">
          <Link to="/" className="flex items-center gap-3 px-4 py-2.5 rounded-xl font-body text-sm text-brand-text-muted hover:bg-brand-gray/30 hover:text-brand-text transition-all">
            <Home size={18} /> View Site
          </Link>
          <button onClick={handleLogout} data-testid="admin-logout" className="flex items-center gap-3 px-4 py-2.5 rounded-xl font-body text-sm text-red-500 hover:bg-red-50 transition-all w-full text-left">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-y-auto">
        <div className="p-8 md:p-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
