import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, Flag, Plus, Target, Trash2 } from 'lucide-react';
import { useStore } from '../store';

const periods = ['daily', 'weekly', 'monthly', 'annual', '1 year', '3 years', '5 years', '10 years'];

type GoalForm = { title: string; description: string; period: string; deadline: string; progress: number; milestones: string };
const blankGoal = (): GoalForm => ({ title: '', description: '', period: 'annual', deadline: '', progress: 0, milestones: '' });

export default function LifePlan() {
  const { goals, addGoal, updateGoal, deleteGoal } = useStore();
  const [period, setPeriod] = useState('all');
  const [form, setForm] = useState<GoalForm>(blankGoal());
  const [editing, setEditing] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const filtered = period === 'all' ? goals : goals.filter((goal) => goal.period === period);

  const openEdit = (goal: any) => {
    setEditing(goal.id);
    setForm({ title: goal.title, description: goal.description || '', period: goal.period || 'annual', deadline: goal.deadline || '', progress: Number(goal.progress || 0), milestones: Array.isArray(goal.milestones) ? goal.milestones.join('\n') : '' });
    setShowForm(true);
  };

  const save = () => {
    if (!form.title.trim()) return;
    const goal = { ...form, title: form.title.trim(), milestones: form.milestones.split('\n').map((item) => item.trim()).filter(Boolean) };
    if (editing) updateGoal(editing, goal);
    else addGoal(goal);
    setEditing(null);
    setForm(blankGoal());
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">VISION · GOALS · MILESTONES</p><h1 className="mt-2 text-3xl font-semibold text-white">My Life Plan</h1><p className="mt-1 text-sm text-gray-400">Connect today’s responsibilities to the person you hope to become.</p></div><button onClick={() => { setEditing(null); setForm(blankGoal()); setShowForm(true); }} className="btn-gold inline-flex items-center gap-2"><Plus size={17} />Create a goal</button></header>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {periods.slice(4).map((range) => <div key={range} className="card p-4"><p className="text-xs uppercase tracking-wider text-gray-500">Roadmap</p><p className="mt-2 text-xl font-semibold text-white">{range}</p><p className="mt-1 text-xs text-gray-500">{goals.filter((goal) => goal.period === range).length} goals</p></div>)}
      </section>

      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-2"><Target size={18} className="text-gold" /><h2 className="text-lg font-semibold text-white">Life roadmap</h2></div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-400">Describe what you want to learn, build, and contribute. Keep goals specific and revisable; your plan is a guide, not a measure of your worth.</p>
        <div className="mt-5 grid gap-3 md:grid-cols-4">{periods.slice(4).map((range, index) => <div key={range} className="relative rounded-xl border border-white/10 bg-black/20 p-4"><span className="absolute -left-1.5 top-5 h-2.5 w-2.5 rounded-full bg-gold" /><p className="text-xs font-medium uppercase tracking-[0.14em] text-gold">{range}</p><p className="mt-2 text-xs leading-5 text-gray-500">{goals.filter((goal) => goal.period === range).length ? `${goals.filter((goal) => goal.period === range).length} milestones set` : 'Add a meaningful milestone for this horizon.'}</p>{index < 3 && <span className="absolute -right-3 top-5 hidden h-px w-3 bg-gold/40 md:block" />}</div>)}</div>
      </section>

      {showForm && <section className="card space-y-4 p-5 sm:p-6">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold text-white">{editing ? 'Edit goal' : 'Add a goal'}</h2><button onClick={() => { setEditing(null); setForm(blankGoal()); setShowForm(false); }} className="text-xs text-gray-500 hover:text-white">Close</button></div>
        <div className="grid gap-3 md:grid-cols-2">
          <input className="input-field md:col-span-2" placeholder="What do you want to achieve?" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          <textarea className="input-field md:col-span-2" rows={3} placeholder="Why does this matter? What does success look like?" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          <select className="input-field" value={form.period} onChange={(event) => setForm({ ...form, period: event.target.value })}>{periods.map((item) => <option key={item} value={item}>{item}</option>)}</select>
          <input className="input-field" type="date" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} />
          <input className="input-field" type="number" min="0" max="100" placeholder="Progress %" value={form.progress} onChange={(event) => setForm({ ...form, progress: Math.max(0, Math.min(100, Number(event.target.value))) })} />
          <textarea className="input-field" rows={2} placeholder="Milestones, one per line" value={form.milestones} onChange={(event) => setForm({ ...form, milestones: event.target.value })} />
        </div>
        <button onClick={save} className="btn-gold">{editing ? 'Save changes' : 'Add goal'}</button>
      </section>}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] uppercase tracking-[0.16em] text-gray-500">YOUR OBJECTIVES</p><h2 className="mt-1 text-xl font-semibold text-white">Goals and progress</h2></div><select className="input-field w-auto min-w-36" value={period} onChange={(event) => setPeriod(event.target.value)}><option value="all">All horizons</option>{periods.map((item) => <option key={item} value={item}>{item}</option>)}</select></div>
        {filtered.length ? <div className="grid gap-4 md:grid-cols-2">{filtered.map((goal) => <article key={goal.id} className="card p-5">
          <div className="flex items-start gap-3"><span className="rounded-lg bg-gold/10 p-2 text-gold"><Flag size={17} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-white">{goal.title}</h3><span className="rounded-full bg-gold/10 px-2 py-1 text-[10px] capitalize text-gold">{goal.period}</span></div><p className="mt-2 text-sm leading-5 text-gray-400">{goal.description || 'Add a short reason or description for this goal.'}</p></div><button onClick={() => deleteGoal(goal.id)} className="text-gray-600 hover:text-red-400" aria-label="Delete goal"><Trash2 size={15} /></button></div>
          <div className="mt-4 flex items-center justify-between text-xs text-gray-500"><span className="inline-flex items-center gap-1"><CalendarDays size={13} />{goal.deadline || 'No deadline set'}</span><button onClick={() => openEdit(goal)} className="text-gold hover:text-gold-light">Edit goal</button></div>
          <div className="mt-3 flex items-center gap-3"><div className="h-1.5 flex-1 rounded-full bg-black/30"><div className="h-1.5 rounded-full bg-gold" style={{ width: `${Math.min(100, Number(goal.progress || 0))}%` }} /></div><span className="text-xs text-gray-400">{Math.min(100, Number(goal.progress || 0))}%</span></div>
          {Array.isArray(goal.milestones) && goal.milestones.length > 0 && <div className="mt-4 space-y-2 border-t border-white/5 pt-3">{goal.milestones.map((milestone: string, index: number) => <p key={`${milestone}-${index}`} className="flex items-center gap-2 text-xs text-gray-400"><CheckCircle2 size={13} className="text-gold/70" />{milestone}</p>)}</div>}
        </article>)}</div> : <div className="card py-12 text-center"><Target size={34} className="mx-auto text-gray-600" /><p className="mt-3 text-sm text-gray-400">No goals in this horizon yet.</p></div>}
      </section>
    </div>
  );
}