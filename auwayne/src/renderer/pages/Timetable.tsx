import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock3, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../store';

type EventForm = { title: string; description: string; category: string; priority: string; date: string; start_time: string; end_time: string; reminder_minutes: number };
function dateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
const emptyEvent = (date: string): EventForm => ({ title: '', description: '', category: 'Personal development', priority: 'medium', date, start_time: '09:00', end_time: '10:00', reminder_minutes: 10 });
const minute = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export default function Timetable() {
  const { timetable, addTimetableItem, updateTimetableItem, deleteTimetableItem } = useStore();
  const [date, setDate] = useState(dateString(new Date()));
  const [view, setView] = useState<'day' | 'week' | 'month'>('day');
  const [form, setForm] = useState<EventForm>(emptyEvent(dateString(new Date())));
  const [editing, setEditing] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const visibleEvents = useMemo(() => {
    if (view === 'day') return timetable.filter((event) => event.date === date);
    if (view === 'month') return timetable.filter((event) => event.date?.slice(0, 7) === date.slice(0, 7));
    const start = new Date(`${date}T00:00:00`);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const end = new Date(start);
    end.setDate(start.getDate() + 7);
    return timetable.filter((event) => event.date >= dateString(start) && event.date < dateString(end));
  }, [date, timetable, view]).sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time));

  const save = () => {
    if (!form.title.trim()) return;
    if (minute(form.end_time) <= minute(form.start_time)) {
      window.alert('The ending time must be later than the starting time.');
      return;
    }
    const conflict = timetable.find((event) => event.date === form.date && event.id !== editing && minute(form.start_time) < minute(event.end_time) && minute(form.end_time) > minute(event.start_time));
    if (conflict) {
      window.alert(`This overlaps with “${conflict.title}” (${conflict.start_time}–${conflict.end_time}). Choose another time.`);
      return;
    }
    if (editing) updateTimetableItem(editing, { ...form, completed: false, is_recurring: false });
    else addTimetableItem({ ...form, title: form.title.trim(), completed: false, is_recurring: false });
    setShowForm(false);
    setEditing(null);
    setForm(emptyEvent(date));
  };

  const edit = (event: any) => {
    setEditing(event.id);
    setForm({ title: event.title, description: event.description || '', category: event.category || 'Personal development', priority: event.priority || 'medium', date: event.date, start_time: event.start_time, end_time: event.end_time, reminder_minutes: Number(event.reminder_minutes || 0) });
    setShowForm(true);
  };

  const toggleComplete = (event: any) => updateTimetableItem(event.id, { ...event, completed: !event.completed });
  const grouped = visibleEvents.reduce<Record<string, any[]>>((groups, event) => {
    (groups[event.date] ||= []).push(event);
    return groups;
  }, {});

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">TIME · ATTENTION · BALANCE</p><h1 className="mt-2 text-3xl font-semibold text-white">My Timetable</h1><p className="mt-1 text-sm text-gray-400">Make a realistic plan with space for rest and personal responsibilities.</p></div><button onClick={() => { setEditing(null); setForm(emptyEvent(date)); setShowForm(true); }} className="btn-gold inline-flex items-center gap-2"><Plus size={17} />Add activity</button></header>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3"><span className="rounded-xl bg-gold/10 p-3 text-gold"><CalendarDays size={20} /></span><div><h2 className="font-semibold text-white">Calendar</h2><p className="text-xs text-gray-500">{view === 'month' ? new Date(`${date.slice(0, 7)}-01T00:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : date}</p></div></div>
        <div className="flex flex-wrap items-center gap-2"><input className="input-field w-auto" type="date" value={date} onChange={(event) => { setDate(event.target.value); setForm(emptyEvent(event.target.value)); }} /><div className="flex rounded-lg bg-black/25 p-1">{(['day', 'week', 'month'] as const).map((option) => <button key={option} onClick={() => setView(option)} className={`rounded-md px-3 py-1.5 text-xs capitalize ${view === option ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'}`}>{option}</button>)}</div></div>
      </section>

      {showForm && <section className="card space-y-4 p-5 sm:p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold text-white">{editing ? 'Edit activity' : 'Schedule an activity'}</h2><button onClick={() => setShowForm(false)} className="text-xs text-gray-500 hover:text-white">Close</button></div><div className="grid gap-3 md:grid-cols-2"><input className="input-field md:col-span-2" autoFocus placeholder="Activity name" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /><textarea className="input-field md:col-span-2" rows={2} placeholder="Description or notes" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /><input className="input-field" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /><select className="input-field" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{['Education', 'Programming', 'Engineering', 'Research', 'Reading', 'Business', 'Finance', 'Exercise', 'Family', 'Recreation', 'Rest', 'Personal development'].map((category) => <option key={category}>{category}</option>)}</select><label className="text-xs text-gray-400">Starts<input className="input-field mt-1" type="time" value={form.start_time} onChange={(event) => setForm({ ...form, start_time: event.target.value })} /></label><label className="text-xs text-gray-400">Ends<input className="input-field mt-1" type="time" value={form.end_time} onChange={(event) => setForm({ ...form, end_time: event.target.value })} /></label><select className="input-field" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select><select className="input-field" value={form.reminder_minutes} onChange={(event) => setForm({ ...form, reminder_minutes: Number(event.target.value) })}><option value={0}>No reminder</option><option value={5}>5 minutes before</option><option value={10}>10 minutes before</option><option value={30}>30 minutes before</option><option value={60}>1 hour before</option></select></div><button onClick={save} className="btn-gold">{editing ? 'Save activity' : 'Add to timetable'}</button></section>}

      {Object.keys(grouped).length ? <div className="space-y-5">{Object.entries(grouped).map(([groupDate, events]) => <section key={groupDate} className="space-y-3"><h2 className="text-sm font-semibold text-gray-300">{new Date(`${groupDate}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</h2>{events.map((event) => <article key={event.id} className={`card flex items-center gap-4 p-4 ${event.completed ? 'opacity-60' : ''}`}>
        <div className="min-w-[74px] text-center"><p className="text-sm font-semibold text-gold">{event.start_time}</p><p className="mt-1 text-[10px] text-gray-600">{event.end_time}</p></div><div className="h-10 w-px bg-gold/30" />
        <button onClick={() => toggleComplete(event)} className="text-gray-500 hover:text-gold" aria-label="Toggle completion">{event.completed ? <CheckCircle2 size={18} className="text-gold" /> : <Clock3 size={18} />}</button>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className={`text-sm font-medium ${event.completed ? 'text-gray-500 line-through' : 'text-white'}`}>{event.title}</h3><span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-gray-400">{event.category}</span></div>{event.description && <p className="mt-1 text-xs text-gray-500">{event.description}</p>}{event.reminder_minutes > 0 && <p className="mt-1 text-[10px] text-gray-600">Reminder {event.reminder_minutes} minutes before</p>}</div>
        <button onClick={() => edit(event)} className="text-xs text-gold hover:text-gold-light">Edit</button><button onClick={() => deleteTimetableItem(event.id)} className="p-2 text-gray-600 hover:text-red-400" aria-label="Delete activity"><Trash2 size={15} /></button>
      </article>)}</section>)}</div> : <div className="card py-14 text-center"><CalendarDays size={34} className="mx-auto text-gray-600" /><p className="mt-3 text-sm text-gray-400">Nothing is scheduled for this view yet.</p><p className="mt-1 text-xs text-gray-600">Add commitments that matter, and protect time for rest.</p></div>}
    </div>
  );
}