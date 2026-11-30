import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, BookOpen, Star } from 'lucide-react';
import { useStore } from '../store';

export default function Principles() {
  const { principles, loadPrinciples, addPrinciple, updatePrinciple, deletePrinciple } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState({ title: '', description: '', category: 'Core' });
  const { settings, updateSettings } = useStore();
  const today = new Date().toISOString().slice(0, 10);
  const checks = settings.dailyPrincipleChecks || {};
  const [reflection, setReflection] = useState('');

  useEffect(() => {
    setReflection(checks[today]?.reflection || '');
  }, [settings, today]);

  const saveDailyCheck = (aligned: boolean) => {
    updateSettings({ dailyPrincipleChecks: { ...checks, [today]: { aligned, reflection } } });
  };

  const handleSubmit = () => {
    if (!form.title.trim()) return;
    if (editing) {
      updatePrinciple(editing, form);
      setEditing(null);
    } else {
      addPrinciple(form);
    }
    setForm({ title: '', description: '', category: 'Core' });
    setShowForm(false);
  };

  const handleEdit = (principle: any) => {
    setEditing(principle.id);
    setForm({ title: principle.title, description: principle.description, category: principle.category });
    setShowForm(true);
  };

  const categories = [...new Set(principles.map((p: any) => p.category))];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">My Principles</h1>
          <p className="text-gray-400 mt-1">Your personal code of conduct</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditing(null); setForm({ title: '', description: '', category: 'Core' }); }}
          className="btn-gold flex items-center gap-2"
        >
          <Plus size={18} />
          Add Principle
        </button>
      </div>

      {showForm && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editing ? 'Edit Principle' : 'New Principle'}
          </h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Principle title..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field w-full"
            />
            <textarea
              placeholder="Explanation..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field w-full"
              rows={3}
            />
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              <option value="Core">Core</option>
              <option value="Knowledge">Knowledge</option>
              <option value="Integrity">Integrity</option>
              <option value="Discipline">Discipline</option>
              <option value="Leadership">Leadership</option>
              <option value="Finance">Finance</option>
            </select>
            <div className="flex gap-2">
              <button onClick={handleSubmit} className="btn-gold">
                {editing ? 'Update' : 'Add'}
              </button>
              <button
                onClick={() => { setShowForm(false); setEditing(null); }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4">
        {principles.map((principle: any, index: number) => (
          <div key={principle.id} className="card p-6 flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center flex-shrink-0">
              <span className="text-gold font-bold">{index + 1}</span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-semibold text-white">{principle.title}</h3>
                <span className="badge">{principle.category}</span>
              </div>
              {principle.description && (
                <p className="text-gray-400 text-sm">{principle.description}</p>
              )}
            </div>
            <div className="flex gap-1">
              <button onClick={() => handleEdit(principle)} className="p-2 text-gray-400 hover:text-gold">
                <Edit2 size={16} />
              </button>
              <button onClick={() => deletePrinciple(principle.id)} className="p-2 text-gray-400 hover:text-red-400">
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="card space-y-4 p-6">
        <div>
          <h2 className="text-lg font-semibold text-white">Daily Principle Check</h2>
          <p className="mt-1 text-sm text-gray-400">Did today’s decisions reflect the values you want to live by?</p>
        </div>
        <textarea value={reflection} onChange={(event) => setReflection(event.target.value)} className="input-field w-full" rows={3} placeholder="Record an experience, challenge, or lesson from today..." />
        <div className="flex flex-wrap gap-2">
          <button onClick={() => saveDailyCheck(true)} className="btn-gold">Yes, mostly aligned</button>
          <button onClick={() => saveDailyCheck(false)} className="btn-secondary">I can improve tomorrow</button>
          {checks[today] && <span className="self-center text-xs text-gray-500">Saved for today</span>}
        </div>
      </div>

      {principles.length === 0 && (
        <div className="text-center py-16">
          <BookOpen size={48} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No principles yet. Add your first principle to build your personal code.</p>
        </div>
      )}
    </div>
  );
}
