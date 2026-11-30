import { app, dialog, ipcMain, safeStorage } from 'electron';
import { readFile, writeFile } from 'fs/promises';
import path from 'path';
import { getDatabase } from './database';

export function setupIpcHandlers() {
  const db = getDatabase();

  // Principles
  ipcMain.handle('principles-get', () => {
    return db.prepare('SELECT * FROM principles ORDER BY id').all();
  });

  ipcMain.handle('principles-create', (event, data: { title: string; description: string; category: string }) => {
    const stmt = db.prepare('INSERT INTO principles (title, description, category) VALUES (?, ?, ?)');
    return stmt.run(data.title, data.description, data.category);
  });

  ipcMain.handle('principles-update', (event, data: { id: number; title: string; description: string; category: string }) => {
    const stmt = db.prepare('UPDATE principles SET title = ?, description = ?, category = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(data.title, data.description, data.category, data.id);
  });

  ipcMain.handle('principles-delete', (event, id: number) => {
    const stmt = db.prepare('DELETE FROM principles WHERE id = ?');
    return stmt.run(id);
  });

  // Tasks
  ipcMain.handle('tasks-get', (event, date?: string) => {
    if (date) {
      return db.prepare('SELECT * FROM tasks WHERE date = ? ORDER BY priority DESC, id').all(date);
    }
    return db.prepare('SELECT * FROM tasks ORDER BY date DESC, priority DESC, id').all();
  });

  ipcMain.handle('tasks-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO tasks (title, description, category, priority, status, deadline, is_top_priority, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    return stmt.run(data.title, data.description, data.category, data.priority, data.status, data.deadline, data.is_top_priority, data.date);
  });

  ipcMain.handle('tasks-update', (event, data: any) => {
    const stmt = db.prepare(
      "UPDATE tasks SET title = ?, description = ?, category = ?, priority = ?, status = ?, deadline = ?, is_top_priority = ?, completed_at = CASE WHEN ? = 'completed' THEN CURRENT_TIMESTAMP ELSE NULL END WHERE id = ?"
    );
    return stmt.run(data.title, data.description, data.category, data.priority, data.status, data.deadline, data.is_top_priority, data.status, data.id);
  });

  ipcMain.handle('tasks-delete', (event, id: number) => {
    return db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  });

  // Goals
  ipcMain.handle('goals-get', () => {
    return db.prepare('SELECT * FROM goals ORDER BY created_at DESC').all();
  });

  ipcMain.handle('goals-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO goals (title, description, period, deadline, progress, milestones) VALUES (?, ?, ?, ?, ?, ?)'
    );
    return stmt.run(data.title, data.description, data.period, data.deadline, data.progress || 0, JSON.stringify(data.milestones || []));
  });

  ipcMain.handle('goals-update', (event, data: any) => {
    const stmt = db.prepare(
      'UPDATE goals SET title = ?, description = ?, period = ?, deadline = ?, progress = ?, milestones = ? WHERE id = ?'
    );
    return stmt.run(data.title, data.description, data.period, data.deadline, data.progress, JSON.stringify(data.milestones || []), data.id);
  });

  ipcMain.handle('goals-delete', (event, id: number) => {
    return db.prepare('DELETE FROM goals WHERE id = ?').run(id);
  });

  // Timetable
  ipcMain.handle('timetable-get', (event, date?: string) => {
    if (date) {
      return db.prepare('SELECT * FROM timetable WHERE date = ? ORDER BY start_time').all(date);
    }
    return db.prepare('SELECT * FROM timetable ORDER BY date, start_time').all();
  });

  ipcMain.handle('timetable-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO timetable (title, description, category, priority, date, start_time, end_time, is_recurring, reminder_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    return stmt.run(data.title, data.description, data.category, data.priority, data.date, data.start_time, data.end_time, data.is_recurring, data.reminder_minutes);
  });

  ipcMain.handle('timetable-update', (event, data: any) => {
    const stmt = db.prepare(
      'UPDATE timetable SET title = ?, description = ?, category = ?, priority = ?, date = ?, start_time = ?, end_time = ?, is_recurring = ?, reminder_minutes = ?, completed = ? WHERE id = ?'
    );
    return stmt.run(data.title, data.description, data.category, data.priority, data.date, data.start_time, data.end_time, data.is_recurring, data.reminder_minutes, data.completed, data.id);
  });

  ipcMain.handle('timetable-delete', (event, id: number) => {
    return db.prepare('DELETE FROM timetable WHERE id = ?').run(id);
  });

  // Knowledge
  ipcMain.handle('knowledge-get', () => {
    return db.prepare('SELECT * FROM knowledge ORDER BY created_at DESC').all();
  });

  ipcMain.handle('knowledge-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO knowledge (title, content, type, tags, source) VALUES (?, ?, ?, ?, ?)'
    );
    return stmt.run(data.title, data.content, data.type, JSON.stringify(data.tags || []), data.source);
  });

  ipcMain.handle('knowledge-update', (event, data: any) => {
    const stmt = db.prepare(
      'UPDATE knowledge SET title = ?, content = ?, type = ?, tags = ?, source = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    );
    return stmt.run(data.title, data.content, data.type, JSON.stringify(data.tags || []), data.source, data.id);
  });

  ipcMain.handle('knowledge-delete', (event, id: number) => {
    return db.prepare('DELETE FROM knowledge WHERE id = ?').run(id);
  });

  // Innovations
  ipcMain.handle('innovations-get', () => {
    return db.prepare('SELECT * FROM innovations ORDER BY created_at DESC').all();
  });

  ipcMain.handle('innovations-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO innovations (title, description, problem, solution, impact, resources, estimated_cost, stage, progress, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    return stmt.run(data.title, data.description, data.problem, data.solution, data.impact, data.resources, data.estimated_cost, data.stage, data.progress, data.notes);
  });

  ipcMain.handle('innovations-update', (event, data: any) => {
    const stmt = db.prepare(
      'UPDATE innovations SET title = ?, description = ?, problem = ?, solution = ?, impact = ?, resources = ?, estimated_cost = ?, stage = ?, progress = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    );
    return stmt.run(data.title, data.description, data.problem, data.solution, data.impact, data.resources, data.estimated_cost, data.stage, data.progress, data.notes, data.id);
  });

  ipcMain.handle('innovations-delete', (event, id: number) => {
    return db.prepare('DELETE FROM innovations WHERE id = ?').run(id);
  });

  // Finances
  ipcMain.handle('finances-get', (event, month?: string) => {
    if (month) {
      return db.prepare('SELECT * FROM finances WHERE strftime("%Y-%m", date) = ? ORDER BY date DESC').all(month);
    }
    return db.prepare('SELECT * FROM finances ORDER BY date DESC').all();
  });

  ipcMain.handle('finances-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO finances (type, amount, category, description, date, currency) VALUES (?, ?, ?, ?, ?, ?)'
    );
    return stmt.run(data.type, data.amount, data.category, data.description, data.date, data.currency || 'MWK');
  });

  ipcMain.handle('finances-delete', (event, id: number) => {
    return db.prepare('DELETE FROM finances WHERE id = ?').run(id);
  });

  // Projects
  ipcMain.handle('projects-get', () => {
    return db.prepare('SELECT * FROM projects ORDER BY created_at DESC').all();
  });

  ipcMain.handle('projects-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO projects (title, description, objectives, start_date, end_date, milestones, budget, progress, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    return stmt.run(data.title, data.description, data.objectives, data.start_date, data.end_date, JSON.stringify(data.milestones || []), data.budget, data.progress || 0, data.notes, data.status || 'active');
  });

  ipcMain.handle('projects-update', (event, data: any) => {
    const stmt = db.prepare(
      'UPDATE projects SET title = ?, description = ?, objectives = ?, start_date = ?, end_date = ?, milestones = ?, budget = ?, progress = ?, notes = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    );
    return stmt.run(data.title, data.description, data.objectives, data.start_date, data.end_date, JSON.stringify(data.milestones || []), data.budget, data.progress, data.notes, data.status, data.id);
  });

  ipcMain.handle('projects-delete', (event, id: number) => {
    return db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  });

  // Journal
  ipcMain.handle('journal-get', (event, date?: string) => {
    if (date) {
      return db.prepare('SELECT * FROM journal WHERE date = ?').all(date);
    }
    return db.prepare('SELECT * FROM journal ORDER BY date DESC').all();
  });

  ipcMain.handle('journal-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO journal (title, content, date, mood, reflections) VALUES (?, ?, ?, ?, ?)'
    );
    return stmt.run(data.title, data.content, data.date, data.mood, data.reflections);
  });

  ipcMain.handle('journal-update', (event, data: any) => {
    const stmt = db.prepare(
      'UPDATE journal SET title = ?, content = ?, date = ?, mood = ?, reflections = ? WHERE id = ?'
    );
    return stmt.run(data.title, data.content, data.date, data.mood, data.reflections, data.id);
  });

  ipcMain.handle('journal-delete', (event, id: number) => {
    return db.prepare('DELETE FROM journal WHERE id = ?').run(id);
  });

  // Quotes
  ipcMain.handle('quotes-get', (event, favorite?: boolean) => {
    if (favorite) {
      return db.prepare('SELECT * FROM quotes WHERE is_favorite = 1 ORDER BY created_at DESC').all();
    }
    return db.prepare('SELECT * FROM quotes ORDER BY created_at DESC').all();
  });

  ipcMain.handle('quotes-create', (event, data: any) => {
    const stmt = db.prepare(
      'INSERT INTO quotes (text, author, category, explanation, action, reflection, is_favorite) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    return stmt.run(data.text, data.author, data.category, data.explanation, data.action, data.reflection, data.is_favorite || 0);
  });

  ipcMain.handle('quotes-toggle-favorite', (event, id: number) => {
    return db.prepare('UPDATE quotes SET is_favorite = NOT is_favorite WHERE id = ?').run(id);
  });

  ipcMain.handle('quotes-update', (event, data: any) => {
    return db.prepare('UPDATE quotes SET text = ?, author = ?, category = ?, explanation = ?, action = ?, reflection = ? WHERE id = ?')
      .run(data.text, data.author, data.category, data.explanation, data.action, data.reflection, data.id);
  });

  ipcMain.handle('quotes-delete', (event, id: number) => {
    return db.prepare('DELETE FROM quotes WHERE id = ?').run(id);
  });

  ipcMain.handle('ai-messages-get', () => {
    return db.prepare('SELECT * FROM ai_messages ORDER BY id').all();
  });

  ipcMain.handle('ai-messages-create', (event, data: any) => {
    return db.prepare('INSERT INTO ai_messages (role, content, timestamp) VALUES (?, ?, ?)')
      .run(data.role, data.content, data.timestamp);
  });

  ipcMain.handle('decisions-get', () => {
    return db.prepare('SELECT * FROM decisions ORDER BY created_at DESC').all();
  });

  ipcMain.handle('decisions-create', (event, data: any) => {
    return db.prepare(`INSERT INTO decisions
      (description, options, advantages, disadvantages, risks, financial_implications,
       long_term_consequences, principles, final_decision, lessons_learned, date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(data.description, JSON.stringify(data.options || []), data.advantages, data.disadvantages,
        data.risks, data.financial_implications, data.long_term_consequences, data.principles,
        data.final_decision, data.lessons_learned, data.date);
  });

  ipcMain.handle('decisions-update', (event, data: any) => {
    return db.prepare(`UPDATE decisions SET description = ?, options = ?, advantages = ?,
      disadvantages = ?, risks = ?, financial_implications = ?, long_term_consequences = ?,
      principles = ?, final_decision = ?, lessons_learned = ?, date = ? WHERE id = ?`)
      .run(data.description, JSON.stringify(data.options || []), data.advantages, data.disadvantages,
        data.risks, data.financial_implications, data.long_term_consequences, data.principles,
        data.final_decision, data.lessons_learned, data.date, data.id);
  });

  ipcMain.handle('decisions-delete', (event, id: number) => {
    return db.prepare('DELETE FROM decisions WHERE id = ?').run(id);
  });

  // Settings
  ipcMain.handle('settings-get', () => {
    return db.prepare('SELECT * FROM settings').all();
  });

  ipcMain.handle('settings-set', (event, data: { key: string; value: string }) => {
    return db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(data.key, data.value);
  });

  ipcMain.handle('ai-key-set', (_event, key: string) => {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error('Secure credential storage is unavailable on this device.');
    }
    const encrypted = safeStorage.encryptString(key).toString('base64');
    return db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
      .run('aiApiKeyEncrypted', encrypted);
  });

  ipcMain.handle('ai-key-get', () => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('aiApiKeyEncrypted') as { value: string } | undefined;
    if (!row || !safeStorage.isEncryptionAvailable()) return '';
    try {
      return safeStorage.decryptString(Buffer.from(row.value, 'base64'));
    } catch {
      return '';
    }
  });

  ipcMain.handle('ai-chat', async (_event, prompt: string) => {
    const setting = (key: string, fallback: string) => {
      const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
      if (!row) return fallback;
      try { return String(JSON.parse(row.value)); } catch { return row.value; }
    };
    const provider = setting('aiProvider', 'openai');
    const keyRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('aiApiKeyEncrypted') as { value: string } | undefined;
    let apiKey = '';
    if (keyRow && safeStorage.isEncryptionAvailable()) {
      try { apiKey = safeStorage.decryptString(Buffer.from(keyRow.value, 'base64')); } catch { /* Ask the user to re-enter an unreadable key. */ }
    }
    if (provider !== 'local' && !apiKey) {
      return 'No message was sent. Configure an AI provider and securely save its API key in Settings first.';
    }

    try {
      if (provider === 'local') {
        const response = await fetch('http://127.0.0.1:11434/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'llama3.2', stream: false, messages: [{ role: 'user', content: prompt }] }),
        });
        const result = await response.json() as { message?: { content?: string }; error?: string };
        if (!response.ok) return result.error || `Local AI returned HTTP ${response.status}.`;
        return result.message?.content || 'The local AI returned an empty response.';
      }

      if (provider === 'anthropic') {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({ model: 'claude-3-5-haiku-latest', max_tokens: 1200, messages: [{ role: 'user', content: prompt }] }),
        });
        const result = await response.json() as { content?: { text?: string }[]; error?: { message?: string } };
        if (!response.ok) return result.error?.message || `AI provider returned HTTP ${response.status}.`;
        return result.content?.map((part) => part.text || '').join('') || 'The AI provider returned an empty response.';
      }

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }] }),
      });
      const result = await response.json() as { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
      if (!response.ok) return result.error?.message || `AI provider returned HTTP ${response.status}.`;
      return result.choices?.[0]?.message?.content || 'The AI provider returned an empty response.';
    } catch (error) {
      return `The AI request failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  });

  const backupTables = [
    'principles', 'tasks', 'goals', 'timetable', 'knowledge', 'innovations',
    'finances', 'projects', 'journal', 'quotes', 'decisions', 'settings', 'ai_messages',
  ] as const;

  ipcMain.handle('data-export', () => ({
    format: 'AU-WAY-Ne backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: Object.fromEntries(backupTables.map((table) => [table, db.prepare(`SELECT * FROM ${table}`).all()])),
  }));

  ipcMain.handle('database-backup', async () => {
    const choice = await dialog.showSaveDialog({
      title: 'Back up AU-WAY-Ne data',
      defaultPath: path.join(process.env.USERPROFILE || app.getPath('documents'), `AU-WAY-Ne-backup-${new Date().toISOString().slice(0, 10)}.json`),
      filters: [{ name: 'JSON backup', extensions: ['json'] }],
    });
    if (choice.canceled || !choice.filePath) return false;
    const backup = {
      format: 'AU-WAY-Ne backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: Object.fromEntries(backupTables.map((table) => [table, db.prepare(`SELECT * FROM ${table}`).all()])),
    };
    await writeFile(choice.filePath, JSON.stringify(backup, null, 2), 'utf8');
    return true;
  });

  ipcMain.handle('database-restore', async () => {
    const choice = await dialog.showOpenDialog({
      title: 'Restore AU-WAY-Ne backup',
      properties: ['openFile'],
      filters: [{ name: 'AU-WAY-Ne JSON backup', extensions: ['json'] }],
    });
    if (choice.canceled || !choice.filePaths[0]) return false;
    const confirmation = await dialog.showMessageBox({
      type: 'warning',
      buttons: ['Cancel', 'Restore'],
      defaultId: 0,
      cancelId: 0,
      title: 'Replace local data?',
      message: 'Restoring this backup will replace the data currently stored in AU-WAY-Ne.',
    });
    if (confirmation.response !== 1) return false;
    const backup = JSON.parse(await readFile(choice.filePaths[0], 'utf8')) as { format?: string; version?: number; data?: Record<string, unknown> };
    if (backup.format !== 'AU-WAY-Ne backup' || backup.version !== 1 || !backup.data) {
      throw new Error('This file is not a supported AU-WAY-Ne backup.');
    }

    const columns: Record<(typeof backupTables)[number], string[]> = {
      principles: ['id', 'title', 'description', 'category', 'created_at', 'updated_at'],
      tasks: ['id', 'title', 'description', 'category', 'priority', 'status', 'deadline', 'is_top_priority', 'created_at', 'completed_at', 'date'],
      goals: ['id', 'title', 'description', 'period', 'deadline', 'progress', 'milestones', 'created_at'],
      timetable: ['id', 'title', 'description', 'category', 'priority', 'date', 'start_time', 'end_time', 'is_recurring', 'reminder_minutes', 'completed', 'created_at'],
      knowledge: ['id', 'title', 'content', 'type', 'tags', 'source', 'created_at', 'updated_at'],
      innovations: ['id', 'title', 'description', 'problem', 'solution', 'impact', 'resources', 'estimated_cost', 'stage', 'progress', 'notes', 'created_at', 'updated_at'],
      finances: ['id', 'type', 'amount', 'category', 'description', 'date', 'currency', 'created_at'],
      projects: ['id', 'title', 'description', 'objectives', 'start_date', 'end_date', 'milestones', 'budget', 'progress', 'notes', 'status', 'created_at', 'updated_at'],
      journal: ['id', 'title', 'content', 'date', 'mood', 'reflections', 'created_at'],
      quotes: ['id', 'text', 'author', 'category', 'explanation', 'action', 'reflection', 'is_favorite', 'created_at'],
      decisions: ['id', 'description', 'options', 'advantages', 'disadvantages', 'risks', 'financial_implications', 'long_term_consequences', 'principles', 'final_decision', 'lessons_learned', 'date', 'created_at'],
      settings: ['key', 'value'],
      ai_messages: ['id', 'role', 'content', 'timestamp'],
    };
    const transaction = db.transaction(() => {
      for (const table of backupTables) {
        const rows = backup.data?.[table];
        if (!Array.isArray(rows)) throw new Error(`Backup is missing the ${table} collection.`);
        db.prepare(`DELETE FROM ${table}`).run();
        for (const value of rows) {
          if (!value || typeof value !== 'object') continue;
          const row = value as Record<string, unknown>;
          const keys = columns[table].filter((column) => column in row);
          if (!keys.length) continue;
          const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`;
          db.prepare(sql).run(...keys.map((key) => row[key]));
        }
      }
    });
    transaction();
    return true;
  });

  // Stats
  ipcMain.handle('stats-get', () => {
    const today = new Date().toISOString().split('T')[0];
    const tasks = db.prepare('SELECT * FROM tasks WHERE date = ?').all(today);
    const completed = tasks.filter((t: any) => t.status === 'completed').length;
    const total = tasks.length;
    const projects = db.prepare("SELECT COUNT(*) as count FROM projects WHERE status = 'active'").get();
    const finances = db.prepare("SELECT * FROM finances WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now')").all();
    const income = finances.filter((f: any) => f.type === 'income').reduce((s: number, f: any) => s + f.amount, 0);
    const expense = finances.filter((f: any) => f.type === 'expense').reduce((s: number, f: any) => s + f.amount, 0);

    return {
      tasksCompleted: completed,
      tasksTotal: total,
      tasksPercentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      activeProjects: (projects as any).count,
      monthlyIncome: income,
      monthlyExpense: expense,
      monthlyBalance: income - expense,
    };
  });
}
