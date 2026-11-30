import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Calendar, BookOpen } from 'lucide-react';
import { useStore } from '../store';

const REFLECTION_QUESTIONS = [
  'What did I learn today?',
  'What did I accomplish?',
  'What could I have done better?',
  'Did my decisions reflect my principles?',
  'What challenged my thinking?',
  'What should I prioritise tomorrow?'
];

export default function Journal() {
  const { journalEntries, loadJournalEntries, addJournalEntry, updateJournalEntry, deleteJournalEntry } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    title: '', content: '', mood: '', reflections: ''
  });

  useEffect(() => { loadJournalEntries(); }, [loadJournalEntries]);

  const handleSubmit = () => {
    if (!form.content.trim()) return;
    if (editing) {
      updateJournalEntry(editing, form);
      setEditing(null);
    } else {
      addJournalEntry(form);
    }
    setForm({
      date: new Date().toISOString().split('T')[0],
      title: '', content: '', mood: '', reflections: ''
    });
    setShowForm(false);
  };

  const handleEdit = (entry: any) => {
    setEditing(entry.id);
    setForm({
      date: entry.date, title: entry.title, content: entry.content,
      mood: entry.mood, reflections: entry.reflections
    });
    setShowForm(true);
  };

  const filtered = journalEntries.filter((e: any) =>
    e.title?.toLowerCase().includes(search.toLowerCase()) ||
    e.content?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Personal Journal</h1>
          <p className="text-gray-400 mt-1">Private reflections and daily thoughts</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditing(null); }}
          className="btn-gold flex items-center gap-2"
        >
          <Plus size={18} />
          New Entry
        </button>
      </div>

      {showForm && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editing ? 'Edit Entry' : 'New Journal Entry'}
          </h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <input type="date" value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="input-field" />
              <input type="text" placeholder="Title..." value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="input-field" />
            </div>
            <textarea placeholder="Write your thoughts..." value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="input-field" rows={8} />
            <textarea placeholder="Reflections..." value={form.reflections}
              onChange={(e) => setForm({ ...form, reflections: e.target.value })}
              className="input-field" rows={3} />
            <div className="flex gap-2">
              <button onClick={handleSubmit} className="btn-gold">
                {editing ? 'Update' : 'Save'}
              </button>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input type="text" placeholder="Search entries..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-3">
          {filtered.map((entry: any) => (
            <div key={entry.id}
              className={`card p-4 cursor-pointer transition-all ${
                selectedEntry?.id === entry.id ? 'border-gold' : 'hover:border-gold/50'
              }`}
              onClick={() => setSelectedEntry(entry)}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-white font-medium">{entry.title || 'Untitled'}</h4>
                  <p className="text-gray-500 text-sm mt-1 line-clamp-2">{entry.content}</p>
                </div>
                <div className="flex gap-1 ml-2">
                  <button onClick={(e) => { e.stopPropagation(); handleEdit(entry); }}
                    className="p-1 text-gray-400 hover:text-gold">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); deleteJournalEntry(entry.id); }}
                    className="p-1 text-gray-400 hover:text-red-400">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                <Calendar size={12} />
                {entry.date}
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-2">
          {selectedEntry ? (
            <div className="card p-6">
              <h2 className="text-xl font-semibold text-white mb-2">{selectedEntry.title}</h2>
              <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                <Calendar size={14} />
                {selectedEntry.date}
              </div>
              <div className="prose prose-invert max-w-none">
                <p className="text-gray-300 whitespace-pre-wrap">{selectedEntry.content}</p>
              </div>
              {selectedEntry.reflections && (
                <div className="mt-6 p-4 bg-charcoal rounded-lg">
                  <h4 className="text-gold font-medium mb-2">Reflections</h4>
                  <p className="text-gray-400 whitespace-pre-wrap">{selectedEntry.reflections}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="card p-12 text-center">
              <BookOpen size={48} className="text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">Select an entry or create a new one.</p>
            </div>
          )}
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Daily Reflection Questions</h3>
        <div className="space-y-3">
          {REFLECTION_QUESTIONS.map((q, i) => (
            <div key={i} className="p-3 bg-charcoal rounded-lg">
              <p className="text-gray-300">{q}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
