import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Lightbulb, FlaskConical, Target } from 'lucide-react';
import { useStore } from '../store';

export default function InnovationLab() {
  const { innovations, loadInnovations, addInnovation, updateInnovation, deleteInnovation } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState({
    title: '', description: '', problem: '', solution: '', impact: '',
    resources: '', estimated_cost: '', stage: 'idea', progress: 0, notes: ''
  });

  const handleSubmit = () => {
    if (!form.title.trim()) return;
    if (editing) {
      updateInnovation(editing, form);
      setEditing(null);
    } else {
      addInnovation(form);
    }
    setForm({
      title: '', description: '', problem: '', solution: '', impact: '',
      resources: '', estimated_cost: '', stage: 'idea', progress: 0, notes: ''
    });
    setShowForm(false);
  };

  const handleEdit = (item: any) => {
    setEditing(item.id);
    setForm({
      title: item.title, description: item.description, problem: item.problem,
      solution: item.solution, impact: item.impact, resources: item.resources,
      estimated_cost: item.estimated_cost, stage: item.stage,
      progress: item.progress, notes: item.notes
    });
    setShowForm(true);
  };

  const stages = ['idea', 'research', 'design', 'prototype', 'development', 'testing', 'launch'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Innovation Lab</h1>
          <p className="text-gray-400 mt-1">Inventions, ideas & entrepreneurship</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditing(null); }}
          className="btn-gold flex items-center gap-2"
        >
          <Plus size={18} />
          New Idea
        </button>
      </div>

      {showForm && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editing ? 'Edit Innovation' : 'New Innovation'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <input type="text" placeholder="Title..." value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field col-span-2" />
            <textarea placeholder="Description..." value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field col-span-2" rows={2} />
            <textarea placeholder="Problem being addressed..." value={form.problem}
              onChange={(e) => setForm({ ...form, problem: e.target.value })}
              className="input-field" rows={2} />
            <textarea placeholder="Proposed solution..." value={form.solution}
              onChange={(e) => setForm({ ...form, solution: e.target.value })}
              className="input-field" rows={2} />
            <input type="text" placeholder="Expected impact..." value={form.impact}
              onChange={(e) => setForm({ ...form, impact: e.target.value })}
              className="input-field" />
            <input type="text" placeholder="Required resources..." value={form.resources}
              onChange={(e) => setForm({ ...form, resources: e.target.value })}
              className="input-field" />
            <input type="text" placeholder="Estimated cost..." value={form.estimated_cost}
              onChange={(e) => setForm({ ...form, estimated_cost: e.target.value })}
              className="input-field" />
            <select value={form.stage}
              onChange={(e) => setForm({ ...form, stage: e.target.value })}
              className="input-field">
              {stages.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="number" placeholder="Progress %" value={form.progress}
              onChange={(e) => setForm({ ...form, progress: parseInt(e.target.value) || 0 })}
              className="input-field" min={0} max={100} />
            <textarea placeholder="Notes..." value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-field col-span-2" rows={2} />
            <div className="col-span-2 flex gap-2">
              <button onClick={handleSubmit} className="btn-gold">
                {editing ? 'Update' : 'Add'}
              </button>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {innovations.map((item: any) => (
          <div key={item.id} className="card p-6">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <Lightbulb size={18} className="text-gold" />
                <span className="badge capitalize">{item.stage}</span>
              </div>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(item)} className="p-1 text-gray-400 hover:text-gold">
                  <Edit2 size={14} />
                </button>
                <button onClick={() => deleteInnovation(item.id)} className="p-1 text-gray-400 hover:text-red-400">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
            <p className="text-gray-400 text-sm mb-3">{item.description}</p>
            {item.problem && (
              <p className="text-sm text-gray-500 mb-1"><strong>Problem:</strong> {item.problem}</p>
            )}
            {item.solution && (
              <p className="text-sm text-gray-500 mb-3"><strong>Solution:</strong> {item.solution}</p>
            )}
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>Progress</span>
                <span>{item.progress}%</span>
              </div>
              <div className="w-full bg-charcoal rounded-full h-2">
                <div className="bg-gold h-2 rounded-full" style={{ width: `${item.progress}%` }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {innovations.length === 0 && (
        <div className="text-center py-16">
          <FlaskConical size={48} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No innovations yet. Start capturing your ideas.</p>
        </div>
      )}
    </div>
  );
}
