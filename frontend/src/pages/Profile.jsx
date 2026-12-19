import { useState, useEffect } from 'react';
import api, { errMsg } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', phone: '', bio: '' });
  const [profileMsg, setProfileMsg] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState(null);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    api
      .get('/users/me')
      .then(({ data }) => {
        const u = data.user;
        setForm({ name: u.name || '', email: u.email || '', phone: u.phone || '', bio: u.bio || '' });
      })
      .catch((err) => setProfileMsg({ type: 'error', text: errMsg(err) }));
  }, []);

  const setF = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const setP = (k) => (e) => setPw((f) => ({ ...f, [k]: e.target.value }));

  const saveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg(null);
    if (!form.name.trim()) return setProfileMsg({ type: 'error', text: 'Name cannot be empty' });
    setSavingProfile(true);
    try {
      const { data } = await api.put('/users/me', form);
      updateUser(data.user);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: errMsg(err) });
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (!pw.currentPassword || !pw.newPassword) return setPwMsg({ type: 'error', text: 'Please fill in all password fields' });
    if (pw.newPassword.length < 6) return setPwMsg({ type: 'error', text: 'New password must be at least 6 characters' });
    if (pw.newPassword !== pw.confirm) return setPwMsg({ type: 'error', text: 'New passwords do not match' });
    setSavingPw(true);
    try {
      await api.put('/users/me/password', {
        currentPassword: pw.currentPassword,
        newPassword: pw.newPassword,
      });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      setPwMsg({ type: 'success', text: 'Password changed successfully' });
    } catch (err) {
      setPwMsg({ type: 'error', text: errMsg(err) });
    } finally {
      setSavingPw(false);
    }
  };

  const joined = user?.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : null;

  return (
    <main className="container narrow">
      <div className="page-head">
        <div>
          <h1>Your profile</h1>
          <p className="muted">{joined ? `Member since ${joined}` : 'Manage your account details'}</p>
        </div>
      </div>

      <form className="card" onSubmit={saveProfile}>
        <h2>Profile details</h2>
        {profileMsg && <div className={`alert alert-${profileMsg.type}`}>{profileMsg.text}</div>}
        <div className="row">
          <label className="field">
            <span>Full name</span>
            <input value={form.name} onChange={setF('name')} />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={setF('email')} />
          </label>
        </div>
        <label className="field">
          <span>Phone</span>
          <input value={form.phone} onChange={setF('phone')} placeholder="Optional" />
        </label>
        <label className="field">
          <span>About you</span>
          <textarea rows={3} maxLength={300} value={form.bio} onChange={setF('bio')} placeholder="A short bio (optional)" />
        </label>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={savingProfile}>
            {savingProfile ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>

      <form className="card" onSubmit={savePassword}>
        <h2>Change password</h2>
        {pwMsg && <div className={`alert alert-${pwMsg.type}`}>{pwMsg.text}</div>}
        <label className="field">
          <span>Current password</span>
          <input type="password" value={pw.currentPassword} onChange={setP('currentPassword')} autoComplete="current-password" />
        </label>
        <div className="row">
          <label className="field">
            <span>New password</span>
            <input type="password" value={pw.newPassword} onChange={setP('newPassword')} autoComplete="new-password" />
          </label>
          <label className="field">
            <span>Confirm new password</span>
            <input type="password" value={pw.confirm} onChange={setP('confirm')} autoComplete="new-password" />
          </label>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={savingPw}>
            {savingPw ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </main>
  );
}
