"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/main/main.ts
var import_electron4 = require("electron");
var import_path3 = __toESM(require("path"));

// src/main/database.ts
var import_better_sqlite3 = __toESM(require("better-sqlite3"));
var import_path = __toESM(require("path"));
var import_electron = require("electron");
var db;
function initDatabase() {
  const dbPath = import_path.default.join(import_electron.app.getPath("userData"), "auwayne.db");
  db = new import_better_sqlite3.default(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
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
  const journalColumns = db.prepare("PRAGMA table_info(journal)").all();
  if (!journalColumns.some((column) => column.name === "title")) {
    db.exec("ALTER TABLE journal ADD COLUMN title TEXT");
  }
  const count = db.prepare("SELECT COUNT(*) as count FROM principles").get();
  if (count.count === 0) {
    const insert = db.prepare("INSERT INTO principles (title, description, category) VALUES (?, ?, ?)");
    const principles = [
      ["Knowledge before assumptions", "Seek facts and evidence before forming conclusions.", "wisdom"],
      ["Integrity before popularity", "Do what is right even when it is difficult or unpopular.", "character"],
      ["Discipline before temporary motivation", "Consistent action matters more than fleeting enthusiasm.", "discipline"],
      ["Long-term thinking before short-term gratification", "Choose lasting value over immediate pleasure.", "wisdom"],
      ["Learn from mistakes", "Every error is an opportunity to grow wiser.", "growth"],
      ["Respect people regardless of position", "True character is shown in how we treat everyone.", "character"],
      ["Never confuse wealth with intelligence", "Money does not equal wisdom or capability.", "wisdom"],
      ["Never stop questioning and learning", "Curiosity is the engine of progress.", "growth"],
      ["Think independently but remain open to correction", "Form your own views but be willing to change them.", "wisdom"],
      ["Be financially responsible", "Manage resources wisely and plan for the future.", "finance"],
      ["Value time", "Time is the most precious resource \u2014 spend it wisely.", "discipline"],
      ["Never allow pride to prevent learning", "Humility opens doors that arrogance closes.", "character"],
      ["Listen carefully and speak purposefully", "Understanding comes before expression.", "wisdom"],
      ["Build solutions rather than merely complaining", "Be a creator, not just a critic.", "innovation"],
      ["Make decisions using evidence and sound reasoning", "Let logic and data guide your choices.", "wisdom"],
      ["Remain humble when successful", "Success is a responsibility, not a reason for arrogance.", "character"],
      ["Accept responsibility for personal decisions", "Own your choices and their consequences.", "character"],
      ["Understand before judging", "Seek to comprehend fully before forming opinions.", "wisdom"],
      ["Prioritise meaningful achievements over recognition", "Substance matters more than applause.", "character"],
      ["Let actions demonstrate character", "What you do speaks louder than what you say.", "character"]
    ];
    const insertMany = db.transaction((rows) => {
      for (const row of rows) {
        insert.run(row[0], row[1], row[2]);
      }
    });
    insertMany(principles);
  }
  const setSetting = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
  setSetting.run("currency", "MWK");
  setSetting.run("backgroundImage", "default");
  setSetting.run("accentColor", "#C6A15B");
}
function getDatabase() {
  return db;
}

// src/main/ipc-handlers.ts
var import_electron2 = require("electron");
var import_promises = require("fs/promises");
var import_path2 = __toESM(require("path"));
function setupIpcHandlers() {
  const db2 = getDatabase();
  import_electron2.ipcMain.handle("principles-get", () => {
    return db2.prepare("SELECT * FROM principles ORDER BY id").all();
  });
  import_electron2.ipcMain.handle("principles-create", (event, data) => {
    const stmt = db2.prepare("INSERT INTO principles (title, description, category) VALUES (?, ?, ?)");
    return stmt.run(data.title, data.description, data.category);
  });
  import_electron2.ipcMain.handle("principles-update", (event, data) => {
    const stmt = db2.prepare("UPDATE principles SET title = ?, description = ?, category = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?");
    return stmt.run(data.title, data.description, data.category, data.id);
  });
  import_electron2.ipcMain.handle("principles-delete", (event, id) => {
    const stmt = db2.prepare("DELETE FROM principles WHERE id = ?");
    return stmt.run(id);
  });
  import_electron2.ipcMain.handle("tasks-get", (event, date) => {
    if (date) {
      return db2.prepare("SELECT * FROM tasks WHERE date = ? ORDER BY priority DESC, id").all(date);
    }
    return db2.prepare("SELECT * FROM tasks ORDER BY date DESC, priority DESC, id").all();
  });
  import_electron2.ipcMain.handle("tasks-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO tasks (title, description, category, priority, status, deadline, is_top_priority, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    return stmt.run(data.title, data.description, data.category, data.priority, data.status, data.deadline, data.is_top_priority, data.date);
  });
  import_electron2.ipcMain.handle("tasks-update", (event, data) => {
    const stmt = db2.prepare(
      "UPDATE tasks SET title = ?, description = ?, category = ?, priority = ?, status = ?, deadline = ?, is_top_priority = ?, completed_at = CASE WHEN ? = 'completed' THEN CURRENT_TIMESTAMP ELSE NULL END WHERE id = ?"
    );
    return stmt.run(data.title, data.description, data.category, data.priority, data.status, data.deadline, data.is_top_priority, data.status, data.id);
  });
  import_electron2.ipcMain.handle("tasks-delete", (event, id) => {
    return db2.prepare("DELETE FROM tasks WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("goals-get", () => {
    return db2.prepare("SELECT * FROM goals ORDER BY created_at DESC").all();
  });
  import_electron2.ipcMain.handle("goals-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO goals (title, description, period, deadline, progress, milestones) VALUES (?, ?, ?, ?, ?, ?)"
    );
    return stmt.run(data.title, data.description, data.period, data.deadline, data.progress || 0, JSON.stringify(data.milestones || []));
  });
  import_electron2.ipcMain.handle("goals-update", (event, data) => {
    const stmt = db2.prepare(
      "UPDATE goals SET title = ?, description = ?, period = ?, deadline = ?, progress = ?, milestones = ? WHERE id = ?"
    );
    return stmt.run(data.title, data.description, data.period, data.deadline, data.progress, JSON.stringify(data.milestones || []), data.id);
  });
  import_electron2.ipcMain.handle("goals-delete", (event, id) => {
    return db2.prepare("DELETE FROM goals WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("timetable-get", (event, date) => {
    if (date) {
      return db2.prepare("SELECT * FROM timetable WHERE date = ? ORDER BY start_time").all(date);
    }
    return db2.prepare("SELECT * FROM timetable ORDER BY date, start_time").all();
  });
  import_electron2.ipcMain.handle("timetable-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO timetable (title, description, category, priority, date, start_time, end_time, is_recurring, reminder_minutes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    return stmt.run(data.title, data.description, data.category, data.priority, data.date, data.start_time, data.end_time, data.is_recurring, data.reminder_minutes);
  });
  import_electron2.ipcMain.handle("timetable-update", (event, data) => {
    const stmt = db2.prepare(
      "UPDATE timetable SET title = ?, description = ?, category = ?, priority = ?, date = ?, start_time = ?, end_time = ?, is_recurring = ?, reminder_minutes = ?, completed = ? WHERE id = ?"
    );
    return stmt.run(data.title, data.description, data.category, data.priority, data.date, data.start_time, data.end_time, data.is_recurring, data.reminder_minutes, data.completed, data.id);
  });
  import_electron2.ipcMain.handle("timetable-delete", (event, id) => {
    return db2.prepare("DELETE FROM timetable WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("knowledge-get", () => {
    return db2.prepare("SELECT * FROM knowledge ORDER BY created_at DESC").all();
  });
  import_electron2.ipcMain.handle("knowledge-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO knowledge (title, content, type, tags, source) VALUES (?, ?, ?, ?, ?)"
    );
    return stmt.run(data.title, data.content, data.type, JSON.stringify(data.tags || []), data.source);
  });
  import_electron2.ipcMain.handle("knowledge-update", (event, data) => {
    const stmt = db2.prepare(
      "UPDATE knowledge SET title = ?, content = ?, type = ?, tags = ?, source = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    );
    return stmt.run(data.title, data.content, data.type, JSON.stringify(data.tags || []), data.source, data.id);
  });
  import_electron2.ipcMain.handle("knowledge-delete", (event, id) => {
    return db2.prepare("DELETE FROM knowledge WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("innovations-get", () => {
    return db2.prepare("SELECT * FROM innovations ORDER BY created_at DESC").all();
  });
  import_electron2.ipcMain.handle("innovations-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO innovations (title, description, problem, solution, impact, resources, estimated_cost, stage, progress, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    return stmt.run(data.title, data.description, data.problem, data.solution, data.impact, data.resources, data.estimated_cost, data.stage, data.progress, data.notes);
  });
  import_electron2.ipcMain.handle("innovations-update", (event, data) => {
    const stmt = db2.prepare(
      "UPDATE innovations SET title = ?, description = ?, problem = ?, solution = ?, impact = ?, resources = ?, estimated_cost = ?, stage = ?, progress = ?, notes = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    );
    return stmt.run(data.title, data.description, data.problem, data.solution, data.impact, data.resources, data.estimated_cost, data.stage, data.progress, data.notes, data.id);
  });
  import_electron2.ipcMain.handle("innovations-delete", (event, id) => {
    return db2.prepare("DELETE FROM innovations WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("finances-get", (event, month) => {
    if (month) {
      return db2.prepare('SELECT * FROM finances WHERE strftime("%Y-%m", date) = ? ORDER BY date DESC').all(month);
    }
    return db2.prepare("SELECT * FROM finances ORDER BY date DESC").all();
  });
  import_electron2.ipcMain.handle("finances-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO finances (type, amount, category, description, date, currency) VALUES (?, ?, ?, ?, ?, ?)"
    );
    return stmt.run(data.type, data.amount, data.category, data.description, data.date, data.currency || "MWK");
  });
  import_electron2.ipcMain.handle("finances-delete", (event, id) => {
    return db2.prepare("DELETE FROM finances WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("projects-get", () => {
    return db2.prepare("SELECT * FROM projects ORDER BY created_at DESC").all();
  });
  import_electron2.ipcMain.handle("projects-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO projects (title, description, objectives, start_date, end_date, milestones, budget, progress, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    return stmt.run(data.title, data.description, data.objectives, data.start_date, data.end_date, JSON.stringify(data.milestones || []), data.budget, data.progress || 0, data.notes, data.status || "active");
  });
  import_electron2.ipcMain.handle("projects-update", (event, data) => {
    const stmt = db2.prepare(
      "UPDATE projects SET title = ?, description = ?, objectives = ?, start_date = ?, end_date = ?, milestones = ?, budget = ?, progress = ?, notes = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    );
    return stmt.run(data.title, data.description, data.objectives, data.start_date, data.end_date, JSON.stringify(data.milestones || []), data.budget, data.progress, data.notes, data.status, data.id);
  });
  import_electron2.ipcMain.handle("projects-delete", (event, id) => {
    return db2.prepare("DELETE FROM projects WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("journal-get", (event, date) => {
    if (date) {
      return db2.prepare("SELECT * FROM journal WHERE date = ?").all(date);
    }
    return db2.prepare("SELECT * FROM journal ORDER BY date DESC").all();
  });
  import_electron2.ipcMain.handle("journal-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO journal (title, content, date, mood, reflections) VALUES (?, ?, ?, ?, ?)"
    );
    return stmt.run(data.title, data.content, data.date, data.mood, data.reflections);
  });
  import_electron2.ipcMain.handle("journal-update", (event, data) => {
    const stmt = db2.prepare(
      "UPDATE journal SET title = ?, content = ?, date = ?, mood = ?, reflections = ? WHERE id = ?"
    );
    return stmt.run(data.title, data.content, data.date, data.mood, data.reflections, data.id);
  });
  import_electron2.ipcMain.handle("journal-delete", (event, id) => {
    return db2.prepare("DELETE FROM journal WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("quotes-get", (event, favorite) => {
    if (favorite) {
      return db2.prepare("SELECT * FROM quotes WHERE is_favorite = 1 ORDER BY created_at DESC").all();
    }
    return db2.prepare("SELECT * FROM quotes ORDER BY created_at DESC").all();
  });
  import_electron2.ipcMain.handle("quotes-create", (event, data) => {
    const stmt = db2.prepare(
      "INSERT INTO quotes (text, author, category, explanation, action, reflection, is_favorite) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    return stmt.run(data.text, data.author, data.category, data.explanation, data.action, data.reflection, data.is_favorite || 0);
  });
  import_electron2.ipcMain.handle("quotes-toggle-favorite", (event, id) => {
    return db2.prepare("UPDATE quotes SET is_favorite = NOT is_favorite WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("quotes-update", (event, data) => {
    return db2.prepare("UPDATE quotes SET text = ?, author = ?, category = ?, explanation = ?, action = ?, reflection = ? WHERE id = ?").run(data.text, data.author, data.category, data.explanation, data.action, data.reflection, data.id);
  });
  import_electron2.ipcMain.handle("quotes-delete", (event, id) => {
    return db2.prepare("DELETE FROM quotes WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("ai-messages-get", () => {
    return db2.prepare("SELECT * FROM ai_messages ORDER BY id").all();
  });
  import_electron2.ipcMain.handle("ai-messages-create", (event, data) => {
    return db2.prepare("INSERT INTO ai_messages (role, content, timestamp) VALUES (?, ?, ?)").run(data.role, data.content, data.timestamp);
  });
  import_electron2.ipcMain.handle("decisions-get", () => {
    return db2.prepare("SELECT * FROM decisions ORDER BY created_at DESC").all();
  });
  import_electron2.ipcMain.handle("decisions-create", (event, data) => {
    return db2.prepare(`INSERT INTO decisions
      (description, options, advantages, disadvantages, risks, financial_implications,
       long_term_consequences, principles, final_decision, lessons_learned, date)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      data.description,
      JSON.stringify(data.options || []),
      data.advantages,
      data.disadvantages,
      data.risks,
      data.financial_implications,
      data.long_term_consequences,
      data.principles,
      data.final_decision,
      data.lessons_learned,
      data.date
    );
  });
  import_electron2.ipcMain.handle("decisions-update", (event, data) => {
    return db2.prepare(`UPDATE decisions SET description = ?, options = ?, advantages = ?,
      disadvantages = ?, risks = ?, financial_implications = ?, long_term_consequences = ?,
      principles = ?, final_decision = ?, lessons_learned = ?, date = ? WHERE id = ?`).run(
      data.description,
      JSON.stringify(data.options || []),
      data.advantages,
      data.disadvantages,
      data.risks,
      data.financial_implications,
      data.long_term_consequences,
      data.principles,
      data.final_decision,
      data.lessons_learned,
      data.date,
      data.id
    );
  });
  import_electron2.ipcMain.handle("decisions-delete", (event, id) => {
    return db2.prepare("DELETE FROM decisions WHERE id = ?").run(id);
  });
  import_electron2.ipcMain.handle("settings-get", () => {
    return db2.prepare("SELECT * FROM settings").all();
  });
  import_electron2.ipcMain.handle("settings-set", (event, data) => {
    return db2.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(data.key, data.value);
  });
  import_electron2.ipcMain.handle("ai-key-set", (_event, key) => {
    if (!import_electron2.safeStorage.isEncryptionAvailable()) {
      throw new Error("Secure credential storage is unavailable on this device.");
    }
    const encrypted = import_electron2.safeStorage.encryptString(key).toString("base64");
    return db2.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run("aiApiKeyEncrypted", encrypted);
  });
  import_electron2.ipcMain.handle("ai-key-get", () => {
    const row = db2.prepare("SELECT value FROM settings WHERE key = ?").get("aiApiKeyEncrypted");
    if (!row || !import_electron2.safeStorage.isEncryptionAvailable())
      return "";
    try {
      return import_electron2.safeStorage.decryptString(Buffer.from(row.value, "base64"));
    } catch {
      return "";
    }
  });
  import_electron2.ipcMain.handle("ai-chat", async (_event, prompt) => {
    const setting = (key, fallback) => {
      const row = db2.prepare("SELECT value FROM settings WHERE key = ?").get(key);
      if (!row)
        return fallback;
      try {
        return String(JSON.parse(row.value));
      } catch {
        return row.value;
      }
    };
    const provider = setting("aiProvider", "openai");
    const keyRow = db2.prepare("SELECT value FROM settings WHERE key = ?").get("aiApiKeyEncrypted");
    let apiKey = "";
    if (keyRow && import_electron2.safeStorage.isEncryptionAvailable()) {
      try {
        apiKey = import_electron2.safeStorage.decryptString(Buffer.from(keyRow.value, "base64"));
      } catch {
      }
    }
    if (provider !== "local" && !apiKey) {
      return "No message was sent. Configure an AI provider and securely save its API key in Settings first.";
    }
    try {
      if (provider === "local") {
        const response2 = await fetch("http://127.0.0.1:11434/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model: "llama3.2", stream: false, messages: [{ role: "user", content: prompt }] })
        });
        const result2 = await response2.json();
        if (!response2.ok)
          return result2.error || `Local AI returned HTTP ${response2.status}.`;
        return result2.message?.content || "The local AI returned an empty response.";
      }
      if (provider === "anthropic") {
        const response2 = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({ model: "claude-3-5-haiku-latest", max_tokens: 1200, messages: [{ role: "user", content: prompt }] })
        });
        const result2 = await response2.json();
        if (!response2.ok)
          return result2.error?.message || `AI provider returned HTTP ${response2.status}.`;
        return result2.content?.map((part) => part.text || "").join("") || "The AI provider returned an empty response.";
      }
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "user", content: prompt }] })
      });
      const result = await response.json();
      if (!response.ok)
        return result.error?.message || `AI provider returned HTTP ${response.status}.`;
      return result.choices?.[0]?.message?.content || "The AI provider returned an empty response.";
    } catch (error) {
      return `The AI request failed: ${error instanceof Error ? error.message : String(error)}`;
    }
  });
  const backupTables = [
    "principles",
    "tasks",
    "goals",
    "timetable",
    "knowledge",
    "innovations",
    "finances",
    "projects",
    "journal",
    "quotes",
    "decisions",
    "settings",
    "ai_messages"
  ];
  import_electron2.ipcMain.handle("data-export", () => ({
    format: "AU-WAY-Ne backup",
    version: 1,
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    data: Object.fromEntries(backupTables.map((table) => [table, db2.prepare(`SELECT * FROM ${table}`).all()]))
  }));
  import_electron2.ipcMain.handle("database-backup", async () => {
    const choice = await import_electron2.dialog.showSaveDialog({
      title: "Back up AU-WAY-Ne data",
      defaultPath: import_path2.default.join(process.env.USERPROFILE || import_electron2.app.getPath("documents"), `AU-WAY-Ne-backup-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`),
      filters: [{ name: "JSON backup", extensions: ["json"] }]
    });
    if (choice.canceled || !choice.filePath)
      return false;
    const backup = {
      format: "AU-WAY-Ne backup",
      version: 1,
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      data: Object.fromEntries(backupTables.map((table) => [table, db2.prepare(`SELECT * FROM ${table}`).all()]))
    };
    await (0, import_promises.writeFile)(choice.filePath, JSON.stringify(backup, null, 2), "utf8");
    return true;
  });
  import_electron2.ipcMain.handle("database-restore", async () => {
    const choice = await import_electron2.dialog.showOpenDialog({
      title: "Restore AU-WAY-Ne backup",
      properties: ["openFile"],
      filters: [{ name: "AU-WAY-Ne JSON backup", extensions: ["json"] }]
    });
    if (choice.canceled || !choice.filePaths[0])
      return false;
    const confirmation = await import_electron2.dialog.showMessageBox({
      type: "warning",
      buttons: ["Cancel", "Restore"],
      defaultId: 0,
      cancelId: 0,
      title: "Replace local data?",
      message: "Restoring this backup will replace the data currently stored in AU-WAY-Ne."
    });
    if (confirmation.response !== 1)
      return false;
    const backup = JSON.parse(await (0, import_promises.readFile)(choice.filePaths[0], "utf8"));
    if (backup.format !== "AU-WAY-Ne backup" || backup.version !== 1 || !backup.data) {
      throw new Error("This file is not a supported AU-WAY-Ne backup.");
    }
    const columns = {
      principles: ["id", "title", "description", "category", "created_at", "updated_at"],
      tasks: ["id", "title", "description", "category", "priority", "status", "deadline", "is_top_priority", "created_at", "completed_at", "date"],
      goals: ["id", "title", "description", "period", "deadline", "progress", "milestones", "created_at"],
      timetable: ["id", "title", "description", "category", "priority", "date", "start_time", "end_time", "is_recurring", "reminder_minutes", "completed", "created_at"],
      knowledge: ["id", "title", "content", "type", "tags", "source", "created_at", "updated_at"],
      innovations: ["id", "title", "description", "problem", "solution", "impact", "resources", "estimated_cost", "stage", "progress", "notes", "created_at", "updated_at"],
      finances: ["id", "type", "amount", "category", "description", "date", "currency", "created_at"],
      projects: ["id", "title", "description", "objectives", "start_date", "end_date", "milestones", "budget", "progress", "notes", "status", "created_at", "updated_at"],
      journal: ["id", "title", "content", "date", "mood", "reflections", "created_at"],
      quotes: ["id", "text", "author", "category", "explanation", "action", "reflection", "is_favorite", "created_at"],
      decisions: ["id", "description", "options", "advantages", "disadvantages", "risks", "financial_implications", "long_term_consequences", "principles", "final_decision", "lessons_learned", "date", "created_at"],
      settings: ["key", "value"],
      ai_messages: ["id", "role", "content", "timestamp"]
    };
    const transaction = db2.transaction(() => {
      for (const table of backupTables) {
        const rows = backup.data?.[table];
        if (!Array.isArray(rows))
          throw new Error(`Backup is missing the ${table} collection.`);
        db2.prepare(`DELETE FROM ${table}`).run();
        for (const value of rows) {
          if (!value || typeof value !== "object")
            continue;
          const row = value;
          const keys = columns[table].filter((column) => column in row);
          if (!keys.length)
            continue;
          const sql = `INSERT INTO ${table} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`;
          db2.prepare(sql).run(...keys.map((key) => row[key]));
        }
      }
    });
    transaction();
    return true;
  });
  import_electron2.ipcMain.handle("stats-get", () => {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const tasks = db2.prepare("SELECT * FROM tasks WHERE date = ?").all(today);
    const completed = tasks.filter((t) => t.status === "completed").length;
    const total = tasks.length;
    const projects = db2.prepare("SELECT COUNT(*) as count FROM projects WHERE status = 'active'").get();
    const finances = db2.prepare("SELECT * FROM finances WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now')").all();
    const income = finances.filter((f) => f.type === "income").reduce((s, f) => s + f.amount, 0);
    const expense = finances.filter((f) => f.type === "expense").reduce((s, f) => s + f.amount, 0);
    return {
      tasksCompleted: completed,
      tasksTotal: total,
      tasksPercentage: total > 0 ? Math.round(completed / total * 100) : 0,
      activeProjects: projects.count,
      monthlyIncome: income,
      monthlyExpense: expense,
      monthlyBalance: income - expense
    };
  });
}

// src/main/reminders.ts
var import_electron3 = require("electron");
function localDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function startReminderNotifications() {
  if (!import_electron3.Notification.isSupported())
    return;
  const db2 = getDatabase();
  const wasShown = db2.prepare("SELECT 1 FROM settings WHERE key = ?");
  const markShown = db2.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
  const checkReminders = () => {
    try {
      const setting = db2.prepare("SELECT value FROM settings WHERE key = ?").get("notifications");
      if (setting) {
        try {
          if (JSON.parse(setting.value) === false)
            return;
        } catch {
          if (setting.value === "false")
            return;
        }
      }
      const now = /* @__PURE__ */ new Date();
      const today = localDate(now);
      const activities = db2.prepare(`SELECT id, title, date, start_time, reminder_minutes FROM timetable
        WHERE date >= ? AND reminder_minutes > 0 AND completed = 0`).all(today);
      for (const activity of activities) {
        const startsAt = /* @__PURE__ */ new Date(`${activity.date}T${activity.start_time}:00`);
        const alertAt = new Date(startsAt.getTime() - activity.reminder_minutes * 6e4);
        const key = `reminder:activity:${activity.id}:${activity.date}:${activity.start_time}`;
        if (now < alertAt || now >= new Date(startsAt.getTime() + 5 * 6e4) || wasShown.get(key))
          continue;
        new import_electron3.Notification({
          title: "AU-WAY-Ne \xB7 Upcoming activity",
          body: `${activity.title} starts at ${activity.start_time}.`,
          silent: true
        }).show();
        markShown.run(key, now.toISOString());
      }
      const tasks = db2.prepare(`SELECT id, title, deadline FROM tasks
        WHERE deadline IS NOT NULL AND deadline != '' AND status != 'completed'`).all();
      for (const task of tasks) {
        const deadline = new Date(task.deadline);
        if (Number.isNaN(deadline.getTime()))
          continue;
        const key = `reminder:task:${task.id}:${task.deadline}`;
        const alertAt = new Date(deadline.getTime() - 15 * 6e4);
        if (now < alertAt || now >= new Date(deadline.getTime() + 5 * 6e4) || wasShown.get(key))
          continue;
        new import_electron3.Notification({
          title: "AU-WAY-Ne \xB7 Task deadline",
          body: `${task.title} is due soon.`,
          silent: true
        }).show();
        markShown.run(key, now.toISOString());
      }
    } catch (error) {
      console.error("Unable to check AU-WAY-Ne reminders:", error);
    }
  };
  checkReminders();
  setInterval(checkReminders, 3e4);
}

// src/main/main.ts
var mainWindow = null;
function createWindow() {
  mainWindow = new import_electron4.BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 640,
    backgroundColor: "#090A0D",
    webPreferences: {
      preload: import_path3.default.join(__dirname, "../preload/preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    },
    autoHideMenuBar: true,
    title: "AU-WAY-Ne \u2014 The Golden Way to Give Light"
  });
  if (process.env.AUWAYNE_DEV === "1") {
    const loadDevServer = () => {
      if (!mainWindow || mainWindow.isDestroyed())
        return;
      mainWindow.loadURL("http://localhost:5173").catch(() => {
        setTimeout(loadDevServer, 500);
      });
    };
    loadDevServer();
  } else {
    mainWindow.loadFile(import_path3.default.join(__dirname, "../renderer/index.html"));
  }
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (process.env.AUWAYNE_DEV === "1" && url.startsWith("http://localhost:5173"))
      return;
    if (url.startsWith("file://"))
      return;
    event.preventDefault();
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}
import_electron4.app.whenReady().then(() => {
  initDatabase();
  setupIpcHandlers();
  startReminderNotifications();
  createWindow();
  import_electron4.app.on("activate", () => {
    if (import_electron4.BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}).catch((error) => {
  const detail = error instanceof Error ? error.message : String(error);
  import_electron4.dialog.showErrorBox("AU-WAY-Ne could not start", `The local database or application failed to initialize.

${detail}`);
  import_electron4.app.quit();
});
import_electron4.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    import_electron4.app.quit();
  }
});
//# sourceMappingURL=main.js.map
