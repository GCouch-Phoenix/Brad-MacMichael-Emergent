import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Plus, Edit, Trash2, Calendar, MapPin, Clock } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';
import { Toaster } from '../../components/ui/sonner';
import { format } from 'date-fns';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function saveButtonLabel(saving, editing) {
  if (saving) return 'Saving...';
  return editing ? 'Update' : 'Create';
}

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', date: '', time: '', location: '', details: '', image_url: null });
  const [saving, setSaving] = useState(false);

  const loadEvents = useCallback(() => {
    axios.get(`${API}/events`, { withCredentials: true }).then(r => setEvents(r.data.events || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  useEffect(() => { loadEvents(); }, [loadEvents]);

  const resetForm = () => { setForm({ title: '', date: '', time: '', location: '', details: '', image_url: null }); setEditing(null); setShowForm(false); };

  const handleEdit = (event) => {
    setForm({ title: event.title, date: event.date, time: event.time || '', location: event.location || '', details: event.details || '', image_url: event.image_url });
    setEditing(event.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.date) { toast.error('Title and date are required'); return; }
    setSaving(true);
    try {
      if (editing) {
        await axios.put(`${API}/events/${editing}`, form, { withCredentials: true });
        toast.success('Event updated');
      } else {
        await axios.post(`${API}/events`, form, { withCredentials: true });
        toast.success('Event created');
      }
      resetForm();
      loadEvents();
    } catch { toast.error('Failed to save event'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this event?')) return;
    try {
      await axios.delete(`${API}/events/${id}`, { withCredentials: true });
      toast.success('Event deleted');
      loadEvents();
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div data-testid="admin-events">
      <Toaster position="top-right" />
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading text-3xl font-light text-brand-text">Events</h1>
        <Button data-testid="new-event-btn" onClick={() => { resetForm(); setShowForm(true); }} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          <Plus size={18} className="mr-2" /> New Event
        </Button>
      </div>

      <div className="space-y-3">
        {events.map(event => (
          <div key={event.id} data-testid={`event-row-${event.id}`} className="bg-white rounded-xl p-5 shadow-[0_2px_8px_rgb(0,0,0,0.04)] flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="font-body text-sm font-medium text-brand-text truncate">{event.title}</h3>
              <div className="flex flex-wrap items-center gap-3 mt-1">
                <span className="flex items-center gap-1 font-body text-xs text-brand-text-muted"><Calendar size={12} /> {event.date ? format(new Date(event.date + 'T12:00:00'), 'MMM d, yyyy') : ''}</span>
                {event.time && <span className="flex items-center gap-1 font-body text-xs text-brand-text-muted"><Clock size={12} /> {event.time}</span>}
                {event.location && <span className="flex items-center gap-1 font-body text-xs text-brand-text-muted"><MapPin size={12} /> {event.location}</span>}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="ghost" size="sm" onClick={() => handleEdit(event)}><Edit size={16} /></Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(event.id)} className="text-red-500 hover:text-red-600"><Trash2 size={16} /></Button>
            </div>
          </div>
        ))}
        {events.length === 0 && <p className="text-center font-body text-brand-text-muted py-8">No events yet.</p>}
      </div>

      <Dialog open={showForm} onOpenChange={(open) => { if (!open) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{editing ? 'Edit Event' : 'New Event'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Title *</label>
              <Input data-testid="event-title-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Event title" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Date *</label>
                <Input data-testid="event-date-input" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <label className="font-body text-sm text-brand-text-muted mb-1 block">Time</label>
                <Input data-testid="event-time-input" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} placeholder="7:00 PM" />
              </div>
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Location</label>
              <Input value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Event location" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Details</label>
              <Textarea value={form.details} onChange={e => setForm({ ...form, details: e.target.value })} placeholder="Event details..." className="min-h-[100px]" />
            </div>
            <div className="flex gap-3 pt-4">
              <Button data-testid="save-event-btn" onClick={handleSave} disabled={saving} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body px-8">
                {saveButtonLabel(saving, editing)}
              </Button>
              <Button variant="outline" onClick={resetForm} className="rounded-full font-body">Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
