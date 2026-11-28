'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowDownToLine, ArrowLeft, Check, CircleHelp, HardDrive, MessageSquare, Monitor, PackageCheck, Send, ShieldCheck, Star } from 'lucide-react';
import AppCard, { formatFileSize } from '../../../components/software/AppCard';
import api from '../../../lib/api';

function displayDate(value) {
  if (!value) return 'Not provided';
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

export default function ApplicationDetailsPage() {
  const { slug } = useParams();
  const [app, setApp] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState({ items: [], review_count: 0, average_rating: null });
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSending, setReviewSending] = useState(false);
  const [state, setState] = useState('loading');

  useEffect(() => {
    if (!slug) return;
    api.get(`/applications/${encodeURIComponent(slug)}`)
      .then(({ data }) => { setApp(data); setState('ready'); })
      .catch(() => setState('missing'));
  }, [slug]);

  useEffect(() => {
    if (!app) return;
    api.get('/applications', { params: { category: app.category, sort: 'popular' } })
      .then(({ data }) => setRelated(data.filter((item) => item.slug !== app.slug).slice(0, 3)))
      .catch(() => setRelated([]));
  }, [app]);

  useEffect(() => {
    if (!app) return;
    api.get(`/applications/${encodeURIComponent(app.slug)}/reviews`)
      .then(({ data }) => setReviews(data))
      .catch(() => setReviews({ items: [], review_count: 0, average_rating: null }));
  }, [app]);

  const submitReview = async (event) => {
    event.preventDefault();
    setReviewSending(true);
    setReviewError('');
    setReviewMessage('');
    try {
      await api.post(`/applications/${encodeURIComponent(app.slug)}/reviews`, {
        display_name: reviewName || 'Guest',
        rating: Number(reviewRating),
        comment: reviewComment,
      });
      setReviewComment('');
      setReviewMessage('Thanks for sharing your experience. Your review will appear after a quick review by the developer.');
    } catch (reason) {
      setReviewError(reason.response?.data?.detail || 'Your review could not be submitted. Please try again.');
    } finally {
      setReviewSending(false);
    }
  };

  const startDownload = () => {
    if (!app?.file_available) return;
    const requestId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    window.location.assign(`/api/applications/${encodeURIComponent(app.slug)}/download?request_id=${encodeURIComponent(requestId)}`);
  };

  if (state === 'loading') return <div className="detail-loading">Loading application details…</div>;
  if (state === 'missing') return <div className="detail-error"><strong>Application not found.</strong><p>This application may have been unpublished or the address may be incorrect.</p><Link href="/apps" className="text-link">Back to applications</Link></div>;

  return (
    <div className="detail-page">
      <Link href="/apps" className="detail-back"><ArrowLeft size={15} /> All applications</Link>
      <section className="detail-hero">
        <div>
          <div className="detail-title-row">
            <div className="detail-icon">{app.icon_url ? <img src={app.icon_url} alt={`${app.name} icon`} /> : <PackageCheck size={28} />}</div>
            <div><p className="detail-category">{app.category}</p><h1>{app.name}</h1><p className="detail-tagline">{app.tagline}</p></div>
          </div>
          <p className="detail-description">{app.description || 'Application details are being prepared.'}</p>
        </div>
        <div className="detail-download-box">
          <button type="button" className="button button-primary download-primary" onClick={startDownload} disabled={!app.file_available}>
            <ArrowDownToLine size={17} /> {app.file_available ? 'Download for Windows' : 'Download unavailable'}
          </button>
          <p className="download-file-info">Version {app.version}<span>·</span>{formatFileSize(app.file_size_bytes)}</p>
          <p className="download-file-info">{app.file_name || 'Installer not uploaded'}</p>
          <p className="download-note">Downloads are delivered directly from Geof Gilberts.</p>
        </div>
      </section>

      <div className="detail-content-grid">
        <div>
          {app.features?.length > 0 && <section className="detail-panel"><h2>What it does</h2><ul className="feature-list">{app.features.map((feature, index) => <li key={`${feature}-${index}`}><Check size={14} />{feature}</li>)}</ul></section>}
          {app.screenshots?.length > 0 && <section className="detail-panel"><h2>Application screenshots</h2><div className="detail-screenshots">{app.screenshots.map((source, index) => <img src={source} alt={`${app.name} screenshot ${index + 1}`} key={source} />)}</div></section>}
          <section className="detail-panel"><h2>Installation</h2><p className="changelog-copy">{app.installation_instructions || 'Download the installer, open the downloaded file, and follow the on-screen setup instructions.'}</p></section>
          <section className="detail-panel"><h2>Release notes</h2><p className="changelog-copy">{app.changelog || 'No release notes have been added for this version.'}</p></section>
        </div>
        <aside>
          <section className="detail-panel"><h2>Requirements &amp; details</h2><div className="requirements-table">
            <div className="requirement-row"><span><Monitor size={13} /> Windows</span><strong>{app.supported_windows || 'Not specified'}</strong></div>
            <div className="requirement-row"><span><HardDrive size={13} /> File size</span><strong>{formatFileSize(app.file_size_bytes)}</strong></div>
            <div className="requirement-row"><span><PackageCheck size={13} /> Version</span><strong>{app.version}</strong></div>
            <div className="requirement-row"><span><ShieldCheck size={13} /> Publisher</span><strong>Geof Gilberts</strong></div>
            <div className="requirement-row"><span>Released</span><strong>{displayDate(app.created_at)}</strong></div>
            <div className="requirement-row"><span>Updated</span><strong>{displayDate(app.updated_at)}</strong></div>
            <div className="requirement-row"><span>Downloads</span><strong>{app.download_count || 0}</strong></div>
          </div></section>
          <section className="detail-panel"><h2><CircleHelp size={15} /> Common questions</h2><div className="faq-item"><strong>Is this application for Windows?</strong><p>Yes. Supported Windows versions are listed above.</p></div><div className="faq-item"><strong>How do I install it?</strong><p>Use the installation notes on this page and follow the installer prompts.</p></div></section>
        </aside>
      </div>

      <section className="detail-panel detail-reviews">
        <div className="review-heading">
          <div><h2><MessageSquare size={15} /> Reviews &amp; comments</h2><p>{reviews.review_count ? `${reviews.review_count} approved review${reviews.review_count === 1 ? '' : 's'}` : 'Be the first to share your experience.'}</p></div>
          {reviews.average_rating !== null && <div className="review-average"><Star size={15} fill="currentColor" /> {reviews.average_rating} <span>/ 5</span></div>}
        </div>
        <form className="feedback-form" onSubmit={submitReview}>
          <label>Your name (optional)<input value={reviewName} onChange={(event) => setReviewName(event.target.value)} maxLength={80} placeholder="Guest" /></label>
          <label>Rating<select value={reviewRating} onChange={(event) => setReviewRating(event.target.value)}><option value="5">5 — Excellent</option><option value="4">4 — Good</option><option value="3">3 — Okay</option><option value="2">2 — Needs work</option><option value="1">1 — Poor</option></select></label>
          <label className="feedback-wide">Your review<textarea value={reviewComment} onChange={(event) => setReviewComment(event.target.value)} required minLength={4} maxLength={2000} placeholder={`What do you think about ${app.name}?`} /></label>
          {reviewError && <p className="form-error feedback-wide" role="alert">{reviewError}</p>}
          {reviewMessage && <p className="form-success feedback-wide" role="status">{reviewMessage}</p>}
          <div className="feedback-wide"><button type="submit" className="button button-primary" disabled={reviewSending}><Send size={14} />{reviewSending ? 'Sending…' : 'Submit review'}</button><span className="feedback-note">Reviews are checked before appearing publicly.</span></div>
        </form>
        <div className="review-list" aria-live="polite">
          {reviews.items.map((review) => <article className="review-item" key={review.id}><div className="review-item-top"><strong>{review.display_name}</strong><span className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span></div><p>{review.comment}</p><time>{displayDate(review.created_at)}</time></article>)}
        </div>
      </section>

      {related.length > 0 && <section className="related-section"><div className="section-heading"><div><p className="section-kicker">KEEP EXPLORING</p><h2>More from this collection</h2></div></div><div className="app-grid">{related.map((item) => <AppCard key={item.id} app={item} />)}</div></section>}
    </div>
  );
}