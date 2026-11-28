'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, KeyRound, LockKeyhole } from 'lucide-react';

export default function OwnerLoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const body = new URLSearchParams({ username: formData.get('username'), password: formData.get('password') });
    try {
      const response = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || 'Unable to sign in.');
      sessionStorage.setItem('ownerToken', payload.access_token);
      router.push(new URLSearchParams(window.location.search).get('next') === '/board' ? '/board' : '/owner');
    } catch (reason) {
      setError(reason.message || 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="owner-shell owner-login-wrap">
      <Link href="/" className="detail-back"><ArrowLeft size={15} /> Back to the storefront</Link>
      <section className="owner-card">
        <div className="owner-heading"><span className="empty-mark"><LockKeyhole size={20} /></span><p className="section-kicker">PRIVATE OWNER ACCESS</p><h1>Welcome back.</h1><p>Sign in to manage your Geof Gilberts PC applications. Only the configured owner can publish software.</p></div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <form className="owner-form owner-login-form" onSubmit={submit}>
          <label className="form-wide">Owner username<input name="username" autoComplete="username" required /></label>
          <label className="form-wide">Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <button type="submit" className="button button-primary form-wide" disabled={loading}><KeyRound size={15} />{loading ? 'Signing in…' : 'Sign in securely'}</button>
        </form>
        <p className="login-private-note">Owner credentials are configured on the server and are never shown publicly.</p>
      </section>
    </div>
  );
}