import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { TrendingUp, Target, BookOpen, DollarSign, Calendar } from 'lucide-react';
import { useStore } from '../store';

const COLORS = ['#C6A15B', '#E4C987', '#4A90E2', '#7ED321', '#F5A623'];

export default function Reports() {
  const { tasks, goals, projects, finances, loadTasks, loadGoals, loadProjects, loadFinances } = useStore();
  const [period, setPeriod] = useState('week');

  useEffect(() => {
    loadTasks();
    loadGoals();
    loadProjects();
    loadFinances();
  }, []);

  const completedTasks = tasks.filter((t: any) => t.completed).length;
  const totalTasks = tasks.length;
  const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const taskCategoryData = (() => {
    const cats: Record<string, number> = {};
    tasks.forEach((t: any) => {
      const cat = t.category || 'Uncategorized';
      cats[cat] = (cats[cat] || 0) + 1;
    });
    return Object.entries(cats).map(([name, value]) => ({ name, value }));
  })();

  const financeData = (() => {
    const incomes = finances.filter((f: any) => f.type === 'income');
    const expenses = finances.filter((f: any) => f.type === 'expense');
    return [
      { name: 'Income', amount: incomes.reduce((s: number, f: any) => s + (f.amount || 0), 0) },
      { name: 'Expenses', amount: expenses.reduce((s: number, f: any) => s + (f.amount || 0), 0) }
    ];
  })();

  const projectProgress = projects.map((p: any) => ({
    name: p.title.substring(0, 15),
    progress: p.progress
  }));

  const goalStatusData = (() => {
    const statuses: Record<string, number> = {};
    goals.forEach((g: any) => {
      const status = g.status || 'active';
      statuses[status] = (statuses[status] || 0) + 1;
    });
    return Object.entries(statuses).map(([name, value]) => ({ name, value }));
  })();

  const weeklyActivity = [
    { day: 'Mon', tasks: 3 }, { day: 'Tue', tasks: 5 }, { day: 'Wed', tasks: 4 },
    { day: 'Thu', tasks: 7 }, { day: 'Fri', tasks: 6 }, { day: 'Sat', tasks: 2 }, { day: 'Sun', tasks: 1 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Reports & Analytics</h1>
          <p className="text-gray-400 mt-1">Track your progress and performance</p>
        </div>
        <div className="flex gap-2">
          {['week', 'month', 'year'].map((p) => (
            <button key={p} onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-sm ${
                period === p ? 'bg-gold text-black' : 'bg-charcoal text-gray-400'
              }`}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gold/20 flex items-center justify-center">
              <Target size={20} className="text-gold" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Tasks Completed</p>
              <p className="text-white text-xl font-bold">{completedTasks}/{totalTasks}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
              <TrendingUp size={20} className="text-green-400" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Completion Rate</p>
              <p className="text-white text-xl font-bold">{taskCompletionRate}%</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
              <BookOpen size={20} className="text-blue-400" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Active Projects</p>
              <p className="text-white text-xl font-bold">{projects.filter((p: any) => p.status === 'active').length}</p>
            </div>
          </div>
        </div>
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
              <DollarSign size={20} className="text-purple-400" />
            </div>
            <div>
              <p className="text-gray-400 text-sm">Net Balance</p>
              <p className="text-white text-xl font-bold">
                MWK {financeData.reduce((s: number, f: any) => s + (f.name === 'Income' ? f.amount : -f.amount), 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Task Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={taskCategoryData} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`} outerRadius={80} fill="#8884d8" dataKey="value">
                {taskCategoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Finance Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={financeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis dataKey="name" stroke="#999" />
              <YAxis stroke="#999" />
              <Tooltip />
              <Bar dataKey="amount" fill="#C6A15B" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Project Progress</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={projectProgress} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#333" />
              <XAxis type="number" stroke="#999" />
              <YAxis type="category" dataKey="name" stroke="#999" width={100} />
              <Tooltip />
              <Bar dataKey="progress" fill="#E4C987" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Goal Status</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={goalStatusData} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`} outerRadius={80} fill="#8884d8" dataKey="value">
                {goalStatusData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Weekly Activity</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={weeklyActivity}>
            <CartesianGrid strokeDasharray="3 3" stroke="#333" />
            <XAxis dataKey="day" stroke="#999" />
            <YAxis stroke="#999" />
            <Tooltip />
            <Line type="monotone" dataKey="tasks" stroke="#C6A15B" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
