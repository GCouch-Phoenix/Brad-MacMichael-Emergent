import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Mail, MailOpen, Phone } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { format } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AdminContacts() {
  const [contacts, setContacts] = useState([]);
  const [stats, setStats] = useState({ total: 0, unread: 0 });

  useEffect(() => {
    axios.get(`${API}/contacts`, { withCredentials: true }).then(r => {
      setContacts(r.data.contacts || []);
      setStats({ total: r.data.total || 0, unread: r.data.unread || 0 });
    }).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  const markRead = async (id) => {
    try {
      await axios.put(`${API}/contacts/${id}/read`, {}, { withCredentials: true });
      setContacts(prev => prev.map(c => c.id === id ? { ...c, read: true } : c));
      setStats(prev => ({ ...prev, unread: Math.max(0, prev.unread - 1) }));
    } catch (err) {
      // Silently handle - UI already shows the message as unread
    }
  };

  return (
    <div data-testid="admin-contacts">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl font-light text-brand-text">Contact Messages</h1>
          <p className="font-body text-sm text-brand-text-muted mt-1">{stats.total} total, {stats.unread} unread</p>
        </div>
      </div>

      <div className="space-y-3">
        {contacts.map(contact => (
          <div
            key={contact.id}
            data-testid={`contact-row-${contact.id}`}
            className={`bg-white rounded-xl p-6 shadow-[0_2px_8px_rgb(0,0,0,0.04)] ${!contact.read ? 'border-l-4 border-brand-purple' : ''}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className="font-body text-sm font-medium text-brand-text">{contact.name}</span>
                  {!contact.read && <Badge className="bg-brand-purple text-white text-xs border-0">New</Badge>}
                  <span className="font-body text-xs text-brand-text-muted">{contact.created_at ? format(new Date(contact.created_at), 'MMM d, yyyy h:mm a') : ''}</span>
                </div>
                {contact.phone && (
                  <div className="flex items-center gap-1 mb-2">
                    <Phone size={12} className="text-brand-text-muted" />
                    <span className="font-body text-xs text-brand-text-muted">{contact.phone}</span>
                  </div>
                )}
                <p className="font-body text-sm text-brand-text leading-relaxed">{contact.message}</p>
              </div>
              {!contact.read && (
                <Button variant="ghost" size="sm" onClick={() => markRead(contact.id)} className="text-brand-text-muted hover:text-brand-purple shrink-0" data-testid={`mark-read-${contact.id}`}>
                  <MailOpen size={16} className="mr-1" /> Mark Read
                </Button>
              )}
            </div>
          </div>
        ))}
        {contacts.length === 0 && <p className="text-center font-body text-brand-text-muted py-12">No messages yet.</p>}
      </div>
    </div>
  );
}
