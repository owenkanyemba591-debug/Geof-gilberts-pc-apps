import React, { useState } from 'react';
import { Plus, Edit2, Trash2, FolderOpen, Target, Calendar } from 'lucide-react';
import { useStore } from '../store';

export default function Projects() {
  const { projects, loadProjects, addProject, updateProject, deleteProject } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [form, setForm] = useState({
    title: '', description: '', objectives: '', start_date: '', end_date: '',
    budget: '', progress: 0, notes: '', status: 'active'
  });

  const handleSubmit = () => {
    if (!form.title.trim()) return;
    if (editing) {
      updateProject(editing, { ...form, budget: parseFloat(form.budget) || 0, milestones: [] });
      setEditing(null);
    } else {
      addProject({ ...form, budget: parseFloat(form.budget) || 0, milestones: [] });
    }
    setForm({
      title: '', description: '', objectives: '', start_date: '', end_date: '',
      budget: '', progress: 0, notes: '', status: 'active'
    });
    setShowForm(false);
  };

  const handleEdit = (item: any) => {
    setEditing(item.id);
    setForm({
      title: item.title, description: item.description, objectives: item.objectives,
      start_date: item.start_date, end_date: item.end_date, budget: item.budget?.toString() || '',
      progress: item.progress, notes: item.notes, status: item.status
    });
    setShowForm(true);
  };

  const activeProjects = projects.filter((p: any) => p.status === 'active');
  const completedProjects = projects.filter((p: any) => p.status === 'completed');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Projects</h1>
          <p className="text-gray-400 mt-1">Manage your projects and track progress</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditing(null); }}
          className="btn-gold flex items-center gap-2"
        >
          <Plus size={18} />
          New Project
        </button>
      </div>

      {showForm && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            {editing ? 'Edit Project' : 'New Project'}
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <input type="text" placeholder="Project title..." value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input-field col-span-2" />
            <textarea placeholder="Description..." value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field col-span-2" rows={2} />
            <textarea placeholder="Objectives..." value={form.objectives}
              onChange={(e) => setForm({ ...form, objectives: e.target.value })}
              className="input-field" rows={2} />
            <textarea placeholder="Notes..." value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-field" rows={2} />
            <input type="date" value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              className="input-field" />
            <input type="date" value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              className="input-field" />
            <input type="number" placeholder="Budget..." value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
              className="input-field" />
            <input type="number" placeholder="Progress %" value={form.progress}
              onChange={(e) => setForm({ ...form, progress: parseInt(e.target.value) || 0 })}
              className="input-field" min={0} max={100} />
            <select value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="input-field">
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
            <div className="col-span-2 flex gap-2">
              <button onClick={handleSubmit} className="btn-gold">
                {editing ? 'Update' : 'Create'}
              </button>
              <button onClick={() => { setShowForm(false); setEditing(null); }} className="btn-secondary">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Active Projects ({activeProjects.length})</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeProjects.map((project: any) => (
            <div key={project.id} className="card p-6">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FolderOpen size={18} className="text-gold" />
                  <h3 className="text-lg font-semibold text-white">{project.title}</h3>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => handleEdit(project)} className="p-1 text-gray-400 hover:text-gold">
                    <Edit2 size={14} />
                  </button>
                  <button onClick={() => deleteProject(project.id)} className="p-1 text-gray-400 hover:text-red-400">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <p className="text-gray-400 text-sm mb-3">{project.description}</p>
              {project.objectives && (
                <p className="text-sm text-gray-500 mb-2"><strong>Objectives:</strong> {project.objectives}</p>
              )}
              <div className="flex items-center gap-4 text-xs text-gray-500 mb-3">
                {project.start_date && <span className="flex items-center gap-1"><Calendar size={12} />Start: {project.start_date}</span>}
                {project.end_date && <span className="flex items-center gap-1"><Calendar size={12} />End: {project.end_date}</span>}
              </div>
              <div>
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>Progress</span>
                  <span>{project.progress}%</span>
                </div>
                <div className="w-full bg-charcoal rounded-full h-2">
                  <div className="bg-gold h-2 rounded-full transition-all" style={{ width: `${project.progress}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {completedProjects.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-white">Completed ({completedProjects.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedProjects.map((project: any) => (
              <div key={project.id} className="card p-6 opacity-60">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-gray-400">{project.title}</h3>
                  <button onClick={() => deleteProject(project.id)} className="p-1 text-gray-500 hover:text-red-400">
                    <Trash2 size={14} />
                  </button>
                </div>
                <p className="text-gray-500 text-sm">{project.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {projects.length === 0 && (
        <div className="text-center py-16">
          <Target size={48} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No projects yet. Create your first project.</p>
        </div>
      )}
    </div>
  );
}
