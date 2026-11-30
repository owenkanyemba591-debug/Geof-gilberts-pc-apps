import React, { useMemo } from 'react';
import { ArrowDownRight, ArrowRight, BookOpen, CalendarDays, CheckCircle2, Circle, Clock3, Lightbulb, Wallet } from 'lucide-react';
import defaultBackground from '../../../background.jpg';
import { useNavigate } from '../navigation';
import { useStore } from '../store';

const reflections = [
  { text: 'Progress begins when intention becomes a small, repeatable action.', category: 'Discipline', explanation: 'A clear intention matters, but it gains power through consistent practice.', action: 'Choose one important task and give it an uninterrupted 25 minutes.', question: 'What small action would make today meaningful?' },
  { text: 'Understanding grows when curiosity is paired with patience.', category: 'Knowledge', explanation: 'Careful learning is more durable than rushing toward an answer.', action: 'Write down one question and seek two reliable sources before deciding.', question: 'Where could you replace assumption with evidence?' },
  { text: 'A good plan protects room for both responsibility and rest.', category: 'Balance', explanation: 'Sustainable progress includes recovery and the people who depend on us.', action: 'Leave a realistic buffer between today’s commitments.', question: 'What deserves your attention, and what can wait?' },
  { text: 'Integrity is the quiet agreement between values and everyday choices.', category: 'Integrity', explanation: 'Character is built in ordinary decisions, especially when no one is watching.', action: 'Review one decision today against a principle you respect.', question: 'Which value should guide your next decision?' },
  { text: 'Useful ideas become brighter when tested against real needs.', category: 'Innovation', explanation: 'Innovation is not novelty alone; it is a thoughtful response to a meaningful problem.', action: 'Ask someone affected by a problem what would genuinely help.', question: 'Who benefits if this idea succeeds?' },
  { text: 'Long horizons are built from honest steps taken today.', category: 'Long-term thinking', explanation: 'A distant goal becomes achievable when progress is made visible and reviewed.', action: 'Record one milestone for a goal you care about.', question: 'What would your future self thank you for doing now?' },
  { text: 'Wisdom listens carefully before it speaks with confidence.', category: 'Humility', explanation: 'Listening makes room for evidence and experiences beyond our own.', action: 'Ask one thoughtful follow-up before offering advice.', question: 'What perspective have you not yet considered?' },
];

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export default function Home() {
  const navigate = useNavigate();
  const { settings, tasks, goals, timetable, projects, finances, knowledge, principles } = useStore();
  const today = localDate();
  const quote = reflections[new Date().getDay()];
  const todayTasks = useMemo(() => tasks.filter((task) => task.date === today), [tasks, today]);
  const priorities = todayTasks.filter((task) => task.is_top_priority).slice(0, 3);
  const todaySchedule = timetable.filter((item) => item.date === today).sort((a, b) => a.start_time.localeCompare(b.start_time));
  const dailyPrinciple = principles.length ? principles[new Date().getDate() % principles.length] : null;
  const income = finances.filter((item) => item.type === 'income').reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const expenses = finances.filter((item) => item.type === 'expense').reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const image = settings.backgroundImage && settings.backgroundImage !== 'default' ? settings.backgroundImage : defaultBackground;
  const name = settings.name?.trim() || 'Welcome back';
  const completed = todayTasks.filter((task) => task.completed).length;
  const completion = todayTasks.length ? Math.round((completed / todayTasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="relative isolate flex min-h-[390px] items-end overflow-hidden rounded-2xl border border-white/10 bg-charcoal sm:min-h-[450px]">
        <div className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url("${image}")` }} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#08090c]/95 via-[#08090c]/65 to-[#08090c]/20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#08090c]/80 via-transparent to-[#08090c]/15" />
        <div className="max-w-3xl p-6 sm:p-10 lg:p-12">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">THE GOLDEN WAY TO GIVE LIGHT</p>
          <p className="text-sm text-gray-300">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-white sm:text-5xl">{name}{settings.name ? ',' : '.'}</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-gray-300 sm:text-base">Illuminate your mind. Direct your life. Focus on meaningful progress, thoughtful decisions, and the good you can contribute.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <button className="btn-gold inline-flex items-center gap-2" onClick={() => navigate('missions')}>Set today’s direction <ArrowRight size={16} /></button>
            <button className="rounded-lg border border-white/25 px-4 py-2 text-sm font-medium text-white hover:bg-white/10" onClick={() => navigate('lifeplan')}>Review life plan</button>
          </div>
        </div>
        <div className="absolute right-6 top-6 hidden rounded-xl border border-white/15 bg-black/25 px-4 py-3 text-right backdrop-blur-md sm:block">
          <p className="text-2xl font-light text-white">{new Date().toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</p>
          <p className="text-[10px] uppercase tracking-[0.16em] text-gray-400">Local time</p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.35fr_0.85fr]">
        <div className="card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">TODAY’S DIRECTION</p><h2 className="mt-2 text-xl font-semibold text-white">Three meaningful priorities</h2><p className="mt-1 text-sm text-gray-400">Choose progress that matters, not a longer list.</p></div>
            <button onClick={() => navigate('missions')} className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-gold" aria-label="Edit priorities"><ArrowRight size={18} /></button>
          </div>
          {priorities.length ? <div className="mt-5 space-y-3">
            {priorities.map((task, index) => <div key={task.id} className="flex items-center gap-3 rounded-xl bg-black/20 px-3 py-3">
              {task.completed ? <CheckCircle2 size={18} className="shrink-0 text-gold" /> : <Circle size={18} className="shrink-0 text-gray-500" />}
              <span className={`min-w-0 flex-1 text-sm ${task.completed ? 'text-gray-500 line-through' : 'text-gray-200'}`}><span className="mr-2 text-xs text-gold/80">0{index + 1}</span>{task.title}</span>
              {task.deadline && <span className="text-xs text-gray-500">{task.deadline}</span>}
            </div>)}
          </div> : <div className="mt-5 rounded-xl border border-dashed border-white/15 p-5 text-sm text-gray-400">No top priorities selected. Add a mission and mark up to three tasks as priorities.</div>}
          <div className="mt-5 flex items-center gap-3"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/30"><div className="h-full rounded-full bg-gold transition-all" style={{ width: `${completion}%` }} /></div><span className="text-xs text-gray-400">{completion}% complete</span></div>
        </div>

        <div className="card p-5 sm:p-6">
          <div className="flex items-center gap-2 text-gold"><Lightbulb size={17} /><p className="text-[10px] font-semibold uppercase tracking-[0.18em]">TODAY’S PHILOSOPHY</p></div>
          <blockquote className="mt-4 text-lg font-medium leading-7 text-white">“{dailyPrinciple?.title || 'Knowledge before assumptions.'}”</blockquote>
          <p className="mt-3 text-sm leading-6 text-gray-400">{dailyPrinciple?.description || 'Seek facts and evidence before forming conclusions.'}</p>
          <button onClick={() => navigate('principles')} className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-gold hover:text-gold-light">Reflect on your principles <ArrowRight size={14} /></button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="card overflow-hidden">
          <div className="flex items-start justify-between gap-3 border-b border-white/5 p-5 sm:px-6">
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">A THOUGHT FOR TODAY</p><h2 className="mt-2 text-xl font-medium leading-7 text-white">“{quote.text}”</h2></div>
            <QuoteMark />
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-3 sm:px-6">
            <div><p className="text-[10px] uppercase tracking-wider text-gray-500">Reflection</p><p className="mt-1 text-sm leading-5 text-gray-300">{quote.explanation}</p></div>
            <div><p className="text-[10px] uppercase tracking-wider text-gray-500">A practical action</p><p className="mt-1 text-sm leading-5 text-gray-300">{quote.action}</p></div>
            <div><p className="text-[10px] uppercase tracking-wider text-gray-500">Consider</p><p className="mt-1 text-sm leading-5 text-gray-300">{quote.question}</p></div>
          </div>
          <div className="flex items-center justify-between border-t border-white/5 px-5 py-3 sm:px-6"><span className="text-xs text-gray-500">{quote.category} · Original reflection</span><button onClick={() => navigate('wisdom')} className="inline-flex items-center gap-1 text-xs text-gold hover:text-gold-light">Wisdom library <ArrowRight size={13} /></button></div>
        </div>

        <div className="card p-5 sm:p-6">
          <div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">TODAY’S TIMETABLE</p><h2 className="mt-2 text-xl font-semibold text-white">Upcoming commitments</h2></div><button onClick={() => navigate('timetable')} className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-gold" aria-label="Open timetable"><CalendarDays size={18} /></button></div>
          {todaySchedule.length ? <div className="mt-5 space-y-3">{todaySchedule.slice(0, 4).map((event) => <div key={event.id} className="flex gap-3 border-l border-gold/50 pl-3"><div className="min-w-[82px]"><p className="text-xs font-medium text-gold">{event.start_time}</p><p className="mt-1 text-[10px] text-gray-600">to {event.end_time}</p></div><div className="min-w-0"><p className="truncate text-sm text-gray-200">{event.title}</p><p className="mt-1 text-xs text-gray-500">{event.category}</p></div></div>)}</div> : <div className="mt-5 rounded-xl border border-dashed border-white/15 p-5 text-sm text-gray-400">Your calendar is open. Add a realistic activity and remember to leave room for rest.</div>}
          <button onClick={() => navigate('timetable')} className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-gray-400 hover:text-gold">Open calendar <ArrowRight size={14} /></button>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard icon={<CalendarDays size={17} />} label="Goals in motion" value={goals.length.toString()} onClick={() => navigate('lifeplan')} />
        <SummaryCard icon={<Lightbulb size={17} />} label="Active projects" value={projects.filter((project) => project.status !== 'completed').length.toString()} onClick={() => navigate('projects')} />
        <SummaryCard icon={<BookOpen size={17} />} label="Learning entries" value={knowledge.length.toString()} onClick={() => navigate('knowledge')} />
        <SummaryCard icon={<Wallet size={17} />} label="Recorded balance" value={`${settings.currency || 'MWK'} ${(income - expenses).toLocaleString()}`} onClick={() => navigate('finance')} />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card flex items-center justify-between gap-4 p-5"><div className="flex items-center gap-3"><span className="rounded-lg bg-gold/10 p-2.5 text-gold"><Clock3 size={18} /></span><div><p className="text-sm font-medium text-gray-200">A balanced day is a productive day</p><p className="mt-1 text-xs text-gray-500">Make time for deep work, recovery and people.</p></div></div><ArrowDownRight className="shrink-0 text-gray-600" size={17} /></div>
        <div className="card flex items-center justify-between gap-4 p-5"><div className="flex items-center gap-3"><span className="rounded-lg bg-gold/10 p-2.5 text-gold"><CheckCircle2 size={18} /></span><div><p className="text-sm font-medium text-gray-200">Your work is a contribution</p><p className="mt-1 text-xs text-gray-500">Let integrity and service shape what you build.</p></div></div><button onClick={() => navigate('decisions')} className="shrink-0 text-xs text-gold hover:text-gold-light">Reflect <ArrowRight className="ml-1 inline" size={13} /></button></div>
      </section>
    </div>
  );
}

function QuoteMark() {
  return <span aria-hidden className="text-4xl leading-none text-gold/50">“</span>;
}

function SummaryCard({ icon, label, value, onClick }: { icon: React.ReactNode; label: string; value: string; onClick: () => void }) {
  return <button onClick={onClick} className="card flex min-w-0 items-center gap-3 p-4 text-left transition-colors hover:border-gold/30"><span className="shrink-0 text-gold">{icon}</span><span className="min-w-0"><span className="block truncate text-[10px] uppercase tracking-wider text-gray-500">{label}</span><span className="mt-1 block truncate text-sm font-semibold text-white">{value}</span></span></button>;
}