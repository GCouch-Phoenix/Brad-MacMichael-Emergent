import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LayoutDashboard, FileText, CalendarDays, Image, LinkIcon, Mail, Settings, LogOut, Home, Users, KeyRound } from 'lucide-react';
import { ChangePasswordDialog } from '../../components/PasswordForms';
import { Toaster } from '../../components/ui/sonner';
import { Badge } from '../../components/ui/badge';

const sidebarLinks = [
  { to: '/bridgett', icon: LayoutDashboard, label: 'Dashboard', exact: true, roles: ['admin', 'editor', 'viewer'] },
  { to: '/bridgett/blogs', icon: FileText, label: 'Blog Posts', roles: ['admin', 'editor', 'viewer'] },
  { to: '/bridgett/events', icon: CalendarDays, label: 'Events', roles: ['admin', 'editor', 'viewer'] },
  { to: '/bridgett/photos', icon: Image, label: 'Photos', roles: ['admin', 'editor', 'viewer'] },
  { to: '/bridgett/resources', icon: LinkIcon, label: 'Resources', roles: ['admin', 'editor', 'viewer'] },
  { to: '/bridgett/contacts', icon: Mail, label: 'Contact Messages', roles: ['admin', 'editor', 'viewer'] },
  { to: '/bridgett/settings', icon: Settings, label: 'Pages & Settings', roles: ['admin', 'editor'] },
  { to: '/bridgett/users', icon: Users, label: 'User Management', roles: ['admin'] },
];

export default function AdminLayout() {
  const { logout, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showChangePassword, setShowChangePassword] = useState(false);
  const userRole = user?.role || 'viewer';

  const handleLogout = async () => {
    await logout();
    navigate('/bridgett/login');
  };

  const visibleLinks = sidebarLinks.filter(link => link.roles.includes(userRole));

  return (
    <div data-testid="admin-layout" className="min-h-screen bg-brand-white flex">
      <Toaster position="top-right" />
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-brand-border flex flex-col shrink-0">
        <div className="p-6 border-b border-brand-border">
          <Link to="/" className="font-heading text-lg font-semibold text-brand-text hover:text-brand-purple transition-colors">
            CMS Admin
          </Link>
          {user && (
            <div className="mt-2 flex items-center gap-2">
              <span className="font-body text-xs text-brand-text-muted truncate">{user.name || user.email}</span>
              <Badge variant="outline" className="font-body text-[10px] capitalize">{userRole}</Badge>
            </div>
          )}
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {visibleLinks.map(link => {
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
          <button onClick={() => setShowChangePassword(true)} className="flex items-center gap-3 px-4 py-2.5 rounded-xl font-body text-sm text-brand-text-muted hover:bg-brand-gray/30 hover:text-brand-text transition-all w-full text-left" data-testid="change-password-btn">
            <KeyRound size={18} /> Change Password
          </button>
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

      <ChangePasswordDialog open={showChangePassword} onOpenChange={setShowChangePassword} />
    </div>
  );
}
