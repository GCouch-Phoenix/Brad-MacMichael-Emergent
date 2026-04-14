import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Plus, Edit, Trash2, Key, UserPlus, Shield, ShieldCheck, Eye } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { toast } from 'sonner';
import { Toaster } from '../../components/ui/sonner';
import { useAuth } from '../../contexts/AuthContext';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const ROLE_CONFIG = {
  admin: { label: 'Admin', icon: ShieldCheck, color: 'bg-red-100 text-red-700', desc: 'Full access + user management' },
  editor: { label: 'Editor', icon: Shield, color: 'bg-blue-100 text-blue-700', desc: 'Manage all content' },
  viewer: { label: 'Viewer', icon: Eye, color: 'bg-gray-100 text-gray-700', desc: 'View only' },
};

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [resetRequests, setResetRequests] = useState([]);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [resetPasswordUser, setResetPasswordUser] = useState(null);
  const [createForm, setCreateForm] = useState({ email: '', password: '', name: '', role: 'viewer' });
  const [editForm, setEditForm] = useState({ name: '', role: '', email: '' });
  const [resetPw, setResetPw] = useState('');
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(() => {
    axios.get(`${API}/users`, { withCredentials: true }).then(r => setUsers(r.data.users || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadResetRequests = useCallback(() => {
    axios.get(`${API}/auth/reset-requests`, { withCredentials: true }).then(r => setResetRequests(r.data.requests || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadUsers(); loadResetRequests(); }, [loadUsers, loadResetRequests]);

  const handleCreate = async () => {
    if (!createForm.email || !createForm.password) { toast.error('Email and password are required.'); return; }
    setSaving(true);
    try {
      await axios.post(`${API}/users`, createForm, { withCredentials: true });
      toast.success('User created.');
      setShowCreateDialog(false);
      setCreateForm({ email: '', password: '', name: '', role: 'viewer' });
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create user.');
    } finally { setSaving(false); }
  };

  const handleEdit = async () => {
    if (!editingUser) return;
    setSaving(true);
    try {
      const payload = { ...editForm };
      if (!payload.password) delete payload.password;
      await axios.put(`${API}/users/${editingUser._id}`, payload, { withCredentials: true });
      toast.success('User updated.');
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update user.');
    } finally { setSaving(false); }
  };

  const handleDelete = async (userId) => {
    if (!window.confirm('Delete this user? This cannot be undone.')) return;
    try {
      await axios.delete(`${API}/users/${userId}`, { withCredentials: true });
      toast.success('User deleted.');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to delete user.');
    }
  };

  const handleResetPassword = async () => {
    if (!resetPasswordUser || !resetPw) return;
    if (resetPw.length < 6) { toast.error('Password must be at least 6 characters.'); return; }
    setSaving(true);
    try {
      await axios.post(`${API}/users/${resetPasswordUser._id}/reset-password`, { password: resetPw }, { withCredentials: true });
      toast.success('Password reset successfully.');
      setResetPasswordUser(null);
      setResetPw('');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to reset password.');
    } finally { setSaving(false); }
  };

  const openEdit = (u) => {
    setEditForm({ name: u.name || '', role: u.role || 'viewer', email: u.email || '', password: '' });
    setEditingUser(u);
  };

  return (
    <div data-testid="admin-users">
      <Toaster position="top-right" />
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading text-3xl font-light text-brand-text">User Management</h1>
        <Button data-testid="create-user-btn" onClick={() => setShowCreateDialog(true)} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          <UserPlus size={18} className="mr-2" /> Add User
        </Button>
      </div>

      {/* Reset Requests Banner */}
      {resetRequests.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <h3 className="font-body text-sm font-semibold text-amber-800 mb-2">Pending Password Reset Requests</h3>
          {resetRequests.map((req) => (
            <div key={req.token} className="flex items-center justify-between py-2 border-b border-amber-100 last:border-0">
              <span className="font-body text-sm text-amber-700">{req.email}</span>
              <div className="flex items-center gap-2">
                <code className="font-mono text-xs bg-amber-100 px-2 py-1 rounded text-amber-900">{req.token}</code>
                <Button variant="ghost" size="sm" onClick={() => { navigator.clipboard.writeText(req.token); toast.success('Reset code copied.'); }} className="font-body text-xs text-amber-700">Copy</Button>
              </div>
            </div>
          ))}
          <p className="font-body text-xs text-amber-600 mt-2">Share the reset code with the user. They can enter it at the login page &gt; Forgot Password.</p>
        </div>
      )}

      {/* User List */}
      <div className="space-y-3">
        {users.map(u => {
          const roleConf = ROLE_CONFIG[u.role] || ROLE_CONFIG.viewer;
          const isCurrentUser = u._id === currentUser?._id || u._id === currentUser?.id;
          return (
            <div key={u._id} data-testid={`user-row-${u._id}`} className="bg-white rounded-xl p-5 shadow-[0_2px_8px_rgb(0,0,0,0.04)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${roleConf.color}`}>
                  <roleConf.icon size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-body text-sm font-medium text-brand-text">{u.name || u.email}</span>
                    {isCurrentUser && <Badge variant="outline" className="text-xs font-body">You</Badge>}
                  </div>
                  <span className="font-body text-xs text-brand-text-muted">{u.email}</span>
                </div>
              </div>
              <Badge className={`font-body text-xs border-0 ${roleConf.color}`}>{roleConf.label}</Badge>
              <div className="flex items-center gap-1 shrink-0">
                <Button variant="ghost" size="sm" onClick={() => openEdit(u)} data-testid={`edit-user-${u._id}`}><Edit size={16} /></Button>
                <Button variant="ghost" size="sm" onClick={() => { setResetPasswordUser(u); setResetPw(''); }} data-testid={`reset-pw-${u._id}`} className="text-amber-600 hover:text-amber-700"><Key size={16} /></Button>
                {!isCurrentUser && <Button variant="ghost" size="sm" onClick={() => handleDelete(u._id)} className="text-red-500 hover:text-red-600"><Trash2 size={16} /></Button>}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create User Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Add User</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">Create a new user account.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Name</label>
              <Input data-testid="create-user-name" value={createForm.name} onChange={e => setCreateForm({ ...createForm, name: e.target.value })} placeholder="Full name" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Email *</label>
              <Input data-testid="create-user-email" type="email" value={createForm.email} onChange={e => setCreateForm({ ...createForm, email: e.target.value })} placeholder="user@example.com" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Password *</label>
              <Input data-testid="create-user-password" type="password" value={createForm.password} onChange={e => setCreateForm({ ...createForm, password: e.target.value })} placeholder="Min 6 characters" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Role</label>
              <Select value={createForm.role} onValueChange={val => setCreateForm({ ...createForm, role: val })}>
                <SelectTrigger className="font-body"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin" className="font-body">Admin — Full access + user management</SelectItem>
                  <SelectItem value="editor" className="font-body">Editor — Manage all content</SelectItem>
                  <SelectItem value="viewer" className="font-body">Viewer — View only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button data-testid="submit-create-user" onClick={handleCreate} disabled={saving} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
              {saving ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={!!editingUser} onOpenChange={(open) => { if (!open) setEditingUser(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Edit User</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">Update user details and role.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Name</label>
              <Input value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Email</label>
              <Input value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Role</label>
              <Select value={editForm.role} onValueChange={val => setEditForm({ ...editForm, role: val })}>
                <SelectTrigger className="font-body"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin" className="font-body">Admin</SelectItem>
                  <SelectItem value="editor" className="font-body">Editor</SelectItem>
                  <SelectItem value="viewer" className="font-body">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">New Password</label>
              <Input data-testid="edit-user-password" type="password" value={editForm.password} onChange={e => setEditForm({ ...editForm, password: e.target.value })} placeholder="Leave blank to keep current" />
              <p className="font-body text-xs text-brand-text-muted mt-1">Only fill this in if you want to change the user's password. Min 6 characters.</p>
            </div>
            <Button onClick={handleEdit} disabled={saving} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetPasswordUser} onOpenChange={(open) => { if (!open) setResetPasswordUser(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Reset Password</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">Set a new password for {resetPasswordUser?.email}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">New Password</label>
              <Input data-testid="reset-password-input" type="password" value={resetPw} onChange={e => setResetPw(e.target.value)} placeholder="Min 6 characters" />
            </div>
            <Button data-testid="submit-reset-password" onClick={handleResetPassword} disabled={saving} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
              {saving ? 'Resetting...' : 'Reset Password'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
