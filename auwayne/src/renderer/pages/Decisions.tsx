import React, { useState } from 'react';
import { Brain, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../store';

type DecisionForm = { description: string; options: string; advantages: string; disadvantages: string; risks: string; financial_implications: string; long_term_consequences: string; principles: string; final_decision: string; lessons_learned: string; date: string };
const today = () => new Date().toISOString().slice(0, 10);
const blankDecision = (): DecisionForm => ({ description: '', options: '', advantages: '', disadvantages: '', risks: '', financial_implications: '', long_term_consequences: '', principles: '', final_decision: '', lessons_learned: '', date: today() });

export default function Decisions() {
  const { decisions, addDecision, updateDecision, deleteDecision } = useStore();
  const [form, setForm] = useState<DecisionForm>(blankDecision());
  const [editing, setEditing] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const save = () => {
    if (!form.description.trim()) return;
    const record = { ...form, options: form.options.split('\n').map((option) => option.trim()).filter(Boolean) };
    if (editing) updateDecision(editing, record);
    else addDecision(record);
    setForm(blankDecision());
    setEditing(null);
    setShowForm(false);
  };
  const edit = (decision: any) => {
    setEditing(decision.id);
    setForm({ ...decision, options: Array.isArray(decision.options) ? decision.options.join('\n') : '', date: decision.date || today() });
    setShowForm(true);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">EVIDENCE · OPTIONS · CONSEQUENCES</p><h1 className="mt-2 text-3xl font-semibold text-white">Decision Intelligence</h1><p className="mt-1 text-sm text-gray-400">Record important choices and examine them with humility, not certainty.</p></div><button onClick={() => { setEditing(null); setForm(blankDecision()); setShowForm(true); }} className="btn-gold inline-flex items-center gap-2"><Plus size={17} />Analyse a decision</button></header>
      <div className="card flex gap-3 p-4"><Brain className="mt-0.5 shrink-0 text-gold" size={18} /><p className="text-sm leading-6 text-gray-400">Use this space to clarify what you know, what you are assuming, the risks involved, and which principles matter. A written analysis supports your judgement; it does not make the decision for you.</p></div>
      {showForm && <section className="card space-y-3 p-5"><h2 className="font-semibold text-white">{editing ? 'Update analysis' : 'New decision analysis'}</h2><textarea className="input-field" rows={2} placeholder="What decision are you considering?" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /><textarea className="input-field" rows={2} placeholder="Available options, one per line" value={form.options} onChange={(event) => setForm({ ...form, options: event.target.value })} /><div className="grid gap-3 md:grid-cols-2">{([['advantages', 'Advantages'], ['disadvantages', 'Disadvantages'], ['risks', 'Risks and uncertainty'], ['financial_implications', 'Financial implications'], ['long_term_consequences', 'Long-term consequences'], ['principles', 'Relevant principles'], ['final_decision', 'Decision (optional)'], ['lessons_learned', 'Lessons learned']] as const).map(([key, label]) => <textarea key={key} className="input-field" rows={2} placeholder={label} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />)}</div><input className="input-field max-w-xs" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /><div className="flex gap-2"><button className="btn-gold" onClick={save}>{editing ? 'Save analysis' : 'Save decision'}</button><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button></div></section>}
      {decisions.length ? <div className="space-y-3">{decisions.map((decision) => <article key={decision.id} className="card p-5"><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-white">{decision.description}</h2><span className="text-xs text-gray-600">{decision.date}</span></div>{Array.isArray(decision.options) && <div className="mt-3 flex flex-wrap gap-2">{decision.options.map((option: string) => <span key={option} className="rounded-full bg-gold/10 px-3 py-1 text-xs text-gold">{option}</span>)}</div>}<div className="mt-4 grid gap-3 sm:grid-cols-2">{[['Advantages', decision.advantages], ['Trade-offs', decision.disadvantages], ['Risks', decision.risks], ['Long-term', decision.long_term_consequences], ['Principles', decision.principles], ['Decision', decision.final_decision]].filter(([, value]) => value).map(([label, value]) => <div key={label as string} className="rounded-lg bg-black/20 p-3"><p className="text-[10px] uppercase tracking-wider text-gray-600">{label}</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-gray-300">{value as string}</p></div>)}</div>{decision.lessons_learned && <p className="mt-3 text-xs text-gray-500">Lesson: {decision.lessons_learned}</p>}</div><div className="flex items-center gap-2"><button onClick={() => edit(decision)} className="text-xs text-gold hover:text-gold-light">Edit</button><button onClick={() => deleteDecision(decision.id)} className="text-gray-600 hover:text-red-400" aria-label="Delete decision"><Trash2 size={15} /></button></div></div></article>)}</div> : <div className="card py-12 text-center"><Brain size={34} className="mx-auto text-gray-600" /><p className="mt-3 text-sm text-gray-400">No decision analyses yet. Start with a significant choice.</p></div>}
    </div>
  );
}