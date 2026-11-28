'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FilePlus2, LogOut, PackageCheck, Pencil, ShieldCheck, Trash2, UploadCloud, X } from 'lucide-react';
import { formatFileSize } from '../../components/software/AppCard';
import api from '../../lib/api';

const emptyForm = {
  name: '', category: '', tagline: '', description: '', version: '1.0.0',
  supported_windows: 'Windows 10 and 11', features: '', changelog: '',
  installation_instructions: '', is_published: 'false',
};

export default function OwnerDashboardPage() {
  const router = useRouter();
  const [apps, setApps] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [feedback, setFeedback] = useState({ reviews: [], suggestions: [] });
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    const [applicationResponse, analyticsResponse, feedbackResponse] = await Promise.all([
      api.get('/admin/applications'),
      api.get('/admin/analytics'),
      api.get('/admin/feedback'),
    ]);
    setApps(applicationResponse.data);
    setAnalytics(analyticsResponse.data);
    setFeedback(feedbackResponse.data);
  }, []);

  useEffect(() => {
    if (!sessionStorage.getItem('ownerToken')) {
      router.replace('/owner/login');
      return;
    }
    refresh()
      .catch(() => { sessionStorage.removeItem('ownerToken'); router.replace('/owner/login'); })
      .finally(() => setLoading(false));
  }, [refresh, router]);

  const logout = () => {
    sessionStorage.removeItem('ownerToken');
    router.replace('/owner/login');
  };

  const resetForm = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setMessage('');
  };

  const startEditing = (app) => {
    setEditing(app);
    setForm({
      name: app.name || '', category: app.category || '', tagline: app.tagline || '',
      description: app.description || '', version: app.version || '1.0.0',
      supported_windows: app.supported_windows || '', features: (app.features || []).join('\n'),
      changelog: app.changelog || '', installation_instructions: app.installation_instructions || '',
      is_published: String(app.is_published),
    });
    setError('');
    setMessage('');
    document.getElementById('application-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const updateForm = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const saveApplication = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => body.append(key, value));
    const formElement = event.currentTarget;
    const installer = formElement.elements.installer.files[0];
    const icon = formElement.elements.icon.files[0];
    if (installer) body.append('installer', installer);
    if (icon) body.append('icon', icon);
    Array.from(formElement.elements.screenshots.files).forEach((file) => body.append('screenshots', file));

    try {
      const token = sessionStorage.getItem('ownerToken');
      const response = await fetch(editing ? `/api/admin/applications/${editing.id}` : '/api/admin/applications', {
        method: editing ? 'PATCH' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body,
      });
      const payload = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(payload?.detail || 'Could not save this application.');
      await refresh();
      setMessage(editing ? 'Application updated successfully.' : 'Application saved successfully.');
      setEditing(null);
      setForm(emptyForm);
      formElement.reset();
    } catch (reason) {
      setError(reason.message || 'Could not save this application.');
    } finally {
      setSaving(false);
    }
  };

  const setPublished = async (app, publish) => {
    setError('');
    const body = new FormData();
    body.append('is_published', String(publish));
    try {
      const response = await fetch(`/api/admin/applications/${app.id}`, {
        method: 'PATCH', headers: { Authorization: `Bearer ${sessionStorage.getItem('ownerToken')}` }, body,
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.detail || 'Could not update publishing status.');
      await refresh();
    } catch (reason) { setError(reason.message || 'Could not update publishing status.'); }
  };

  const deleteApplication = async (app) => {
    if (!window.confirm(`Delete ${app.name}? This removes it from the catalog.`)) return;
    setError('');
    try {
      const response = await fetch(`/api/admin/applications/${app.id}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${sessionStorage.getItem('ownerToken')}` },
      });
      if (!response.ok) {
        const payload = await response.json();
        throw new Error(payload.detail || 'Could not delete this application.');
      }
      await refresh();
      if (editing?.id === app.id) resetForm();
    } catch (reason) { setError(reason.message || 'Could not delete this application.'); }
  };

  const moderateReview = async (review, approve) => {
    setError('');
    try {
      await api.patch(`/admin/reviews/${review.id}`, { is_approved: approve });
      await refresh();
    } catch (reason) { setError(reason.response?.data?.detail || 'Could not update this review.'); }
  };

  const updateSuggestion = async (suggestion, status) => {
    setError('');
    try {
      await api.patch(`/admin/suggestions/${suggestion.id}`, { status });
      await refresh();
    } catch (reason) { setError(reason.response?.data?.detail || 'Could not update this suggestion.'); }
  };

  if (loading) return <div className="detail-loading">Opening your private dashboard…</div>;

  return (
    <div className="owner-shell owner-dashboard">
      <div className="owner-dashboard-heading">
        <div><p className="section-kicker">OWNER WORKSPACE</p><h1>Your applications.</h1><p>Upload releases, manage your catalog, and review downloads and visitor feedback.</p></div>
        <div className="owner-actions"><a href="#application-editor" className="button button-primary"><FilePlus2 size={15} /> Add application</a><button type="button" className="button button-outline" onClick={logout}><LogOut size={15} /> Sign out</button></div>
      </div>

      {error && <div className="form-error owner-alert" role="alert">{error}</div>}
      <div className="owner-stats">
        <div className="owner-stat"><span>Applications</span><strong>{analytics?.application_count ?? 0}</strong></div>
        <div className="owner-stat"><span>Published</span><strong>{analytics?.published_count ?? 0}</strong></div>
        <div className="owner-stat"><span>Total download requests</span><strong>{analytics?.total_download_requests ?? 0}</strong></div>
        <div className="owner-stat"><span>Requests today</span><strong>{analytics?.downloads_today ?? 0}</strong></div>
        <div className="owner-stat"><span>Reviews to approve</span><strong>{analytics?.pending_reviews ?? 0}</strong></div>
        <div className="owner-stat"><span>New app ideas</span><strong>{analytics?.new_suggestions ?? 0}</strong></div>
      </div>

      <section className="owner-section feedback-inbox">
        <div className="owner-section-title"><h2>Reviews &amp; suggestions</h2><span className="owner-muted">Reviews are published only after your approval.</span></div>
        {feedback.reviews.length === 0 && feedback.suggestions.length === 0 && <p className="feedback-note">No visitor feedback yet. New submissions will appear here.</p>}
        {feedback.reviews.map((review) => (
          <article className="feedback-owner-row" key={review.id}>
            <div className="feedback-owner-copy"><strong>{review.application_name} · {review.rating}/5</strong><span>By {review.display_name} · {review.is_approved ? 'Published' : 'Awaiting approval'}</span><p>{review.comment}</p></div>
            <div className="owner-app-actions"><button type="button" className="small-action" onClick={() => moderateReview(review, !review.is_approved)}>{review.is_approved ? 'Hide' : 'Approve'}</button></div>
          </article>
        ))}
        {feedback.suggestions.map((suggestion) => (
          <article className="feedback-owner-row" key={suggestion.id}>
            <div className="feedback-owner-copy"><strong>{suggestion.title}</strong><span>{suggestion.category || 'General idea'} · Received {new Date(suggestion.created_at).toLocaleDateString()}</span><p>{suggestion.details}</p></div>
            <label className="feedback-status-select">Status<select value={suggestion.status} onChange={(event) => updateSuggestion(suggestion, event.target.value)}><option value="new">New</option><option value="considering">Considering</option><option value="planned">Planned</option><option value="declined">Declined</option></select></label>
          </article>
        ))}
      </section>

      <section className="owner-section">
        <div className="owner-section-title"><h2>Your catalog</h2><span className="owner-muted">Download totals reflect recorded download requests.</span></div>
        {apps.length === 0 && <div className="catalog-empty"><PackageCheck size={24} /><strong>Your first app starts here.</strong><span>Upload an installer below to save a draft or publish it to the storefront.</span></div>}
        {apps.map((app) => (
          <div className="owner-app-row" key={app.id}>
            <div className="owner-app-icon">{app.icon_url ? <img src={app.icon_url} alt="" /> : <PackageCheck size={18} />}</div>
            <div className="owner-app-row-copy"><strong>{app.name}</strong><span>{app.category} · v{app.version} · {formatFileSize(app.file_size_bytes)} · {app.download_count} downloads</span></div>
            <span className={`status-pill${app.is_published ? ' published' : ''}`}>{app.is_published ? 'Published' : 'Draft'}</span>
            <div className="owner-app-actions">
              <button type="button" className="small-action" onClick={() => startEditing(app)}><Pencil size={12} /> Edit</button>
              <button type="button" className="small-action" onClick={() => setPublished(app, !app.is_published)}>{app.is_published ? 'Unpublish' : 'Publish'}</button>
              <button type="button" className="small-action danger" aria-label={`Delete ${app.name}`} onClick={() => deleteApplication(app)}><Trash2 size={13} /></button>
            </div>
          </div>
        ))}
      </section>

      <section className="owner-card owner-editor" id="application-editor">
        <div className="owner-section-title"><div><p className="section-kicker">{editing ? 'UPDATE YOUR LISTING' : 'PUBLISH SOMETHING NEW'}</p><h2>{editing ? `Edit ${editing.name}` : 'Application details'}</h2></div>{editing && <button type="button" className="small-action" onClick={resetForm}><X size={13} /> Cancel edit</button>}</div>
        {message && <div className="form-success">{message}</div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <form className="owner-form" onSubmit={saveApplication} key={editing?.id || 'new'}>
          <label>Application name<input name="name" value={form.name} onChange={updateForm} required maxLength={160} /></label>
          <label>Category<input name="category" value={form.category} onChange={updateForm} required maxLength={80} placeholder="Productivity, Utilities…" /></label>
          <label className="form-wide">Short description<input name="tagline" value={form.tagline} onChange={updateForm} maxLength={240} placeholder="A clear one-line summary" /></label>
          <label className="form-wide">Full description<textarea name="description" value={form.description} onChange={updateForm} placeholder="What does your application do?" /></label>
          <label>Version<input name="version" value={form.version} onChange={updateForm} required maxLength={40} /></label>
          <label>Supported Windows<input name="supported_windows" value={form.supported_windows} onChange={updateForm} placeholder="Windows 10 and 11" /></label>
          <label className="form-wide">Features <span className="form-hint">One feature per line</span><textarea name="features" value={form.features} onChange={updateForm} /></label>
          <label className="form-wide">Installation instructions<textarea name="installation_instructions" value={form.installation_instructions} onChange={updateForm} placeholder="Steps for installing and running the application" /></label>
          <label className="form-wide">Release notes<textarea name="changelog" value={form.changelog} onChange={updateForm} placeholder="What changed in this version?" /></label>
          <label>Installer file <span className="form-hint">EXE, MSI, ZIP or MSIX · max {formatFileSize(2147483648)}</span><input name="installer" type="file" accept=".exe,.msi,.zip,.msix" required={!editing && form.is_published === 'true'} /></label>
          <label>Listing status<select name="is_published" value={form.is_published} onChange={updateForm}><option value="false">Save as draft</option><option value="true">Publish now</option></select></label>
          <label>Application icon <span className="form-hint">JPG, PNG or WebP · max 8 MB</span><input name="icon" type="file" accept=".jpg,.jpeg,.png,.webp" /></label>
          <label>Screenshots <span className="form-hint">You can choose multiple images</span><input name="screenshots" type="file" accept=".jpg,.jpeg,.png,.webp" multiple /></label>
          <div className="form-wide owner-form-bottom"><span className="owner-form-note"><ShieldCheck size={14} /> Only your owner account can publish to the public catalog.</span><button type="submit" className="button button-primary" disabled={saving}><UploadCloud size={15} />{saving ? 'Saving…' : editing ? 'Save changes' : 'Save application'}</button></div>
        </form>
      </section>
    </div>
  );
}