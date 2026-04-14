import React, { useState } from 'react';
import axios from 'axios';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../components/ui/dialog';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export function ChangePasswordDialog({ open, onOpenChange }) {
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!form.current_password || !form.new_password) { toast.error('Fill in all fields.'); return; }
    if (form.new_password.length < 6) { toast.error('New password must be at least 6 characters.'); return; }
    if (form.new_password !== form.confirm_password) { toast.error('Passwords do not match.'); return; }
    setSaving(true);
    try {
      await axios.put(`${API}/auth/change-password`, { current_password: form.current_password, new_password: form.new_password }, { withCredentials: true });
      toast.success('Password changed successfully.');
      setForm({ current_password: '', new_password: '', confirm_password: '' });
      onOpenChange(false);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to change password.');
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Change Password</DialogTitle>
          <DialogDescription className="font-body text-sm text-brand-text-muted">Enter your current password and choose a new one.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 mt-4">
          <div>
            <label className="font-body text-sm text-brand-text-muted mb-1 block">Current Password</label>
            <Input data-testid="current-password" type="password" value={form.current_password} onChange={e => setForm({ ...form, current_password: e.target.value })} />
          </div>
          <div>
            <label className="font-body text-sm text-brand-text-muted mb-1 block">New Password</label>
            <Input data-testid="new-password" type="password" value={form.new_password} onChange={e => setForm({ ...form, new_password: e.target.value })} placeholder="Min 6 characters" />
          </div>
          <div>
            <label className="font-body text-sm text-brand-text-muted mb-1 block">Confirm New Password</label>
            <Input data-testid="confirm-password" type="password" value={form.confirm_password} onChange={e => setForm({ ...form, confirm_password: e.target.value })} />
          </div>
          <Button data-testid="submit-change-password" onClick={handleSubmit} disabled={saving} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
            {saving ? 'Changing...' : 'Change Password'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ForgotPasswordForm() {
  const [step, setStep] = useState('email'); // 'email' | 'code'
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async () => {
    if (!email) return;
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/auth/forgot-password`, { email });
      setMessage(data.message);
      setStep('code');
    } catch {
      setMessage('Something went wrong. Please try again.');
    } finally { setLoading(false); }
  };

  const handleResetPassword = async () => {
    if (!token || !newPassword) return;
    if (newPassword.length < 6) { setMessage('Password must be at least 6 characters.'); return; }
    if (newPassword !== confirmPassword) { setMessage('Passwords do not match.'); return; }
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/auth/reset-password`, { token, new_password: newPassword });
      setMessage(data.message);
      setStep('done');
    } catch (err) {
      setMessage(err.response?.data?.detail || 'Invalid or expired reset code.');
    } finally { setLoading(false); }
  };

  if (step === 'done') {
    return (
      <div className="text-center">
        <p className="font-body text-sm text-green-600 mb-4">{message}</p>
        <a href="/bridgett/login" className="font-body text-sm text-brand-purple hover:underline">Back to Login</a>
      </div>
    );
  }

  if (step === 'code') {
    return (
      <div className="space-y-4">
        <p className="font-body text-sm text-brand-text-muted">{message}</p>
        <div>
          <label className="font-body text-sm text-brand-text-muted mb-1 block">Reset Code</label>
          <Input data-testid="reset-code" value={token} onChange={e => setToken(e.target.value)} placeholder="Paste the reset code from your administrator" />
        </div>
        <div>
          <label className="font-body text-sm text-brand-text-muted mb-1 block">New Password</label>
          <Input data-testid="reset-new-password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Min 6 characters" />
        </div>
        <div>
          <label className="font-body text-sm text-brand-text-muted mb-1 block">Confirm Password</label>
          <Input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
        </div>
        <Button data-testid="submit-reset" onClick={handleResetPassword} disabled={loading} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          {loading ? 'Resetting...' : 'Reset Password'}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="font-body text-sm text-brand-text-muted">Enter your email to request a password reset. Your administrator will provide you with a reset code.</p>
      <div>
        <label className="font-body text-sm text-brand-text-muted mb-1 block">Email</label>
        <Input data-testid="forgot-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" />
      </div>
      <Button data-testid="submit-forgot" onClick={handleRequestReset} disabled={loading} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
        {loading ? 'Submitting...' : 'Request Reset'}
      </Button>
    </div>
  );
}
