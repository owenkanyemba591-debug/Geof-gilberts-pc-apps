'use client';

import { useState } from 'react';
import { Lightbulb, Send } from 'lucide-react';
import api from '../../lib/api';

export default function SuggestionsPage() {
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  const submitSuggestion = async (event) => {
    event.preventDefault();
    setSending(true);
    setError('');
    setStatus('');
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await api.post('/suggestions', {
        title: data.get('title'),
        category: data.get('category') || null,
        details: data.get('details'),
      });
      form.reset();
      setStatus('Thanks for the idea. It has been sent to the developer for consideration.');
    } catch (reason) {
      setError(reason.response?.data?.detail || 'Your suggestion could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="suggestions-page">
      <section className="suggestion-intro">
        <span className="empty-mark"><Lightbulb size={21} /></span>
        <p className="section-kicker">HELP SHAPE WHAT COMES NEXT</p>
        <h1>What should I build next?</h1>
        <p>Share a practical PC app idea or a feature that would make your work easier. Suggestions go directly to Geof Gilberts for review.</p>
      </section>
      <form className="owner-card suggestion-form" onSubmit={submitSuggestion}>
        <label>Idea title<input name="title" required minLength={4} maxLength={120} placeholder="A short name for your idea" /></label>
        <label>Category (optional)<input name="category" maxLength={80} placeholder="Productivity, utilities…" /></label>
        <label className="form-wide">What should it do?<textarea name="details" required minLength={10} maxLength={2000} placeholder="Describe the problem it would solve and the features that would help." /></label>
        {error && <div className="form-error form-wide" role="alert">{error}</div>}
        {status && <div className="form-success form-wide" role="status">{status}</div>}
        <div className="form-wide suggestion-submit"><span className="feedback-note">No email or account is required to send an idea.</span><button type="submit" className="button button-primary" disabled={sending}><Send size={14} />{sending ? 'Sending…' : 'Send suggestion'}</button></div>
      </form>
    </div>
  );
}