'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BadgeCheck, Boxes, Download, ShieldCheck, Sparkles } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import AppCard from '../components/software/AppCard';
import api from '../lib/api';

export default function HomePage() {
  const [apps, setApps] = useState([]);
  const [latest, setLatest] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catalogState, setCatalogState] = useState('loading');

  useEffect(() => {
    Promise.all([
      api.get('/applications?sort=popular'),
      api.get('/applications?sort=newest'),
      api.get('/applications/categories'),
    ])
      .then(([popularResponse, latestResponse, categoryResponse]) => {
        setApps(popularResponse.data);
        setLatest(latestResponse.data);
        setCategories(categoryResponse.data);
        setCatalogState('ready');
      })
      .catch(() => setCatalogState('unavailable'));
  }, []);

  return (
    <div className="home-page">
      <Navbar />
      <main>
        <section className="home-hero">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-content">
            <div className="hero-kicker"><span className="kicker-spark"><Sparkles size={14} /></span> INDEPENDENT SOFTWARE STUDIO <span className="kicker-line" /></div>
            <h1>Technology built<br />to make a <span>difference.</span></h1>
            <p className="hero-subtitle">Discover powerful PC applications designed, developed and delivered by Geof Gilberts.</p>
            <div className="hero-actions">
              <Link href="/apps" className="button button-primary">Explore applications <ArrowRight size={17} /></Link>
              <a href="#about" className="button button-quiet">Meet the studio <ArrowUpRight size={16} /></a>
            </div>
            <div className="hero-trust"><ShieldCheck size={16} /> Direct from the developer <span /> Clear versions. Straightforward downloads.</div>
          </div>
          <div className="hero-art" aria-label="Abstract illustration of connected software windows">
            <div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" />
            <div className="art-window window-back"><div /><div /><div /><span /></div>
            <div className="art-window window-front"><div className="window-top"><i /><i /><i /><span>GG / STUDIO</span></div><div className="window-mark">G<span>.</span></div><div className="window-lines"><i /><i /><i /></div><div className="window-chip"><BadgeCheck size={13} /> Built with purpose</div></div>
            <span className="art-star star-one">✳</span><span className="art-star star-two">✦</span>
          </div>
          <div className="hero-bottomline"><span>GOOD SOFTWARE SHOULD FEEL SIMPLE.</span><span>DESIGNED FOR WINDOWS <span className="windows-bullet">10 / 11</span></span></div>
        </section>

        <section className="home-section featured-section" id="featured">
          <div className="section-heading">
            <div><p className="section-kicker">THE COLLECTION</p><h2>Made by Geof. Ready for you.</h2><p className="section-description">Useful tools, built with care and shared directly by their developer.</p></div>
            <Link href="/apps" className="text-link">Browse all apps <ArrowRight size={16} /></Link>
          </div>
          {catalogState === 'loading' && <div className="catalog-message">Loading the latest applications…</div>}
          {catalogState === 'unavailable' && <div className="catalog-message catalog-warning">The application catalog is temporarily unavailable. Please try again shortly.</div>}
          {catalogState === 'ready' && apps.length === 0 && <div className="empty-catalog"><span className="empty-mark"><Boxes size={22} /></span><div><h3>The collection is taking shape.</h3><p>New applications will appear here as soon as they are released.</p></div></div>}
          {catalogState === 'ready' && apps.length > 0 && <div className="app-grid">{apps.slice(0, 3).map((app) => <AppCard key={app.id} app={app} />)}</div>}
          {catalogState === 'ready' && latest.length > 0 && <div className="home-latest"><div className="section-heading"><div><p className="section-kicker">FRESH FROM THE STUDIO</p><h2>Recently released</h2></div></div><div className="app-grid">{latest.slice(0, 3).map((app) => <AppCard key={app.id} app={app} />)}</div></div>}
          {catalogState === 'ready' && categories.length > 0 && <div className="home-categories"><div className="category-heading"><p className="section-kicker">FIND YOUR KIND OF TOOL</p><h2>Browse by category</h2></div><div className="category-pills">{categories.map((category) => <Link href={`/apps?category=${encodeURIComponent(category)}`} key={category} className="category-pill">{category}<ArrowUpRight size={13} /></Link>)}</div></div>}
        </section>

        <section className="home-principles">
          <div className="principle-intro"><span className="principle-mark">GG</span><p className="section-kicker">A PERSONAL PROMISE</p><h2>Good technology<br />should feel <em>human.</em></h2></div>
          <div className="principle-card"><span className="principle-number">01</span><ShieldCheck size={20} /><h3>From the source</h3><p>Every application is published by its developer, with versions and details kept clear.</p></div>
          <div className="principle-card"><span className="principle-number">02</span><Download size={20} /><h3>Easy to get started</h3><p>Find the right tool, check what it needs, and download it without the noise.</p></div>
          <div className="principle-card"><span className="principle-number">03</span><Sparkles size={20} /><h3>Made with intention</h3><p>Thoughtful software for everyday work, designed to be useful and dependable.</p></div>
        </section>

        <section className="about-section" id="about">
          <div><p className="section-kicker">ABOUT GEOF GILBERTS INNOVATIONS</p><h2>Small studio.<br /><span>Useful ideas.</span></h2></div>
          <div className="about-copy"><p>Geof Gilberts Innovations creates practical PC applications. This is the home for those tools: a direct, considered place to discover what’s available and get the latest release.</p><p><strong>Developer:</strong> Owen Kanyemba</p><Link href="/apps" className="text-link">Find your next tool <ArrowRight size={16} /></Link></div>
        </section>
      </main>
      <footer className="site-footer home-footer"><Link href="/" className="footer-brand">GEOF GILBERTS <span>INNOVATIONS</span></Link><span>Developed by Owen Kanyemba</span><span>© {new Date().getFullYear()} Geof Gilberts Innovations</span></footer>
    </div>
  );
}
