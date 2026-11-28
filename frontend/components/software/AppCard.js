import Link from 'next/link';
import { ArrowDownToLine, ArrowUpRight, Box } from 'lucide-react';

export function formatFileSize(bytes) {
  if (!bytes) return 'Size shown on details';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

export default function AppCard({ app }) {
  return (
    <article className="app-card">
      <Link href={`/apps/${app.slug}`} className="app-card-main">
        <div className="app-icon-wrap">
          {app.icon_url ? <img src={app.icon_url} alt="" className="app-icon-image" /> : <span className="app-icon-fallback"><Box size={25} /></span>}
        </div>
        <span className="app-card-copy">
          <span className="app-category">{app.category}</span>
          <span className="app-card-title">{app.name}</span>
          <span className="app-card-tagline">{app.tagline || app.description || 'A PC application from Geof Gilberts.'}</span>
        </span>
        <ArrowUpRight className="app-card-arrow" size={18} />
      </Link>
      <div className="app-card-meta">
        <span>Version {app.version}</span>
        <span className="app-meta-separator" />
        <span>{formatFileSize(app.file_size_bytes)}</span>
        <span className="app-download-count"><ArrowDownToLine size={13} /> {app.download_count ?? 0}</span>
      </div>
    </article>
  );
}