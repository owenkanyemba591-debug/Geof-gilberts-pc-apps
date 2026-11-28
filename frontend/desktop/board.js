const loginPanel = document.getElementById('login-panel');
const dashboardPanel = document.getElementById('dashboard-panel');
const loginForm = document.getElementById('login-form');
const loginButton = document.getElementById('login-button');
const loginError = document.getElementById('login-error');
const dashboardError = document.getElementById('dashboard-error');
const connectionState = document.getElementById('connection-state');
const refreshButton = document.getElementById('refresh-button');
const signOutButton = document.getElementById('sign-out');

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function formatNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? new Intl.NumberFormat().format(number) : '0';
}

function showLogin(message = '') {
  loginPanel.hidden = false;
  dashboardPanel.hidden = true;
  signOutButton.hidden = true;
  connectionState.textContent = 'Awaiting sign-in';
  loginError.textContent = message;
}

function showDashboard() {
  loginPanel.hidden = true;
  dashboardPanel.hidden = false;
  signOutButton.hidden = false;
}

function setValue(id, value) {
  document.getElementById(id).textContent = formatNumber(value);
}

function renderAnalytics({ analytics, applications, updatedAt }) {
  const downloads = [...applications].sort((first, second) => second.download_count - first.download_count);
  const maximum = Math.max(1, ...downloads.map((application) => Number(application.download_count) || 0));

  setValue('metric-total', analytics.total_download_requests);
  setValue('metric-today', analytics.downloads_today);
  setValue('metric-week', analytics.downloads_this_week);
  setValue('metric-month', analytics.downloads_this_month);
  setValue('metric-published', analytics.published_count);
  setValue('metric-visitors', analytics.visitors_today);
  setValue('metric-pageviews-today', analytics.page_views_today);
  setValue('metric-pageviews-week', analytics.page_views_this_week);
  document.getElementById('metric-listings').textContent = `${formatNumber(analytics.application_count)} total listings`;
  setValue('summary-listings', analytics.application_count);
  setValue('summary-published', analytics.published_count);
  setValue('summary-drafts', Math.max(0, analytics.application_count - analytics.published_count));
  document.getElementById('updated-at').textContent = new Date(updatedAt).toLocaleTimeString();
  document.getElementById('application-count').textContent = `${formatNumber(downloads.length)} ${downloads.length === 1 ? 'app' : 'apps'}`;

  const dailyPageViews = Array.isArray(analytics.daily_page_views) ? analytics.daily_page_views : [];
  const maxDailyViews = Math.max(1, ...dailyPageViews.map((day) => Number(day.views) || 0));
  document.getElementById('daily-page-views').innerHTML = dailyPageViews.length
    ? dailyPageViews.map((day) => {
      const views = Math.max(0, Number(day.views) || 0);
      const weekday = new Date(`${day.date}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' });
      const width = views ? Math.max(3, (views / maxDailyViews) * 100) : 0;
      return `<div class="daily-view-row"><div class="daily-view-label"><span>${escapeHtml(weekday)}</span><strong>${formatNumber(views)}</strong></div><div class="daily-view-track"><progress value="${width}" max="100" aria-label="${formatNumber(views)} page views"></progress></div></div>`;
    }).join('')
    : '<p class="empty-state">Page view data will appear here as people browse.</p>';

  const topPages = Array.isArray(analytics.top_pages) ? analytics.top_pages : [];
  document.getElementById('top-pages-list').innerHTML = topPages.length
    ? topPages.map((page) => `<div class="top-page-row"><span title="${escapeHtml(page.path)}">${escapeHtml(page.path)}</span><strong>${formatNumber(page.views)}</strong></div>`).join('')
    : '<p class="empty-state">No page views recorded this week.</p>';

  const popular = document.getElementById('popular-apps');
  if (!downloads.length) {
    popular.innerHTML = '<p class="empty-state">Publish an application to start seeing download activity.</p>';
  } else {
    popular.innerHTML = downloads.slice(0, 6).map((application) => {
      const count = Number(application.download_count) || 0;
      const width = Math.max(count > 0 ? 3 : 0, (count / maximum) * 100);
      return `<div class="popular-row"><span class="popular-name" title="${escapeHtml(application.name)}">${escapeHtml(application.name)}</span><span class="bar-track"><progress class="bar-fill" value="${width}" max="100" aria-label="${formatNumber(count)} download requests"></progress></span><strong class="popular-count">${formatNumber(count)}</strong></div>`;
    }).join('');
  }

  const rows = document.getElementById('application-rows');
  const emptyApps = document.getElementById('empty-apps');
  emptyApps.hidden = downloads.length > 0;
  rows.innerHTML = downloads.map((application) => (
    `<tr><td>${escapeHtml(application.name)}</td><td>${escapeHtml(application.version || '—')}</td><td>${escapeHtml(application.category || '—')}</td><td>${formatNumber(application.download_count)}</td></tr>`
  )).join('');
}

async function refreshAnalytics() {
  refreshButton.disabled = true;
  connectionState.textContent = 'Syncing…';
  dashboardError.hidden = true;
  try {
    const data = await window.geofDesktop.loadAnalytics();
    renderAnalytics(data);
    connectionState.textContent = 'Connected';
  } catch (error) {
    connectionState.textContent = 'Connection issue';
    dashboardError.textContent = error.message || 'Analytics could not be refreshed.';
    dashboardError.hidden = false;
    if (/sign in|401|owner/i.test(dashboardError.textContent)) showLogin('Your owner session ended. Sign in again to continue.');
  } finally {
    refreshButton.disabled = false;
  }
}

window.geofDesktop.getSiteUrl().then((siteUrl) => {
  document.getElementById('connected-site').textContent = siteUrl ? new URL(siteUrl).host : 'Not configured';
}).catch(() => {
  document.getElementById('connected-site').textContent = 'Unavailable';
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginError.textContent = '';
  loginButton.disabled = true;
  const formData = new FormData(loginForm);
  try {
    await window.geofDesktop.login({ username: formData.get('username'), password: formData.get('password') });
    loginForm.reset();
    showDashboard();
    await refreshAnalytics();
  } catch (error) {
    loginError.textContent = error.message || 'Sign-in failed. Check your credentials and website connection.';
  } finally {
    loginButton.disabled = false;
  }
});

refreshButton.addEventListener('click', refreshAnalytics);
signOutButton.addEventListener('click', async () => {
  await window.geofDesktop.signOut();
  showLogin();
});
document.getElementById('change-site').addEventListener('click', () => window.geofDesktop.openSettings());

window.setInterval(() => {
  if (!dashboardPanel.hidden) refreshAnalytics();
}, 30000);