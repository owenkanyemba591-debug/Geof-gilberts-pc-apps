'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Boxes, Search, SlidersHorizontal } from 'lucide-react';
import AppCard from '../../components/software/AppCard';
import api from '../../lib/api';

export default function ApplicationsPage() {
  const [apps, setApps] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('newest');
  const [state, setState] = useState('loading');

  useEffect(() => {
    api.get('/applications/categories').then(({ data }) => setCategories(data)).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    const initialCategory = new URLSearchParams(window.location.search).get('category');
    if (initialCategory) setCategory(initialCategory);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setState('loading');
      api.get('/applications', { params: { q: search || undefined, category, sort } })
        .then(({ data }) => { setApps(data); setState('ready'); })
        .catch(() => setState('unavailable'));
    }, 180);
    return () => clearTimeout(timer);
  }, [search, category, sort]);

  return (
    <div className="apps-page">
      <div className="apps-page-heading">
        <div><p className="section-kicker">GEOF GILBERTS COLLECTION</p><h1>Explore applications</h1><p>Discover PC tools built by Geof Gilberts. Each listing includes the details you need before you download.</p></div>
        <Link href="/#about" className="text-link">About the studio <span aria-hidden="true">↗</span></Link>
      </div>

      <div className="catalog-toolbar">
        <label className="catalog-search"><Search size={17} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search applications" aria-label="Search applications" /></label>
        <SlidersHorizontal size={15} className="toolbar-filter-icon" />
        <select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>
          {categories.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort applications">
          <option value="newest">Newest</option>
          <option value="popular">Most downloaded</option>
          <option value="updated">Recently updated</option>
        </select>
        {state === 'ready' && <span className="catalog-result-count">{apps.length} {apps.length === 1 ? 'application' : 'applications'}</span>}
      </div>

      <div className="catalog-grid" aria-live="polite">
        {state === 'loading' && <div className="catalog-message">Finding applications…</div>}
        {state === 'unavailable' && <div className="catalog-empty"><strong>Catalog unavailable</strong><span>We couldn’t reach the application catalog. Please try again in a moment.</span></div>}
        {state === 'ready' && apps.length === 0 && <div className="catalog-empty"><Boxes size={25} /><strong>{search || category !== 'all' ? 'No matching applications' : 'The catalog is getting ready'}</strong><span>{search || category !== 'all' ? 'Try another search or category.' : 'Applications will appear here after they are published.'}</span></div>}
        {state === 'ready' && apps.map((app) => <AppCard key={app.id} app={app} />)}
      </div>
    </div>
  );
}