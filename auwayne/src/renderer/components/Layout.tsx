import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3, BookOpen, CalendarDays, CheckSquare, ChevronLeft, ChevronRight,
  Compass, FolderKanban, Lightbulb, Menu, NotebookPen, Quote, Settings, Shield,
  Sparkles, Wallet, X,
} from 'lucide-react';

type LayoutProps = {
  activePage: string;
  onNavigate: (page: string) => void;
  children: React.ReactNode;
};

const navigation = [
  { id: 'home', label: 'Home', icon: Compass },
  { id: 'lifeplan', label: 'My Life Plan', icon: Compass },
  { id: 'timetable', label: 'My Timetable', icon: CalendarDays },
  { id: 'missions', label: 'Daily Missions', icon: CheckSquare },
  { id: 'principles', label: 'My Principles', icon: Shield },
  { id: 'knowledge', label: 'Knowledge Lab', icon: BookOpen },
  { id: 'innovation', label: 'Innovation Lab', icon: Lightbulb },
  { id: 'finance', label: 'Finance', icon: Wallet },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'journal', label: 'Personal Journal', icon: NotebookPen },
  { id: 'ai', label: 'AI Adviser', icon: Sparkles },
  { id: 'wisdom', label: 'Daily Wisdom', icon: Quote },
  { id: 'decisions', label: 'Decision Intelligence', icon: Shield },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Layout({ activePage, onNavigate, children }: LayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [showReminders, setShowReminders] = useState(false);
  const activeLabel = useMemo(() => navigation.find((item) => item.id === activePage)?.label || 'Home', [activePage]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const choosePage = (page: string) => {
    onNavigate(page);
    setMobileOpen(false);
    setShowReminders(false);
  };

  const sidebar = (
    <aside className={`flex h-full flex-col border-r border-white/10 bg-[#0b0c0f] transition-[width] duration-200 ${collapsed ? 'w-[76px]' : 'w-[252px]'}`}>
      <div className={`flex h-[76px] items-center border-b border-white/10 ${collapsed ? 'justify-center px-2' : 'justify-between px-5'}`}>
        <button className="flex min-w-0 items-center gap-3 text-left" onClick={() => choosePage('home')} aria-label="Go to home">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-gold/10 text-lg font-bold text-gold">A</span>
          {!collapsed && <span className="min-w-0"><span className="block whitespace-nowrap text-[15px] font-semibold tracking-wide text-white">AU-WAY-Ne</span><span className="block text-[9px] uppercase tracking-[0.18em] text-gray-500">Give light</span></span>}
        </button>
        {!collapsed && <button className="hidden rounded-md p-1.5 text-gray-500 hover:bg-white/5 hover:text-white lg:block" onClick={() => setCollapsed(true)} aria-label="Collapse sidebar"><ChevronLeft size={17} /></button>}
      </div>

      {collapsed && <button className="mx-auto mt-3 hidden rounded-md p-2 text-gray-500 hover:bg-white/5 hover:text-white lg:block" onClick={() => setCollapsed(false)} aria-label="Expand sidebar"><ChevronRight size={17} /></button>}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => choosePage(id)} title={collapsed ? label : undefined}
            className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] transition-colors ${
              activePage === id ? 'bg-gold/15 font-medium text-gold' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            } ${collapsed ? 'justify-center' : ''}`}>
            <Icon size={17} className="shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
            {activePage === id && !collapsed && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-gold" />}
          </button>
        ))}
      </nav>

      {!collapsed && <div className="border-t border-white/10 px-5 py-4"><p className="text-[10px] uppercase tracking-[0.16em] text-gray-600">The Golden Way to Give Light</p><p className="mt-1 text-[10px] text-gray-500">Illuminate your mind. Direct your life.</p></div>}
    </aside>
  );

  return (
    <div className="flex h-screen min-h-[600px] overflow-hidden bg-[#090a0d] text-white">
      <div className="hidden lg:block">{sidebar}</div>
      {mobileOpen && <div className="fixed inset-0 z-50 flex lg:hidden"><button className="absolute inset-0 bg-black/70" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />{sidebar}<button className="absolute left-[260px] top-4 rounded-lg bg-charcoal p-2" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button></div>}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative z-20 flex h-[76px] shrink-0 items-center justify-between border-b border-white/10 bg-[#0b0c0f]/95 px-4 sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
            {!collapsed && <span className="hidden text-sm font-medium text-gray-300 lg:block">{activeLabel}</span>}
            <span className="hidden text-sm font-medium text-gray-300 lg:block">{collapsed ? activeLabel : ''}</span>
            <div className="sm:hidden"><p className="text-[10px] uppercase tracking-[0.16em] text-gold">AU-WAY-Ne</p><p className="text-xs text-gray-400">{activeLabel}</p></div>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden text-right sm:block"><p className="text-xs font-medium text-gray-200">{clock.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p><p className="text-[11px] text-gray-500">{clock.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</p></div>
            <div className="relative">
              <button onClick={() => setShowReminders((visible) => !visible)} className="relative rounded-lg border border-white/10 p-2.5 text-gray-400 hover:border-gold/40 hover:text-gold" aria-label="Show reminders">
                <CalendarDays size={17} />
                <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-gold" />
              </button>
              {showReminders && <div className="absolute right-0 top-12 z-30 w-64 rounded-xl border border-white/10 bg-[#15171c] p-4 shadow-2xl"><p className="text-sm font-semibold text-white">Your day</p><p className="mt-2 text-xs leading-5 text-gray-400">Open My Timetable or Daily Missions to review upcoming commitments and deadlines.</p><button className="mt-3 text-xs font-medium text-gold hover:text-gold-light" onClick={() => choosePage('timetable')}>View timetable →</button></div>}
            </div>
            <button onClick={() => choosePage('settings')} className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-xs font-semibold text-gold" aria-label="Open settings">A</button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7">
          <div className="mx-auto w-full max-w-[1500px]">{children}</div>
        </main>
      </div>
    </div>
  );
}