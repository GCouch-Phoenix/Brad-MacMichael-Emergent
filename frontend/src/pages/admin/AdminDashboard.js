import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { FileText, CalendarDays, Image, Mail, LinkIcon, ImageIcon } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentContacts, setRecentContacts] = useState([]);

  useEffect(() => {
    axios.get(`${API}/admin/stats`, { withCredentials: true }).then(r => setStats(r.data)).catch(() => {});
    axios.get(`${API}/contacts`, { withCredentials: true }).then(r => setRecentContacts((r.data.contacts || []).slice(0, 5))).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  const statCards = [
    { label: 'Blog Posts', value: stats?.blogs || 0, icon: FileText, to: '/admin/blogs', color: 'bg-brand-purple/10 text-brand-purple' },
    { label: 'Events', value: stats?.events || 0, icon: CalendarDays, to: '/admin/events', color: 'bg-blue-50 text-blue-600' },
    { label: 'Photos', value: stats?.photos || 0, icon: Image, to: '/admin/photos', color: 'bg-green-50 text-green-600' },
    { label: 'Galleries', value: stats?.galleries || 0, icon: ImageIcon, to: '/admin/photos', color: 'bg-orange-50 text-orange-600' },
    { label: 'Resources', value: stats?.resources || 0, icon: LinkIcon, to: '/admin/resources', color: 'bg-purple-50 text-purple-600' },
    { label: 'Messages', value: stats?.contacts || 0, icon: Mail, to: '/admin/contacts', color: 'bg-red-50 text-red-600', badge: stats?.unread_contacts },
  ];

  return (
    <div data-testid="admin-dashboard">
      <h1 className="font-heading text-3xl font-light text-brand-text mb-8">Dashboard</h1>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
        {statCards.map(card => (
          <Link key={card.label} to={card.to} data-testid={`stat-${card.label.toLowerCase().replace(/\s+/g, '-')}`} className="bg-white rounded-2xl p-5 shadow-[0_4px_15px_rgb(0,0,0,0.04)] hover:shadow-[0_10px_30px_rgb(153,102,153,0.1)] transition-all group relative">
            <div className={`w-10 h-10 rounded-xl ${card.color} flex items-center justify-center mb-3`}>
              <card.icon size={18} />
            </div>
            <p className="font-body text-2xl font-semibold text-brand-text">{card.value}</p>
            <p className="font-body text-xs text-brand-text-muted">{card.label}</p>
            {card.badge > 0 && (
              <span className="absolute top-3 right-3 bg-red-500 text-white text-xs font-body font-medium px-2 py-0.5 rounded-full">{card.badge}</span>
            )}
          </Link>
        ))}
      </div>

      {/* Recent Messages */}
      <div className="bg-white rounded-2xl shadow-[0_4px_15px_rgb(0,0,0,0.04)] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-xl font-medium text-brand-text">Recent Messages</h2>
          <Link to="/admin/contacts" className="font-body text-sm text-brand-purple hover:underline">View All</Link>
        </div>
        {recentContacts.length === 0 ? (
          <p className="font-body text-sm text-brand-text-muted py-4">No messages yet.</p>
        ) : (
          <div className="space-y-3">
            {recentContacts.map(c => (
              <div key={c.id} className={`p-4 rounded-xl border ${c.read ? 'border-brand-border bg-white' : 'border-brand-purple/20 bg-brand-purple/5'}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-body text-sm font-medium text-brand-text">{c.name}</span>
                  <span className="font-body text-xs text-brand-text-muted">{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="font-body text-sm text-brand-text-muted line-clamp-1">{c.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
