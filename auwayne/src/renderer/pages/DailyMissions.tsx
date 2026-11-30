import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, Circle, Clock3, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../store';

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

const emptyTask = () => ({ title: '', description: '', category: 'Personal development', priority: 'medium', status: 'todo', date: localDate(), deadline: '', is_top_priority: false });

export default function DailyMissions() {
  const { tasks, addTask, updateTask, deleteTask } = useStore();
  const [date, setDate] = useState(localDate());
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyTask());
  const todayTasks = useMemo(() => tasks.filter((task) => task.date === date), [tasks, date]);
  const topCount = todayTasks.filter((task) => task.is_top_priority).length;
  const completed = todayTasks.filter((task) => task.completed || task.status === 'completed').length;
  const progress = todayTasks.length ? Math.round((completed / todayTasks.length) * 100) : 0;

  const save = () => {
    if (!form.title.trim()) return;
    if (form.is_top_priority && topCount >= 3) {
      window.alert('Keep your focus meaningful: choose no more than three top priorities for a day.');
      return;
    }
    addTask({ ...form, title: form.title.trim(), deadline: form.deadline || null, is_top_priority: form.is_top_priority ? 1 : 0 });
    setForm(emptyTask());
    setShowForm(false);
  };

  const toggleCompleted = (task: any) => {
    const completedNow = task.status !== 'completed' && !task.completed;
    updateTask(task.id, { ...task, status: completedNow ? 'completed' : 'todo', completed: completedNow });
  };

  const setTopPriority = (task: any) => {
    if (!task.is_top_priority && topCount >= 3) {
      window.alert('You already have three top priorities for this day.');
      return;
    }
    updateTask(task.id, { ...task, is_top_priority: task.is_top_priority ? 0 : 1 });
  };

  const ordered = [...todayTasks].sort((a, b) => Number(Boolean(b.is_top_priority)) - Number(Boolean(a.is_top_priority)) || Number(Boolean(a.completed)) - Number(Boolean(b.completed)));

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">FOCUS ON MEANINGFUL PROGRESS</p><h1 className="mt-2 text-3xl font-semibold text-white">Daily Missions</h1><p className="mt-1 text-sm text-gray-400">Set a clear direction, then make room for what matters.</p></div><button onClick={() => { if (!showForm) setForm({ ...emptyTask(), date }); setShowForm((open) => !open); }} className="btn-gold inline-flex items-center gap-2"><Plus size={17} />Add a mission</button></header>

      <section className="grid gap-4 md:grid-cols-[1.4fr_0.8fr]">
        <div className="card p-5 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-[10px] uppercase tracking-[0.16em] text-gray-500">TOP THREE</p><h2 className="mt-2 text-xl font-semibold text-white">Today’s direction</h2></div><span className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1 text-xs text-gold">{topCount} / 3</span></div>
          <div className="mt-4 space-y-2">{ordered.filter((task) => task.is_top_priority).slice(0, 3).map((task, index) => <div key={task.id} className="flex items-center gap-3 rounded-lg bg-black/20 px-3 py-3"><span className="text-xs font-semibold text-gold">0{index + 1}</span><span className={`flex-1 text-sm ${task.completed ? 'text-gray-500 line-through' : 'text-gray-200'}`}>{task.title}</span><button onClick={() => toggleCompleted(task)} className="text-gray-500 hover:text-gold" aria-label={task.completed ? 'Mark incomplete' : 'Mark completed'}>{task.completed ? <CheckCircle2 size={17} /> : <Circle size={17} />}</button></div>)}
          {!topCount && <p className="rounded-lg border border-dashed border-white/10 p-4 text-sm text-gray-500">Select up to three tasks below as today’s key priorities.</p>}</div>
        </div>
        <div className="card flex flex-col justify-center p-5 sm:p-6"><div className="flex items-center justify-between"><div><p className="text-[10px] uppercase tracking-[0.16em] text-gray-500">DAILY COMPLETION</p><p className="mt-2 text-3xl font-semibold text-white">{progress}<span className="text-lg text-gray-500">%</span></p></div><span className="rounded-xl bg-gold/10 p-3 text-gold"><Check size={20} /></span></div><div className="mt-4 h-2 rounded-full bg-black/30"><div className="h-2 rounded-full bg-gold transition-all" style={{ width: `${progress}%` }} /></div><p className="mt-2 text-xs text-gray-500">{completed} of {todayTasks.length} missions complete</p></div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[0.16em] text-gray-500">YOUR TASKS</p><h2 className="mt-1 text-xl font-semibold text-white">Mission list</h2></div><label className="flex items-center gap-2 text-xs text-gray-400">Plan for <input className="input-field w-auto" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label></section>

      {showForm && <section className="card space-y-4 p-5"><h3 className="font-semibold text-white">New mission</h3><div className="grid gap-3 md:grid-cols-2"><input className="input-field md:col-span-2" autoFocus placeholder="Mission title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /><textarea className="input-field md:col-span-2" rows={2} placeholder="Notes or next steps" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /><select className="input-field" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{['Education', 'Programming', 'Engineering', 'Research', 'Reading', 'Business', 'Finance', 'Exercise', 'Family', 'Personal development', 'Rest', 'Other'].map((category) => <option key={category}>{category}</option>)}</select><select className="input-field" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}><option value="high">High priority</option><option value="medium">Medium priority</option><option value="low">Low priority</option></select><label className="flex items-center gap-2 text-sm text-gray-300"><input type="checkbox" checked={form.is_top_priority} onChange={(event) => setForm({ ...form, is_top_priority: event.target.checked })} className="accent-[#C6A15B]" />Mark as a top-three priority</label><input className="input-field" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /><label className="text-xs text-gray-400">Deadline reminder<input className="input-field mt-1" type="datetime-local" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} /></label><div className="flex gap-2 md:col-span-2"><button className="btn-gold" onClick={save}>Save mission</button><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button></div></div></section>}

      {ordered.length ? <div className="space-y-3">{ordered.map((task) => <article key={task.id} className={`card flex items-start gap-3 p-4 ${task.completed ? 'opacity-65' : ''}`}>
        <button className="mt-0.5 text-gray-500 hover:text-gold" onClick={() => toggleCompleted(task)} aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}>{task.completed ? <CheckCircle2 size={19} className="text-gold" /> : <Circle size={19} />}</button>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className={`text-sm font-medium ${task.completed ? 'text-gray-500 line-through' : 'text-white'}`}>{task.title}</h3>{task.is_top_priority && <span className="rounded-full bg-gold/10 px-2 py-0.5 text-[10px] text-gold">Top priority</span>}<span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] capitalize text-gray-400">{task.status || 'todo'}</span></div>{task.description && <p className="mt-1 text-xs text-gray-500">{task.description}</p>}<div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-gray-500"><span>{task.category || 'General'}</span><span className="capitalize">{task.priority || 'medium'} priority</span>{task.deadline && <span className="inline-flex items-center gap-1"><Clock3 size={12} />{task.deadline}</span>}</div></div>
        <div className="flex items-center gap-1"><button onClick={() => setTopPriority(task)} className={`rounded-md px-2 py-1 text-[11px] ${task.is_top_priority ? 'text-gold' : 'text-gray-600 hover:text-gold'}`} aria-label="Toggle top priority">Top 3</button><button onClick={() => deleteTask(task.id)} className="p-2 text-gray-600 hover:text-red-400" aria-label="Delete mission"><Trash2 size={15} /></button></div>
      </article>)}</div> : <div className="card py-12 text-center"><Circle size={34} className="mx-auto text-gray-600" /><p className="mt-3 text-sm text-gray-400">No missions planned for this date.</p><button className="mt-3 text-xs text-gold" onClick={() => setShowForm(true)}>Add your first mission</button></div>}
    </div>
  );
}