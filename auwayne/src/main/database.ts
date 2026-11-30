import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';

let db: Database.Database;

export function initDatabase() {
  const dbPath = path.join(app.getPath('userData'), 'auwayne.db');
  db = new Database(dbPath);
  
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS principles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT DEFAULT 'general',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      priority TEXT DEFAULT 'medium',
      status TEXT DEFAULT 'todo',
      deadline DATETIME,
      is_top_priority INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      date TEXT
    );

    CREATE TABLE IF NOT EXISTS goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      period TEXT,
      deadline DATETIME,
      progress REAL DEFAULT 0,
      milestones TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS timetable (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT,
      priority TEXT DEFAULT 'medium',
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      is_recurring INTEGER DEFAULT 0,
      reminder_minutes INTEGER DEFAULT 0,
      completed INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS knowledge (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT,
      type TEXT DEFAULT 'note',
      tags TEXT DEFAULT '[]',
      source TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS innovations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      problem TEXT,
      solution TEXT,
      impact TEXT,
      resources TEXT,
      estimated_cost REAL,
      stage TEXT DEFAULT 'idea',
      progress REAL DEFAULT 0,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS finances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT,
      description TEXT,
      date TEXT NOT NULL,
      currency TEXT DEFAULT 'MWK',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      objectives TEXT,
      start_date TEXT,
      end_date TEXT,
      milestones TEXT DEFAULT '[]',
      budget REAL,
      progress REAL DEFAULT 0,
      notes TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS journal (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      content TEXT NOT NULL,
      date TEXT NOT NULL,
      mood TEXT,
      reflections TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      author TEXT,
      category TEXT,
      explanation TEXT,
      action TEXT,
      reflection TEXT,
      is_favorite INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS decisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      description TEXT NOT NULL,
      options TEXT DEFAULT '[]',
      advantages TEXT,
      disadvantages TEXT,
      risks TEXT,
      financial_implications TEXT,
      long_term_consequences TEXT,
      principles TEXT,
      final_decision TEXT,
      lessons_learned TEXT,
      date TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS ai_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp TEXT NOT NULL
    );
  `);

  const journalColumns = db.prepare('PRAGMA table_info(journal)').all() as { name: string }[];
  if (!journalColumns.some((column) => column.name === 'title')) {
    db.exec('ALTER TABLE journal ADD COLUMN title TEXT');
  }

  // Insert default principles if empty
  const count = db.prepare('SELECT COUNT(*) as count FROM principles').get() as { count: number };
  if (count.count === 0) {
    const insert = db.prepare('INSERT INTO principles (title, description, category) VALUES (?, ?, ?)');
    const principles = [
      ['Knowledge before assumptions', 'Seek facts and evidence before forming conclusions.', 'wisdom'],
      ['Integrity before popularity', 'Do what is right even when it is difficult or unpopular.', 'character'],
      ['Discipline before temporary motivation', 'Consistent action matters more than fleeting enthusiasm.', 'discipline'],
      ['Long-term thinking before short-term gratification', 'Choose lasting value over immediate pleasure.', 'wisdom'],
      ['Learn from mistakes', 'Every error is an opportunity to grow wiser.', 'growth'],
      ['Respect people regardless of position', 'True character is shown in how we treat everyone.', 'character'],
      ['Never confuse wealth with intelligence', 'Money does not equal wisdom or capability.', 'wisdom'],
      ['Never stop questioning and learning', 'Curiosity is the engine of progress.', 'growth'],
      ['Think independently but remain open to correction', 'Form your own views but be willing to change them.', 'wisdom'],
      ['Be financially responsible', 'Manage resources wisely and plan for the future.', 'finance'],
      ['Value time', 'Time is the most precious resource — spend it wisely.', 'discipline'],
      ['Never allow pride to prevent learning', 'Humility opens doors that arrogance closes.', 'character'],
      ['Listen carefully and speak purposefully', 'Understanding comes before expression.', 'wisdom'],
      ['Build solutions rather than merely complaining', 'Be a creator, not just a critic.', 'innovation'],
      ['Make decisions using evidence and sound reasoning', 'Let logic and data guide your choices.', 'wisdom'],
      ['Remain humble when successful', 'Success is a responsibility, not a reason for arrogance.', 'character'],
      ['Accept responsibility for personal decisions', 'Own your choices and their consequences.', 'character'],
      ['Understand before judging', 'Seek to comprehend fully before forming opinions.', 'wisdom'],
      ['Prioritise meaningful achievements over recognition', 'Substance matters more than applause.', 'character'],
      ['Let actions demonstrate character', 'What you do speaks louder than what you say.', 'character'],
    ];
    const insertMany = db.transaction((rows: [string, string, string][]) => {
      for (const row of rows) {
        insert.run(row[0], row[1], row[2]);
      }
    });
    insertMany(principles);
  }

  // Default settings
  const setSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  setSetting.run('currency', 'MWK');
  setSetting.run('backgroundImage', 'default');
  setSetting.run('accentColor', '#C6A15B');
}

export function getDatabase() {
  return db;
}
