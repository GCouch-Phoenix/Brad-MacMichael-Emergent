import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Plus, Edit, Trash2, ExternalLink } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';
import { Toaster } from '../../components/ui/sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

function saveButtonLabel(saving, editing) {
  if (saving) return 'Saving...';
  return editing ? 'Update' : 'Create';
}

export default function AdminResources() {
  const [resources, setResources] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', url: '', description: '', thumbnail_photo_id: null, order: 0 });
  const [saving, setSaving] = useState(false);

  const loadResources = useCallback(() => {
    axios.get(`${API}/resources`, { withCredentials: true }).then(r => setResources(r.data.resources || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  useEffect(() => { loadResources(); }, [loadResources]);

  const resetForm = () => { setForm({ title: '', url: '', description: '', thumbnail_photo_id: null, order: 0 }); setEditing(null); setShowForm(false); };

  const handleEdit = (res) => {
    setForm({ title: res.title, url: res.url, description: res.description || '', thumbnail_photo_id: res.thumbnail_photo_id, order: res.order || 0 });
    setEditing(res.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.url.trim()) { toast.error('Title and URL are required'); return; }
    setSaving(true);
    try {
      if (editing) {
        await axios.put(`${API}/resources/${editing}`, form, { withCredentials: true });
        toast.success('Resource updated');
      } else {
        await axios.post(`${API}/resources`, form, { withCredentials: true });
        toast.success('Resource created');
      }
      resetForm();
      loadResources();
    } catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this resource?')) return;
    try {
      await axios.delete(`${API}/resources/${id}`, { withCredentials: true });
      toast.success('Resource deleted');
      loadResources();
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div data-testid="admin-resources">
      <Toaster position="top-right" />
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading text-3xl font-light text-brand-text">Resources</h1>
        <Button data-testid="new-resource-btn" onClick={() => { resetForm(); setShowForm(true); }} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          <Plus size={18} className="mr-2" /> New Resource
        </Button>
      </div>

      <div className="space-y-3">
        {resources.map(res => (
          <div key={res.id} className="bg-white rounded-xl p-5 shadow-[0_2px_8px_rgb(0,0,0,0.04)] flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h3 className="font-body text-sm font-medium text-brand-text truncate">{res.title}</h3>
              <div className="flex items-center gap-1 mt-1">
                <ExternalLink size={12} className="text-brand-text-muted" />
                <span className="font-body text-xs text-brand-text-muted truncate">{res.url}</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="ghost" size="sm" onClick={() => handleEdit(res)}><Edit size={16} /></Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(res.id)} className="text-red-500"><Trash2 size={16} /></Button>
            </div>
          </div>
        ))}
        {resources.length === 0 && <p className="text-center font-body text-brand-text-muted py-8">No resources yet.</p>}
      </div>

      <Dialog open={showForm} onOpenChange={(open) => { if (!open) resetForm(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle className="font-heading text-xl">{editing ? 'Edit Resource' : 'New Resource'}</DialogTitle></DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Title *</label>
              <Input data-testid="resource-title-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Resource title" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">URL *</label>
              <Input value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Description</label>
              <Textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Brief description" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Sort Order</label>
              <Input type="number" value={form.order} onChange={e => setForm({ ...form, order: parseInt(e.target.value) || 0 })} />
            </div>
            <Button data-testid="save-resource-btn" onClick={handleSave} disabled={saving} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
              {saveButtonLabel(saving, editing)}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
