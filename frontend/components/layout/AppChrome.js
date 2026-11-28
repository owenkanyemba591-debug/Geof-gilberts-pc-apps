'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from './Navbar';
import api from '../../lib/api';

export default function AppChrome({ children }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname === '/board' || pathname === '/owner' || pathname.startsWith('/owner/')) return;

    try {
      let visitorSessionId = sessionStorage.getItem('gg-analytics-session');
      if (!visitorSessionId) {
        visitorSessionId = window.crypto.randomUUID();
        sessionStorage.setItem('gg-analytics-session', visitorSessionId);
      }
      api.post('/analytics/visit', { visitor_session_id: visitorSessionId, page_path: pathname }).catch(() => undefined);
    } catch {
      return;
    }
  }, [pathname]);

  if (pathname === '/' || pathname === '/board') return children;

  return (
    <>
      <Navbar />
      <main className="page-main">{children}</main>
      <footer className="site-footer compact-footer">
        <span>© {new Date().getFullYear()} Geof Gilberts Innovations</span>
        <span>Developed by Owen Kanyemba</span>
      </footer>
    </>
  );
}