import React, { useState, useEffect } from 'react';
import { User, Image, Bell, DollarSign, Database, Shield, Palette, Download, Upload } from 'lucide-react';
import { useStore } from '../store';

export default function Settings() {
  const { settings, updateSettings } = useStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [form, setForm] = useState({
    name: '', email: '', currency: 'MWK', accentColor: '#C6A15B',
    notifications: true, aiApiKey: '', aiProvider: 'openai'
  });

  useEffect(() => {
    setForm({
      name: settings?.name || '',
      email: settings?.email || '',
      currency: settings?.currency || 'MWK',
      accentColor: settings?.accentColor || '#C6A15B',
      notifications: settings?.notifications !== false,
      aiApiKey: settings?.aiApiKey || '',
      aiProvider: settings?.aiProvider || 'openai'
    });
    window.electronAPI.getAIKey().then((aiApiKey) => {
      setForm((current) => ({ ...current, aiApiKey }));
    }).catch(() => undefined);
  }, [settings]);

  const handleSave = () => {
    updateSettings(form);
  };

  const handleBackup = async () => {
    try {
      const saved = await window.electronAPI.backupDatabase();
      if (saved) alert('Backup created successfully.');
    } catch (err) {
      alert('Backup failed: ' + err);
    }
  };

  const handleRestore = async () => {
    try {
      const restored = await window.electronAPI.restoreDatabase();
      if (restored) {
        alert('Backup restored. AU-WAY-Ne will reload your saved data.');
        window.location.reload();
      }
    } catch (err) {
      alert('Restore failed: ' + err);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'ai', label: 'AI Configuration', icon: Shield },
    { id: 'data', label: 'Data & Backup', icon: Database }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Settings</h1>
        <p className="text-gray-400 mt-1">Customize your AU-WAY-Ne experience</p>
      </div>

      <div className="flex gap-4 border-b border-gray-700 pb-4">
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-all ${
              activeTab === tab.id ? 'bg-gold text-black' : 'text-gray-400 hover:text-white'
            }`}>
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'profile' && (
        <div className="card p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">Profile Settings</h3>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Name</label>
            <input type="text" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field" placeholder="Your name" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Email</label>
            <input type="email" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field" placeholder="your@email.com" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Currency</label>
            <select value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="input-field">
              <option value="MWK">MWK - Malawi Kwacha</option>
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="GBP">GBP - British Pound</option>
              <option value="ZAR">ZAR - South African Rand</option>
            </select>
          </div>
          <button onClick={handleSave} className="btn-gold">Save Profile</button>
        </div>
      )}

      {activeTab === 'appearance' && (
        <div className="card p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">Appearance</h3>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Accent Color</label>
            <div className="flex gap-2">
              {['#C6A15B', '#4A90E2', '#7ED321', '#F5A623', '#BD10E0'].map((color) => (
                <button key={color} onClick={() => setForm({ ...form, accentColor: color })}
                  className={`w-10 h-10 rounded-full border-2 ${
                    form.accentColor === color ? 'border-white' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: color }} />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Background Image</label>
            <input type="file" accept="image/*"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = () => {
                    updateSettings({ ...form, backgroundImage: reader.result as string });
                  };
                  reader.readAsDataURL(file);
                }
              }}
              className="input-field" />
          </div>
          <button onClick={() => updateSettings({ ...form, accentColor: form.accentColor })} className="btn-gold">
            Save Appearance
          </button>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="card p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">Notifications</h3>
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Enable Notifications</span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={form.notifications}
                onChange={(e) => setForm({ ...form, notifications: e.target.checked })}
                className="sr-only peer" />
              <div className="w-11 h-6 bg-charcoal peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gold"></div>
            </label>
          </div>
          <button onClick={handleSave} className="btn-gold">Save Settings</button>
        </div>
      )}

      {activeTab === 'ai' && (
        <div className="card p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">AI Configuration</h3>
          <div>
            <label className="block text-sm text-gray-400 mb-1">AI Provider</label>
            <select value={form.aiProvider}
              onChange={(e) => setForm({ ...form, aiProvider: e.target.value })}
              className="input-field">
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
              <option value="local">Local Model</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">API Key</label>
            <input type="password" value={form.aiApiKey}
              onChange={(e) => setForm({ ...form, aiApiKey: e.target.value })}
              className="input-field" placeholder="sk-..." />
          </div>
          <p className="text-sm text-gray-500">
            Your key is encrypted on this device. It is only used when you send a prompt to the selected provider; private journal and finance records are not sent.
          </p>
          <button onClick={handleSave} className="btn-gold">Save AI Settings</button>
        </div>
      )}

      {activeTab === 'data' && (
        <div className="card p-6 space-y-4">
          <h3 className="text-lg font-semibold text-white">Data & Backup</h3>
          <div className="space-y-3">
            <button onClick={handleBackup} className="btn-gold flex items-center gap-2">
              <Download size={18} />
              Backup Database
            </button>
            <button onClick={handleRestore} className="btn-secondary flex items-center gap-2">
              <Upload size={18} />
              Restore Database
            </button>
            <button onClick={async () => {
              try {
                const data = await window.electronAPI.exportData();
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'auwayne-export.json';
                a.click();
              } catch (err) {
                alert('Export failed');
              }
            }} className="btn-secondary flex items-center gap-2">
              <Download size={18} />
              Export Data as JSON
            </button>
          </div>
          <p className="text-sm text-gray-500">
            Your data is stored locally in an SQLite database. Regular backups are recommended.
          </p>
        </div>
      )}
    </div>
  );
}
