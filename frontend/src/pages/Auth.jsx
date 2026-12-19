import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errMsg } from '../services/api.js';

// Shared card layout for the login and register screens.
function AuthCard({ title, subtitle, error, onSubmit, children, footer }) {
  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="brand brand-lg">
          <span className="brand-mark">✓</span> TaskFlow
        </div>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        {error && <div className="alert alert-error">{error}</div>}
        {children}
        <p className="auth-switch">{footer}</p>
      </form>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) return setError('Please enter your email and password');
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (err) {
      setError(errMsg(err));
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to see your tasks."
      error={error}
      onSubmit={submit}
      footer={<>New here? <Link to="/register">Create an account</Link></>}
    >
      <label className="field">
        <span>Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
      </label>
      <label className="field">
        <span>Password</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Your password" autoComplete="current-password" />
      </label>
      <button className="btn btn-primary btn-block" disabled={loading}>
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
    </AuthCard>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.password) return setError('Please fill in all fields');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setLoading(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      navigate('/');
    } catch (err) {
      setError(errMsg(err));
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="Your tasks are private — only you can see them."
      error={error}
      onSubmit={submit}
      footer={<>Already have an account? <Link to="/login">Sign in</Link></>}
    >
      <label className="field">
        <span>Full name</span>
        <input value={form.name} onChange={set('name')} placeholder="Your name" autoComplete="name" />
      </label>
      <label className="field">
        <span>Email</span>
        <input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" />
      </label>
      <div className="row">
        <label className="field">
          <span>Password</span>
          <input type="password" value={form.password} onChange={set('password')} placeholder="Min. 6 characters" autoComplete="new-password" />
        </label>
        <label className="field">
          <span>Confirm password</span>
          <input type="password" value={form.confirm} onChange={set('confirm')} placeholder="Repeat password" autoComplete="new-password" />
        </label>
      </div>
      <button className="btn btn-primary btn-block" disabled={loading}>
        {loading ? 'Creating account…' : 'Create account'}
      </button>
    </AuthCard>
  );
}
