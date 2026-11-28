'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, ArrowDownToLine, Boxes, Clock3, Eye, Gauge, LogOut, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import api from '../../lib/api';

function Metric({ label, value, icon: Icon, note }) {
  return <article className="board-metric"><span className="board-metric-icon"><Icon size={17} /></span><span className="board-metric-label">{label}</span><strong>{value}</strong><small>{note}</small></article>;
}

export default function AnalyticsBoardPage() {
  const router = useRouter();
  const [analytics, setAnalytics] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const [analyticsResponse, applicationsResponse] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/applications'),
      ]);
      setAnalytics(analyticsResponse.data);
      setApplications(applicationsResponse.data.filter((application) => application.is_published));
      setUpdatedAt(new Date());
      setError('');
    } catch (reason) {
      if (reason.response?.status === 401 || reason.response?.status === 503) {
        sessionStorage.removeItem('ownerToken');
        router.replace('/owner/login?next=/board');
      } else {
        setError('The analytics service could not be reached. Check the website connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!sessionStorage.getItem('ownerToken')) {
      router.replace('/owner/login?next=/board');
      return undefined;
    }
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => window.clearInterval(timer);
  }, [refresh, router]);

  const logout = () => {
    sessionStorage.removeItem('ownerToken');
    router.replace('/owner/login?next=/board');
  };

  const dailyVisits = analytics?.daily_page_views || [];
  const maxDailyViews = Math.max(...dailyVisits.map((day) => day.views), 1);

  if (loading) return <div className="detail-loading">Connecting to Geof Gilberts analytics…</div>;

  return (
    <div className="board-shell">
      <aside className="board-sidebar">
        <div className="board-brand"><span className="brand-mark">G</span><div><strong>Geof Gilberts</strong><small>ANALYTICAL BOARD</small></div></div>
        <nav aria-label="Analytics board"><a href="#overview" className="board-nav-active"><Activity size={15} /> Overview</a><a href="#visits"><Eye size={15} /> Visitors</a><a href="#downloads"><ArrowDownToLine size={15} /> Downloads</a><a href="#applications"><Boxes size={15} /> Applications</a></nav>
        <button type="button" className="board-logout" onClick={logout}><LogOut size={15} /> Sign out</button>
      </aside>
      <main className="board-main">
        <header className="board-header"><div><p className="section-kicker">PRIVATE OWNER DASHBOARD</p><h1>Website overview</h1><p>Page visits and download requests from your storefront. Refreshes automatically every 30 seconds.</p></div><button type="button" className="button button-outline" onClick={() => { setLoading(true); refresh(); }}><RefreshCw size={14} /> Refresh</button></header>
        {error && <div className="form-error board-alert" role="alert">{error}</div>}
        {analytics && <>
          <section className="board-metrics" id="overview">
            <Metric label="Total downloads" value={analytics.total_download_requests} icon={ArrowDownToLine} note="Recorded download requests" />
            <Metric label="Downloads today" value={analytics.downloads_today} icon={Activity} note="Since midnight" />
            <Metric label="This week" value={analytics.downloads_this_week} icon={Clock3} note="Current calendar week" />
            <Metric label="This month" value={analytics.downloads_this_month} icon={Gauge} note="Current calendar month" />
            <Metric label="Published apps" value={analytics.published_count} icon={Boxes} note={`${analytics.application_count} total listings`} />
            <Metric label="Visitors today" value={analytics.visitors_today} icon={Users} note="Approx. browser sessions" />
            <Metric label="Page views today" value={analytics.page_views_today} icon={Eye} note="Public storefront pages" />
            <Metric label="7-day page views" value={analytics.page_views_this_week} icon={Eye} note="Rolling seven-day total" />
            <Metric label="All-time page views" value={analytics.total_page_views} icon={Activity} note="Recorded since analytics launch" />
          </section>
          <section className="board-panel" id="visits"><div className="board-panel-title"><div><p className="section-kicker">WEBSITE VISITS</p><h2>Page views over the last seven days</h2></div><span className="board-live"><span /> Live data</span></div>
            <div className="board-visits-chart">{dailyVisits.map((day) => <div className="board-visit-day" key={day.date}><span>{new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' })}</span><div className="board-visit-track"><span style={{ width: `${(day.views / maxDailyViews) * 100}%` }} /></div><strong>{day.views}</strong></div>)}</div>
            <div className="board-top-pages"><h3>Most visited pages</h3>{analytics.top_pages?.length ? analytics.top_pages.map((page) => <div className="board-page-row" key={page.path}><span>{page.path}</span><strong>{page.views} views</strong></div>) : <p className="board-empty">Page visit data will appear here as people browse.</p>}</div>
          </section>
          <section className="board-panel" id="downloads"><div className="board-panel-title"><div><p className="section-kicker">DOWNLOADS</p><h2>Most downloaded applications</h2></div><span className="board-live"><span /> Live data</span></div>
            {applications.length === 0 ? <p className="board-empty">Publish an application to start seeing download activity.</p> : <div className="board-app-list">{[...applications].sort((a, b) => b.download_count - a.download_count).slice(0, 8).map((application, index) => <div className="board-app-row" key={application.id}><span className="board-app-rank">{String(index + 1).padStart(2, '0')}</span><div className="board-app-copy"><strong>{application.name}</strong><span>Version {application.version} · {application.category}</span></div><strong className="board-app-count">{application.download_count} <small>requests</small></strong></div>)}</div>}
          </section>
          <section className="board-footnote" id="applications"><ShieldCheck size={16} /><span>Visitor counts are approximate browser sessions based on a random session-storage ID. The analytics table stores page paths and a one-way hash only; it does not store IP addresses, names, email addresses, or query strings. Download requests are not the same as confirmed installer completions.</span></section>
          <footer className="board-update">{updatedAt && `Last updated ${updatedAt.toLocaleTimeString()}`}</footer>
        </>}
      </main>
    </div>
  );
}