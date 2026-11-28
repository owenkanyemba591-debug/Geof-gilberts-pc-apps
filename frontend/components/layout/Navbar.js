'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Menu, PackageCheck, X } from 'lucide-react';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="site-header">
      <nav className="nav-shell" aria-label="Main navigation">
        <Link href="/" className="brand-lockup" onClick={() => setIsOpen(false)}>
          <span className="brand-mark" aria-hidden="true">G</span>
          <span className="brand-wordmark">geofgilberts<span>.</span></span>
          <span className="brand-divider" />
          <span className="brand-product">PC apps</span>
        </Link>

        <div className={`nav-links${isOpen ? ' nav-links-open' : ''}`}>
          <Link href="/apps" className="nav-item" onClick={() => setIsOpen(false)}>Explore apps</Link>
          <Link href="/suggestions" className="nav-item" onClick={() => setIsOpen(false)}>Suggest an app</Link>
          <a href="/#about" className="nav-item" onClick={() => setIsOpen(false)}>About</a>
          <Link href="/owner/login" className="nav-owner" onClick={() => setIsOpen(false)}>
            Owner sign in <ArrowUpRight size={15} />
          </Link>
        </div>

        <button className="nav-menu-button" type="button" aria-label="Toggle navigation" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </nav>
      <div className="nav-proof"><PackageCheck size={14} /> Software, thoughtfully made.</div>
    </header>
  );
}
