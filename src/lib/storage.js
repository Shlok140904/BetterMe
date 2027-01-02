// BetterMe Data Layer — seamless Local JSON (Electron / localStorage) + optional Supabase Realtime sync
import { createClient } from '@supabase/supabase-js';
import { USERS } from './constants';

const LOCAL_STORAGE_KEY = 'betterme_data_v1';
const SUPABASE_CONFIG_KEY = 'betterme_supabase_config_v1';

// Shared default Supabase connection
const DEFAULT_SUPABASE_URL = 'https://wectlcajfmpqevtrsdod.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_BTs6RYE1ZB7ohPjJlXNQsA_-0BXemfB';

export function createInitialData() {
  return {
    profiles: {
      prachi: {
        id: 'prachi',
        displayName: USERS.prachi.name,
        city: USERS.prachi.defaultCity,
        country: USERS.prachi.defaultCountry,
        timezone: USERS.prachi.defaultTimezone,
      },
      shlok: {
        id: 'shlok',
        displayName: USERS.shlok.name,
        city: USERS.shlok.defaultCity,
        country: USERS.shlok.defaultCountry,
        timezone: USERS.shlok.defaultTimezone,
      },
    },
    tasks: [],
    thoughts: {}, // keyed by "<ownerId>__<YYYY-MM-DD>"
    notifications: [],
    financeEntries: [],
    splitDays: [],
    todos: [],
  };
}

export async function loadSupabaseConfig() {
  if (window.betterMeAPI?.loadSupabaseConfig) {
    const cfg = await window.betterMeAPI.loadSupabaseConfig();
    if (cfg && cfg.url && cfg.anonKey) {
      return { url: normalizeSupabaseUrl(cfg.url), anonKey: cfg.anonKey.trim() };
    }
  }
  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.url && parsed?.anonKey) {
        return { url: normalizeSupabaseUrl(parsed.url), anonKey: parsed.anonKey.trim() };
      }
    }
  } catch {}
  return {
    url: normalizeSupabaseUrl(import.meta.env?.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL),
    anonKey: (import.meta.env?.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY).trim(),
  };
}

export function normalizeSupabaseUrl(rawUrl) {
  let u = (rawUrl || '').trim();
  u = u.replace(/\/rest\/v1\/?$/i, '');
  u = u.replace(/\/+$/, '');
  return u;
}

export async function saveSupabaseConfig(cfg) {
  const clean = {
    url: normalizeSupabaseUrl(cfg?.url),
    anonKey: (cfg?.anonKey || '').trim(),
  };
  if (window.betterMeAPI?.saveSupabaseConfig) {
    await window.betterMeAPI.saveSupabaseConfig(clean);
  }
  try {
    localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(clean));
  } catch {}
  return clean;
}

export function createSupabaseClientFromConfig(cfg) {
  const url = normalizeSupabaseUrl(cfg?.url);
  const anonKey = (cfg?.anonKey || '').trim();
  if (!url || !anonKey) return null;
  try {
    return createClient(url, anonKey, {
      realtime: { params: { eventsPerSecond: 10 } },
    });
  } catch (err) {
    console.error('Invalid Supabase config:', err);
    return null;
  }
}

export async function loadLocalData() {
  let loaded = null;
  if (window.betterMeAPI?.loadData) {
    loaded = await window.betterMeAPI.loadData();
  }
  if (!loaded) {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) loaded = JSON.parse(raw);
    } catch {}
  }
  const base = createInitialData();
  if (!loaded) return base;
  return {
    profiles: {
      prachi: { ...base.profiles.prachi, ...(loaded.profiles?.prachi || {}) },
      shlok: { ...base.profiles.shlok, ...(loaded.profiles?.shlok || {}) },
    },
    tasks: Array.isArray(loaded.tasks) ? loaded.tasks : [],
    thoughts: loaded.thoughts && typeof loaded.thoughts === 'object' ? loaded.thoughts : {},
    notifications: Array.isArray(loaded.notifications) ? loaded.notifications : [],
    financeEntries: Array.isArray(loaded.financeEntries) ? loaded.financeEntries : [],
    splitDays: Array.isArray(loaded.splitDays) ? loaded.splitDays : [],
    todos: Array.isArray(loaded.todos) ? loaded.todos : [],
  };
}

export async function saveLocalData(data) {
  if (window.betterMeAPI?.saveData) {
    await window.betterMeAPI.saveData(data);
  }
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

// ============================================================
// Mappers between camelCase app state <-> snake_case Supabase
// ============================================================

export function mapProfileToDb(p) {
  return {
    id: p.id,
    display_name: p.displayName || USERS[p.id]?.name || p.id,
    city: p.city || 'Dubai',
    country: p.country || 'UAE',
    timezone: p.timezone || 'Asia/Dubai',
    updated_at: new Date().toISOString(),
  };
}

export function mapProfileFromDb(row) {
  return {
    id: row.id,
    displayName: row.display_name,
    city: row.city,
    country: row.country,
    timezone: row.timezone,
  };
}

export function mapTaskToDb(t) {
  return {
    id: t.id,
    owner_id: t.ownerId,
    title: t.title,
    task_date: t.date,
    start_time: t.startTime,
    end_time: t.endTime,
    notes: t.notes || '',
    category: t.category || 'personal',
    completed: Boolean(t.completed),
    completed_at: t.completedAt || null,
    completion_comment: t.completionComment || '',
    reschedule_count: Number(t.rescheduleCount) || 0,
    linked_request_id: t.linkedRequestId || null,
    updated_at: new Date().toISOString(),
  };
}

export function mapTaskFromDb(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    date: row.task_date,
    startTime: row.start_time,
    endTime: row.end_time,
    notes: row.notes || '',
    category: row.category || 'personal',
    completed: Boolean(row.completed),
    completedAt: row.completed_at || null,
    completionComment: row.completion_comment || '',
    rescheduleCount: Number(row.reschedule_count) || 0,
    linkedRequestId: row.linked_request_id || null,
  };
}

export function mapThoughtToDb(th) {
  return {
    id: th.id,
    owner_id: th.ownerId,
    entry_date: th.date,
    text_content: th.text || '',
    drawing_data_url: th.drawingDataUrl || '',
    stickers: th.stickers || [],
    mood: th.mood || '',
    updated_at: new Date().toISOString(),
  };
}

export function mapThoughtFromDb(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    date: row.entry_date,
    text: row.text_content || '',
    drawingDataUrl: row.drawing_data_url || '',
    stickers: Array.isArray(row.stickers) ? row.stickers : [],
    mood: row.mood || '',
  };
}

export function mapNotifToDb(n) {
  return {
    id: n.id,
    request_id: n.requestId || n.id,
    type: n.type,
    sender_id: n.senderId,
    recipient_id: n.recipientId,
    title: n.title,
    message: n.message || '',
    call_mode: n.callMode || null,
    event_date: n.eventDate || null,
    start_time: n.startTime || null,
    end_time: n.endTime || null,
    status: n.status || 'pending',
    is_read: Boolean(n.isRead),
    requires_action: Boolean(n.requiresAction),
    action_taken: n.actionTaken || null,
    metadata: n.metadata || {},
    created_at: n.createdAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function mapNotifFromDb(row) {
  return {
    id: row.id,
    requestId: row.request_id,
    type: row.type,
    senderId: row.sender_id,
    recipientId: row.recipient_id,
    title: row.title,
    message: row.message || '',
    callMode: row.call_mode || null,
    eventDate: row.event_date || null,
    startTime: row.start_time || null,
    endTime: row.end_time || null,
    status: row.status || 'pending',
    isRead: Boolean(row.is_read),
    requiresAction: Boolean(row.requires_action),
    actionTaken: row.action_taken || null,
    metadata: row.metadata || {},
    createdAt: row.created_at,
  };
}

export function mapFinanceToDb(f) {
  return {
    id: f.id,
    owner_id: f.ownerId,
    entry_type: f.type,
    amount: Number(f.amount) || 0,
    currency: f.currency || 'AED',
    category: f.category || 'General',
    description: f.description || '',
    entry_date: f.date,
    updated_at: new Date().toISOString(),
  };
}

export function mapFinanceFromDb(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    type: row.entry_type,
    amount: Number(row.amount) || 0,
    currency: row.currency,
    category: row.category || 'General',
    description: row.description || '',
    date: row.entry_date,
  };
}

export function mapSplitDayToDb(sd) {
  return {
    id: sd.id,
    plan_date: sd.date,
    title: sd.title || '',
    currency: sd.currency || 'AED',
    expenses: sd.expenses || [],
    is_paid: Boolean(sd.isPaid),
    paid_at: sd.paidAt || null,
    created_by: sd.createdBy || 'shlok',
    updated_at: new Date().toISOString(),
  };
}

export function mapSplitDayFromDb(row) {
  return {
    id: row.id,
    date: row.plan_date,
    title: row.title || '',
    currency: row.currency,
    expenses: Array.isArray(row.expenses) ? row.expenses : [],
    isPaid: Boolean(row.is_paid),
    paidAt: row.paid_at || null,
    createdBy: row.created_by,
  };
}

export function mapTodoToDb(td) {
  return {
    id: td.id,
    owner_id: td.ownerId,
    title: td.title,
    todo_date: td.date,
    completed: Boolean(td.completed),
    completed_at: td.completedAt || null,
    created_at: td.createdAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export function mapTodoFromDb(row) {
  return {
    id: row.id,
    ownerId: row.owner_id,
    title: row.title,
    date: row.todo_date,
    completed: Boolean(row.completed),
    completedAt: row.completed_at || null,
    createdAt: row.created_at,
  };
}

export async function fetchAllFromSupabase(client) {
  const [profilesRes, tasksRes, thoughtsRes, notifsRes, finRes, splitRes, todosRes] = await Promise.all([
    client.from('profiles').select('*'),
    client.from('tasks').select('*'),
    client.from('thoughts').select('*'),
    client.from('notifications').select('*').order('created_at', { ascending: false }),
    client.from('finance_entries').select('*').order('entry_date', { ascending: false }),
    client.from('split_days').select('*').order('plan_date', { ascending: false }),
    client.from('todos').select('*').order('created_at', { ascending: true }),
  ]);

  const firstErr =
    profilesRes.error || tasksRes.error || thoughtsRes.error || notifsRes.error || finRes.error || splitRes.error;
  if (firstErr) throw firstErr;

  if (todosRes.error) {
    console.warn('todos table not found yet (run supabase/add_todos_table.sql):', todosRes.error.message);
  }

  const base = createInitialData();
  for (const row of profilesRes.data || []) {
    base.profiles[row.id] = mapProfileFromDb(row);
  }
  base.tasks = (tasksRes.data || []).map(mapTaskFromDb);
  for (const row of thoughtsRes.data || []) {
    base.thoughts[row.id] = mapThoughtFromDb(row);
  }
  base.notifications = (notifsRes.data || []).map(mapNotifFromDb);
  base.financeEntries = (finRes.data || []).map(mapFinanceFromDb);
  base.splitDays = (splitRes.data || []).map(mapSplitDayFromDb);
  base.todos = todosRes.error ? [] : (todosRes.data || []).map(mapTodoFromDb);
  return base;
}

export async function pushAllLocalToSupabase(client, data) {
  const profilesArr = Object.values(data.profiles || {}).map(mapProfileToDb);
  if (profilesArr.length) await client.from('profiles').upsert(profilesArr);
  if (data.tasks?.length) await client.from('tasks').upsert(data.tasks.map(mapTaskToDb));
  const thoughtsArr = Object.values(data.thoughts || {}).map(mapThoughtToDb);
  if (thoughtsArr.length) await client.from('thoughts').upsert(thoughtsArr);
  if (data.notifications?.length) await client.from('notifications').upsert(data.notifications.map(mapNotifToDb));
  if (data.financeEntries?.length) await client.from('finance_entries').upsert(data.financeEntries.map(mapFinanceToDb));
  if (data.splitDays?.length) await client.from('split_days').upsert(data.splitDays.map(mapSplitDayToDb));
  if (data.todos?.length) {
    const res = await client.from('todos').upsert(data.todos.map(mapTodoToDb));
    if (res.error) console.warn('Could not push todos yet:', res.error.message);
  }
}
