import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { ForgotPasswordForm } from '../../components/PasswordForms';

export default function AdminLogin() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  useEffect(() => {
    if (user) navigate('/bridgett', { replace: true });
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/bridgett', { replace: true });
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (typeof detail === 'string') {
        setError(detail);
      } else if (Array.isArray(detail)) {
        setError(detail.map(e => e.msg || JSON.stringify(e)).join(' '));
      } else {
        setError('Login failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-white flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 data-testid="admin-login-title" className="font-heading text-3xl font-light text-brand-text">
            {showForgot ? 'Reset Password' : 'Admin Login'}
          </h1>
          <p className="font-body text-sm text-brand-text-muted mt-2">Brad MacMichael CMS</p>
        </div>
        <div className="bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] p-8">
          {showForgot ? (
            <>
              <ForgotPasswordForm />
              <div className="text-center mt-6">
                <button onClick={() => setShowForgot(false)} className="font-body text-sm text-brand-purple hover:underline" data-testid="back-to-login">
                  Back to Login
                </button>
              </div>
            </>
          ) : (
            <>
              <form data-testid="admin-login-form" onSubmit={handleSubmit} className="space-y-5">
                {error && <div data-testid="login-error" className="bg-red-50 text-red-600 font-body text-sm p-3 rounded-lg">{error}</div>}
                <div>
                  <label className="font-body text-sm text-brand-text-muted mb-1 block">Email</label>
                  <Input data-testid="login-email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@example.com" required />
                </div>
                <div>
                  <label className="font-body text-sm text-brand-text-muted mb-1 block">Password</label>
                  <Input data-testid="login-password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password" required />
                </div>
                <Button data-testid="login-submit" type="submit" disabled={loading} className="w-full bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>
              </form>
              <div className="text-center mt-4">
                <button onClick={() => setShowForgot(true)} className="font-body text-sm text-brand-text-muted hover:text-brand-purple transition-colors" data-testid="forgot-password-link">
                  Forgot your password?
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
