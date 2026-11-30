import { useSyncExternalStore } from 'react';

type RecordValue = Record<string, any> & { id: number };

type StoreState = {
  principles: RecordValue[];
  goals: RecordValue[];
  tasks: RecordValue[];
  timetable: RecordValue[];
  knowledge: RecordValue[];
  innovations: RecordValue[];
  finances: RecordValue[];
  projects: RecordValue[];
  journalEntries: RecordValue[];
  aiMessages: RecordValue[];
  quotes: RecordValue[];
  decisions: RecordValue[];
  settings: Record<string, any>;
};

const initialState: StoreState = {
  principles: [], goals: [], tasks: [], timetable: [], knowledge: [], innovations: [],
  finances: [], projects: [], journalEntries: [], aiMessages: [], quotes: [], decisions: [],
  settings: { name: '', currency: 'MWK', accentColor: '#C6A15B', backgroundImage: 'default', notifications: true },
};

let state = initialState;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => state;

function publish(patch: Partial<StoreState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function localLoad(key: keyof StoreState): any[] {
  try {
    return JSON.parse(localStorage.getItem(`auwayne-${key}`) || '[]');
  } catch {
    return [];
  }
}

function localSave(key: keyof StoreState, value: unknown) {
  try {
    localStorage.setItem(`auwayne-${key}`, JSON.stringify(value));
  } catch {
    // The Electron database remains the primary store if browser storage is unavailable.
  }
}

function parseJson(value: unknown, fallback: any = []) {
  if (typeof value !== 'string') return value ?? fallback;
  try { return JSON.parse(value); } catch { return fallback; }
}

function normalise(field: keyof StoreState, rows: any[]): RecordValue[] {
  return rows.map((row) => {
    const item = { ...row };
    if (field === 'tasks') {
      item.completed = item.status === 'completed' || Boolean(item.completed);
      item.is_top_priority = Boolean(item.is_top_priority);
    }
    if (field === 'timetable') {
      item.is_recurring = Boolean(item.is_recurring);
      item.completed = Boolean(item.completed);
    }
    if (field === 'knowledge' || field === 'goals' || field === 'projects' || field === 'decisions') {
      const property = field === 'knowledge' ? 'tags' : field === 'decisions' ? 'options' : 'milestones';
      if (item[property] !== undefined) item[property] = parseJson(item[property]);
    }
    if (field === 'quotes') item.is_favorite = Boolean(item.is_favorite);
    return item as RecordValue;
  });
}

async function loadCollection(field: keyof StoreState, method: string) {
  try {
    const api = window.electronAPI;
    const result = api?.[method] ? await api[method]() : localLoad(field);
    const rows = normalise(field, Array.isArray(result) ? result : []);
    publish({ [field]: rows } as Partial<StoreState>);
    if (!api?.[method]) localSave(field, rows);
  } catch (error) {
    console.error(`Unable to load ${field}`, error);
    publish({ [field]: normalise(field, localLoad(field)) } as Partial<StoreState>);
  }
}

async function loadSettings() {
  try {
    const rows = window.electronAPI?.getSettings ? await window.electronAPI.getSettings() : [];
    const settings = { ...initialState.settings };
    if (Array.isArray(rows)) {
      rows.forEach((row: { key: string; value: string }) => {
        if (row.key === 'aiApiKeyEncrypted') return;
        settings[row.key] = parseJson(row.value, row.value);
      });
    }
    publish({ settings });
  } catch (error) {
    console.error('Unable to load settings', error);
  }
}

function refresh(field: keyof StoreState) {
  const methods: Partial<Record<keyof StoreState, string>> = {
    principles: 'getPrinciples', goals: 'getGoals', tasks: 'getTasks', timetable: 'getTimetable',
    knowledge: 'getKnowledge', innovations: 'getInnovations', finances: 'getFinances',
    projects: 'getProjects', journalEntries: 'getJournalEntries', aiMessages: 'getAIMessages',
    quotes: 'getQuotes', decisions: 'getDecisions',
  };
  const method = methods[field];
  if (method) void loadCollection(field, method);
}

function persistList(field: keyof StoreState, items: RecordValue[]) {
  publish({ [field]: items } as Partial<StoreState>);
  localSave(field, items);
}

function createRecord(field: keyof StoreState, method: string, value: Record<string, any>) {
  const items = (state[field] as RecordValue[]) || [];
  const temporary = { ...value, id: Date.now() } as RecordValue;
  persistList(field, [temporary, ...items]);
  const api = window.electronAPI;
  if (api?.[method]) {
    void api[method](value).then(() => refresh(field)).catch((error: unknown) => console.error(`Unable to save ${field}`, error));
  }
}

function updateRecord(field: keyof StoreState, method: string, id: number, value: Record<string, any>) {
  const items = (state[field] as RecordValue[]) || [];
  persistList(field, items.map((item) => item.id === id ? { ...item, ...value, id } : item));
  const api = window.electronAPI;
  if (api?.[method]) {
    void api[method]({ ...value, id }).then(() => refresh(field)).catch((error: unknown) => console.error(`Unable to update ${field}`, error));
  }
}

function deleteRecord(field: keyof StoreState, method: string, id: number) {
  persistList(field, (state[field] as RecordValue[]).filter((item) => item.id !== id));
  const api = window.electronAPI;
  if (api?.[method]) {
    void api[method](id).catch((error: unknown) => console.error(`Unable to delete ${field}`, error));
  }
}

function taskPayload(value: Record<string, any>) {
  const status = value.status || (value.completed ? 'completed' : 'todo');
  return { ...value, status, completed: status === 'completed', is_top_priority: value.is_top_priority ? 1 : 0 };
}

const actions = {
  loadAll: async () => {
    await Promise.all([
      loadCollection('principles', 'getPrinciples'), loadCollection('goals', 'getGoals'),
      loadCollection('tasks', 'getTasks'), loadCollection('timetable', 'getTimetable'),
      loadCollection('knowledge', 'getKnowledge'), loadCollection('innovations', 'getInnovations'),
      loadCollection('finances', 'getFinances'), loadCollection('projects', 'getProjects'),
      loadCollection('journalEntries', 'getJournalEntries'), loadCollection('aiMessages', 'getAIMessages'),
      loadCollection('quotes', 'getQuotes'), loadCollection('decisions', 'getDecisions'), loadSettings(),
    ]);
  },
  loadPrinciples: () => loadCollection('principles', 'getPrinciples'),
  addPrinciple: (value: Record<string, any>) => createRecord('principles', 'createPrinciple', value),
  updatePrinciple: (id: number, value: Record<string, any>) => updateRecord('principles', 'updatePrinciple', id, value),
  deletePrinciple: (id: number) => deleteRecord('principles', 'deletePrinciple', id),
  loadGoals: () => loadCollection('goals', 'getGoals'),
  addGoal: (value: Record<string, any>) => createRecord('goals', 'createGoal', value),
  updateGoal: (id: number, value: Record<string, any>) => updateRecord('goals', 'updateGoal', id, value),
  deleteGoal: (id: number) => deleteRecord('goals', 'deleteGoal', id),
  loadTasks: () => loadCollection('tasks', 'getTasks'),
  addTask: (value: Record<string, any>) => createRecord('tasks', 'createTask', taskPayload(value)),
  updateTask: (id: number, value: Record<string, any>) => updateRecord('tasks', 'updateTask', id, taskPayload(value)),
  deleteTask: (id: number) => deleteRecord('tasks', 'deleteTask', id),
  loadTimetable: () => loadCollection('timetable', 'getTimetable'),
  addTimetableItem: (value: Record<string, any>) => createRecord('timetable', 'createTimetableItem', value),
  updateTimetableItem: (id: number, value: Record<string, any>) => updateRecord('timetable', 'updateTimetableItem', id, value),
  deleteTimetableItem: (id: number) => deleteRecord('timetable', 'deleteTimetableItem', id),
  loadKnowledge: () => loadCollection('knowledge', 'getKnowledge'),
  addKnowledge: (value: Record<string, any>) => createRecord('knowledge', 'createKnowledge', value),
  updateKnowledge: (id: number, value: Record<string, any>) => updateRecord('knowledge', 'updateKnowledge', id, value),
  deleteKnowledge: (id: number) => deleteRecord('knowledge', 'deleteKnowledge', id),
  loadInnovations: () => loadCollection('innovations', 'getInnovations'),
  addInnovation: (value: Record<string, any>) => createRecord('innovations', 'createInnovation', value),
  updateInnovation: (id: number, value: Record<string, any>) => updateRecord('innovations', 'updateInnovation', id, value),
  deleteInnovation: (id: number) => deleteRecord('innovations', 'deleteInnovation', id),
  loadFinances: () => loadCollection('finances', 'getFinances'),
  addFinance: (value: Record<string, any>) => createRecord('finances', 'createFinance', value),
  deleteFinance: (id: number) => deleteRecord('finances', 'deleteFinance', id),
  loadProjects: () => loadCollection('projects', 'getProjects'),
  addProject: (value: Record<string, any>) => createRecord('projects', 'createProject', value),
  updateProject: (id: number, value: Record<string, any>) => updateRecord('projects', 'updateProject', id, value),
  deleteProject: (id: number) => deleteRecord('projects', 'deleteProject', id),
  loadJournalEntries: () => loadCollection('journalEntries', 'getJournalEntries'),
  addJournalEntry: (value: Record<string, any>) => createRecord('journalEntries', 'createJournalEntry', value),
  updateJournalEntry: (id: number, value: Record<string, any>) => updateRecord('journalEntries', 'updateJournalEntry', id, value),
  deleteJournalEntry: (id: number) => deleteRecord('journalEntries', 'deleteJournalEntry', id),
  loadAIMessages: () => loadCollection('aiMessages', 'getAIMessages'),
  addAIMessage: (value: Record<string, any>) => createRecord('aiMessages', 'createAIMessage', value),
  loadQuotes: () => loadCollection('quotes', 'getQuotes'),
  addQuote: (value: Record<string, any>) => createRecord('quotes', 'createQuote', value),
  updateQuote: (id: number, value: Record<string, any>) => updateRecord('quotes', 'updateQuote', id, value),
  deleteQuote: (id: number) => deleteRecord('quotes', 'deleteQuote', id),
  toggleQuoteFavorite: (id: number) => {
    const updated = state.quotes.map((quote) => quote.id === id ? { ...quote, is_favorite: !quote.is_favorite } : quote);
    persistList('quotes', updated);
    void window.electronAPI?.toggleQuoteFavorite?.(id).then(() => refresh('quotes'));
  },
  loadDecisions: () => loadCollection('decisions', 'getDecisions'),
  addDecision: (value: Record<string, any>) => createRecord('decisions', 'createDecision', value),
  updateDecision: (id: number, value: Record<string, any>) => updateRecord('decisions', 'updateDecision', id, value),
  deleteDecision: (id: number) => deleteRecord('decisions', 'deleteDecision', id),
  updateSettings: (value: Record<string, any>) => {
    const { aiApiKey, ...safeSettings } = value;
    const settings = { ...state.settings, ...safeSettings };
    publish({ settings });
    Object.entries(safeSettings).forEach(([key, setting]) => {
      void window.electronAPI?.setSetting?.({ key, value: JSON.stringify(setting) });
    });
    if (aiApiKey !== undefined) void window.electronAPI?.setAIKey?.(aiApiKey);
  },
};

export function useStore() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { ...snapshot, ...actions };
}