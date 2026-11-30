import React, { useState } from 'react';
import { Plus, Edit2, Trash2, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { useStore } from '../store';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

export default function Finance() {
  const { finances, loadFinances, addFinance, deleteFinance, settings } = useStore();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: 'expense', amount: '', category: '', description: '', date: new Date().toISOString().split('T')[0] });

  const handleSubmit = () => {
    if (!form.amount || parseFloat(form.amount) <= 0) return;
    addFinance({ ...form, amount: parseFloat(form.amount), currency: settings.currency || 'MWK' });
    setForm({ type: 'expense', amount: '', category: '', description: '', date: new Date().toISOString().split('T')[0] });
    setShowForm(false);
  };

  const income = finances.filter((f: any) => f.type === 'income').reduce((s: number, f: any) => s + f.amount, 0);
  const expense = finances.filter((f: any) => f.type === 'expense').reduce((s: number, f: any) => s + f.amount, 0);
  const balance = income - expense;

  const categories = [...new Set(finances.map((f: any) => f.category).filter(Boolean))];
  const categoryData = categories.map(cat => ({
    name: cat,
    value: finances.filter((f: any) => f.category === cat && f.type === 'expense').reduce((s: number, f: any) => s + f.amount, 0)
  }));

  const COLORS = ['#C6A15B', '#E4C987', '#1a1d23', '#2d3239', '#4a5568'];

  const monthlyData = (() => {
    const months: Record<string, { income: number; expense: number }> = {};
    finances.forEach((f: any) => {
      const month = f.date?.substring(0, 7) || 'Unknown';
      if (!months[month]) months[month] = { income: 0, expense: 0 };
      if (f.type === 'income' || f.type === 'expense') {
        const type = f.type as 'income' | 'expense';
        months[month][type] += Number(f.amount || 0);
      }
    });
    return Object.entries(months).map(([name, data]) => ({ name, ...data }));
  })();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">Finance</h1>
          <p className="text-gray-400 mt-1">Personal financial intelligence</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-gold flex items-center gap-2"
        >
          <Plus size={18} />
          Add Transaction
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp size={20} className="text-green-400" />
            <span className="text-gray-400">Income</span>
          </div>
          <p className="text-2xl font-bold text-green-400">{settings.currency || 'MWK'} {income.toLocaleString()}</p>
        </div>
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingDown size={20} className="text-red-400" />
            <span className="text-gray-400">Expenses</span>
          </div>
          <p className="text-2xl font-bold text-red-400">{settings.currency || 'MWK'} {expense.toLocaleString()}</p>
        </div>
        <div className="card p-6">
          <div className="flex items-center gap-3 mb-2">
            <Wallet size={20} className="text-gold" />
            <span className="text-gray-400">Balance</span>
          </div>
          <p className={`text-2xl font-bold ${balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {settings.currency || 'MWK'} {balance.toLocaleString()}
          </p>
        </div>
      </div>

      {showForm && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">New Transaction</h3>
          <div className="grid grid-cols-2 gap-4">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="input-field">
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <input type="number" placeholder="Amount..." value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="input-field" />
            <input type="text" placeholder="Category..." value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field" />
            <input type="date" value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              className="input-field" />
            <input type="text" placeholder="Description..." value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input-field col-span-2" />
            <div className="col-span-2 flex gap-2">
              <button onClick={handleSubmit} className="btn-gold">Add</button>
              <button onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Monthly Overview</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3239" />
              <XAxis dataKey="name" stroke="#a6a6a6" />
              <YAxis stroke="#a6a6a6" />
              <Tooltip contentStyle={{ backgroundColor: '#15171c', border: '1px solid #C6A15B', color: '#fff' }} />
              <Bar dataKey="income" fill="#C6A15B" />
              <Bar dataKey="expense" fill="#e74c3c" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-white mb-4">Expense by Category</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value">
                {categoryData.map((_entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: '#15171c', border: '1px solid #C6A15B', color: '#fff' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Recent Transactions</h3>
        <div className="space-y-2">
          {finances.slice(0, 20).map((f: any) => (
            <div key={f.id} className="flex items-center justify-between p-3 bg-charcoal rounded-lg">
              <div className="flex items-center gap-3">
                {f.type === 'income' ? (
                  <TrendingUp size={16} className="text-green-400" />
                ) : (
                  <TrendingDown size={16} className="text-red-400" />
                )}
                <div>
                  <p className="text-white text-sm">{f.description || f.category}</p>
                  <p className="text-gray-500 text-xs">{f.date}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`font-semibold ${f.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                  {f.type === 'income' ? '+' : '-'} {f.currency || settings.currency || 'MWK'} {f.amount.toLocaleString()}
                </span>
                <button onClick={() => deleteFinance(f.id)} className="text-gray-500 hover:text-red-400">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {finances.length === 0 && (
        <div className="text-center py-16">
          <Wallet size={48} className="text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No transactions yet. Start tracking your finances.</p>
        </div>
      )}
    </div>
  );
}
