import React, { useMemo, useState } from 'react';
import { Heart, Plus, Quote, Search, Trash2 } from 'lucide-react';
import { useStore } from '../store';

type QuoteForm = { text: string; author: string; category: string; explanation: string; action: string; reflection: string };
const emptyQuote = (): QuoteForm => ({ text: '', author: '', category: 'Personal growth', explanation: '', action: '', reflection: '' });

export default function Wisdom() {
  const { quotes, addQuote, deleteQuote, toggleQuoteFavorite } = useStore();
  const [form, setForm] = useState<QuoteForm>(emptyQuote());
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const categories = [...new Set(quotes.map((quote) => quote.category).filter(Boolean))];
  const filtered = useMemo(() => quotes.filter((quote) => (category === 'all' || (category === 'favourites' ? quote.is_favorite : quote.category === category)) && `${quote.text} ${quote.author || ''} ${quote.explanation || ''}`.toLowerCase().includes(search.toLowerCase())), [category, quotes, search]);

  const save = () => {
    if (!form.text.trim()) return;
    addQuote({ ...form, is_favorite: 0 });
    setForm(emptyQuote());
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">WISDOM · REFLECTION · PRACTICE</p><h1 className="mt-2 text-3xl font-semibold text-white">Daily Wisdom</h1><p className="mt-1 text-sm text-gray-400">Keep ideas that guide thoughtful action. Personal reflections are never falsely attributed.</p></div><button onClick={() => setShowForm((open) => !open)} className="btn-gold inline-flex items-center gap-2"><Plus size={17} />Add a reflection</button></header>
      <div className="flex flex-wrap gap-3"><div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" /><input className="input-field pl-9" placeholder="Search wisdom" value={search} onChange={(event) => setSearch(event.target.value)} /></div><select className="input-field w-auto min-w-40" value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select><button className={`rounded-lg px-4 py-2 text-sm ${category === 'favourites' ? 'bg-gold text-black' : 'bg-charcoal text-gray-300'}`} onClick={() => setCategory(category === 'favourites' ? 'all' : 'favourites')}>Favourites</button></div>
      {showForm && <section className="card space-y-3 p-5"><h2 className="font-semibold text-white">Save a quote or personal thought</h2><textarea className="input-field" rows={3} placeholder="Write your quote or reflection" value={form.text} onChange={(event) => setForm({ ...form, text: event.target.value })} /><div className="grid gap-3 md:grid-cols-2"><input className="input-field" placeholder="Author (leave blank if unknown)" value={form.author} onChange={(event) => setForm({ ...form, author: event.target.value })} /><input className="input-field" placeholder="Category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /><textarea className="input-field" rows={2} placeholder="Why it matters" value={form.explanation} onChange={(event) => setForm({ ...form, explanation: event.target.value })} /><textarea className="input-field" rows={2} placeholder="Practical action" value={form.action} onChange={(event) => setForm({ ...form, action: event.target.value })} /></div><div className="flex gap-2"><button className="btn-gold" onClick={save}>Save wisdom</button><button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button></div></section>}
      {filtered.length ? <div className="grid gap-4 lg:grid-cols-2">{filtered.map((item) => <article key={item.id} className="card p-5"><div className="flex items-start gap-3"><Quote size={18} className="mt-1 shrink-0 text-gold" /><div className="min-w-0 flex-1"><p className="text-lg leading-7 text-white">“{item.text}”</p><p className="mt-3 text-xs text-gray-500">{item.author || 'Personal reflection'} · {item.category || 'Uncategorised'}</p></div><div className="flex items-center gap-2"><button onClick={() => toggleQuoteFavorite(item.id)} className={item.is_favorite ? 'text-gold' : 'text-gray-600 hover:text-gold'} aria-label="Toggle favourite"><Heart size={16} fill={item.is_favorite ? 'currentColor' : 'none'} /></button><button onClick={() => deleteQuote(item.id)} className="text-gray-600 hover:text-red-400" aria-label="Delete reflection"><Trash2 size={15} /></button></div></div>{item.explanation && <p className="mt-4 border-t border-white/5 pt-3 text-sm leading-5 text-gray-400">{item.explanation}</p>}{item.action && <p className="mt-3 text-xs text-gray-500"><span className="text-gold">Put it into practice:</span> {item.action}</p>}{item.reflection && <p className="mt-2 text-xs italic text-gray-500">{item.reflection}</p>}</article>)}</div> : <div className="card py-14 text-center"><Quote size={32} className="mx-auto text-gray-600" /><p className="mt-3 text-sm text-gray-400">No saved wisdom matches this view.</p></div>}
    </div>
  );
}