import React, { useState } from 'react';
import { Plus, Edit2, Trash2, BookOpen, Lightbulb, Tag, Link2 } from 'lucide-react';
import { useStore } from '../store';

export default function KnowledgeLab() {
  const { knowledge, loadKnowledge, addKnowledge, updateKnowledge, deleteKnowledge } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ title: '', content: '', type: 'note', tags: '', source: '' });

  const handleSubmit = () => {
    if (!form.title.trim()) return;
    const tags = form.tags.split(',').map(t => t.trim()).filter(Boolean);
    if (editing) {
      updateKnowledge(editing, { ...form, tags });
      setEditing(null);
    } else {
      addKnowledge({ ...form, tags });
    }
    setForm({ title: '', content: '', type: 'note', tags: '', source: '' });
    setShowForm(false);
  };

  const handleEdit = (item: any) => {
    setEditing(item.id);
    const tags = typeof item.tags === 'string' ? item.tags : JSON.stringify(item.tags || []);
    setForm({
      title: item.title,
      content: item.content,
      type: item.type,
      tags: tags.replace(/[[\]"']/g, ''),
      source: item.source || ''
    });
    setShowForm(true);
  };

  const filtered = filter === 'all' ? knowledge : knowledge.filter((k: any) => k.type === filter);
  const types = ['all', 'note', 'book', 'article', 'research', 'course'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Knowledge Lab</h1>
          <p className="text-gray-400 mt-1">Your intellectual development center</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditing(null); setForm({ title: '', content: '', type: 'note', tags: '', source: '' }); }}
          className="btn-gold flex items-center gap-2"
        >
          <Plus size={18} />
          Add Entry
        </button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {types.map(type => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`px-4 py-2 rounded-lg text-sm capitalize ${
              filter === type ? 'bg-gold text-black' : 'bg-charcoal text-gray-400 hover:text-white'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editing ? 'Edit Entry' : 'New Knowledge Entry'}
          </h3>
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Title..."
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field w-full"
            />
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="input-field"
            >
              <option value="note">Note</option>
              <option value="book">Book</option>
              <option value="article">Article</option>
              <option value="research">Research</option>
              <option value="course">Course</option>
            </select>
            <textarea
              placeholder="Content..."
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="input-field w-full"
              rows={6}
            />
            <input
              type="text"
              placeholder="Tags (comma separated)..."
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="input-field w-full"
            />
            <input
              type="text"
              placeholder="Source..."
              value={form.source}
              onChange={(e) => setForm({ ...form, source: e.target.value })}
              className="input-field w-full"
            />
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item: any) => (
          <div key={item.id} className="card p-6">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                {item.type === 'book' && <BookOpen size={18} className="text-gold" />}
                {item.type === 'article' && <Lightbulb size={18} className="text-gold" />}
                {item.type === 'research' && <Tag size={18} className="text-gold" />}
                {item.type === 'course' && <Link2 size={18} className="text-gold" />}
                {item.type === 'note' && <BookOpen size={18} className="text-gold" />}
                <span className="badge capitalize">{item.type}</span>
              </div>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(item)} className="p-1 text-gray-400 hover:text-gold">
                  <Edit2 size={14} />
                </button>
                <button onClick={() => deleteKnowledge(item.id)} className="p-1 text-gray-400 hover:text-red-400">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
            <p className="text-gray-400 text-sm mb-3 line-clamp-3">{item.content}</p>
            {item.tags && (
              <div className="flex flex-wrap gap-1">
                {(Array.isArray(item.tags) ? item.tags : []).map((tag: string, i: number) => (
                  <span key={i} className="text-xs bg-charcoal text-gray-400 px-2 py-1 rounded">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <BookOpen size={48} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No knowledge entries yet. Start building your library.</p>
        </div>
      )}
    </div>
  );
}
