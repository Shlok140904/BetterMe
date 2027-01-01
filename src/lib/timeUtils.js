// Accurate cross-country timezone & task schedule utilities

/**
 * Returns local date/time parts for a given UTC timestamp inside an IANA timezone.
 */
export function getNowInTimezone(timezone, dateObj = new Date()) {
  const safeTz = getSafeTimezone(timezone);
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(dateObj);
  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const hourNum = Number(map.hour === '24' ? '0' : map.hour);
  const minuteNum = Number(map.minute);
  const secondNum = Number(map.second);
  const dateStr = `${map.year}-${map.month}-${map.day}`;
  const timeStr = `${String(hourNum).padStart(2, '0')}:${String(minuteNum).padStart(2, '0')}`;
  return {
    dateStr,
    timeStr,
    hour: hourNum,
    minute: minuteNum,
    second: secondNum,
    minutesOfDay: hourNum * 60 + minuteNum + secondNum / 60,
    timezone: safeTz,
  };
}

export function getSafeTimezone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return tz;
  } catch {
    return 'UTC';
  }
}

export function formatTimeDisplay(hhmm, use24 = false) {
  if (!hhmm || !hhmm.includes(':')) return '--:--';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (use24) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatClockNow(timezone, dateObj = new Date()) {
  const safeTz = getSafeTimezone(timezone);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: safeTz,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(dateObj);
}

export function formatFullDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function timeToMinutes(hhmm) {
  if (!hhmm) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(mins) {
  const clamped = Math.max(0, Math.min(1440, Math.round(mins)));
  if (clamped >= 1440) return '23:59';
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatDuration(startTime, endTime) {
  const diff = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (diff <= 0) return '0m';
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function addDays(dateStr, delta) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta, 12, 0, 0));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Returns the UTC offset in minutes for a timezone at a given Date instant.
 */
export function getTzOffsetMinutes(timezone, dateObj = new Date()) {
  const safeTz = getSafeTimezone(timezone);
  const utcDate = new Date(dateObj.toLocaleString('en-US', { timeZone: 'UTC' }));
  const tzDate = new Date(dateObj.toLocaleString('en-US', { timeZone: safeTz }));
  return Math.round((tzDate.getTime() - utcDate.getTime()) / 60000);
}

/**
 * Converts a local date+time from sourceTz into targetTz.
 */
export function convertTimeBetweenTimezones(dateStr, timeStr, sourceTz, targetTz) {
  if (!dateStr || !timeStr) return { dateStr, timeStr };
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  // Start with a UTC guess and adjust by sourceTz offset at that instant
  const naiveUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const srcOffset = getTzOffsetMinutes(sourceTz, naiveUtc);
  const actualUtc = new Date(naiveUtc.getTime() - srcOffset * 60000);
  const converted = getNowInTimezone(targetTz, actualUtc);
  return { dateStr: converted.dateStr, timeStr: converted.timeStr };
}

export function formatOffsetDifference(tzA, tzB, dateObj = new Date()) {
  const diffMin = getTzOffsetMinutes(tzA, dateObj) - getTzOffsetMinutes(tzB, dateObj);
  if (diffMin === 0) return 'Same time';
  const sign = diffMin > 0 ? '+' : '-';
  const abs = Math.abs(diffMin);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h${m ? ` ${m}m` : ''}`;
}

export function formatUtcOffset(tz, dateObj = new Date()) {
  const off = getTzOffsetMinutes(tz, dateObj);
  const sign = off >= 0 ? '+' : '-';
  const abs = Math.abs(off);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${h}${m ? `:${String(m).padStart(2, '0')}` : ''}`;
}

/**
 * Detects overlapping tasks on a given day. Returns Set of task IDs that clash with at least one other task.
 */
export function detectClashes(dayTasks) {
  const clashIds = new Set();
  const clashPairs = [];
  for (let i = 0; i < dayTasks.length; i++) {
    const a = dayTasks[i];
    const aStart = timeToMinutes(a.startTime);
    const aEnd = timeToMinutes(a.endTime);
    for (let j = i + 1; j < dayTasks.length; j++) {
      const b = dayTasks[j];
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      if (aStart < bEnd && bStart < aEnd) {
        clashIds.add(a.id);
        clashIds.add(b.id);
        clashPairs.push([a, b]);
      }
    }
  }
  return { clashIds, clashPairs };
}

/**
 * Computes free grey gaps within a 12-hour clock window ([rangeStart, rangeEnd] in minutes).
 */
export function getFreeSlots(dayTasks, rangeStart, rangeEnd) {
  const intervals = dayTasks
    .map((t) => [Math.max(rangeStart, timeToMinutes(t.startTime)), Math.min(rangeEnd, timeToMinutes(t.endTime))])
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0]);

  const merged = [];
  for (const [s, e] of intervals) {
    if (!merged.length || s > merged[merged.length - 1][1]) {
      merged.push([s, e]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
    }
  }

  const free = [];
  let cursor = rangeStart;
  for (const [s, e] of merged) {
    if (s > cursor) free.push({ startMin: cursor, endMin: s });
    cursor = Math.max(cursor, e);
  }
  if (cursor < rangeEnd) free.push({ startMin: cursor, endMin: rangeEnd });
  return free;
}

/**
 * Evaluates ongoing, next, and overdue tasks strictly using owner's local timezone!
 */
export function evaluateLiveSchedule(allOwnerTasks, ownerTimezone, nowDate = new Date()) {
  const now = getNowInTimezone(ownerTimezone, nowDate);
  const todayTasks = allOwnerTasks
    .filter((t) => t.date === now.dateStr)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const ongoing = todayTasks.filter((t) => {
    const s = timeToMinutes(t.startTime);
    const e = timeToMinutes(t.endTime);
    return now.minutesOfDay >= s && now.minutesOfDay < e;
  });

  const nextTask =
    todayTasks.find((t) => timeToMinutes(t.startTime) > now.minutesOfDay) || null;

  // Overdue: end time already passed today (or past date in owner's TZ) and NOT completed
  const overdueToday = todayTasks.filter((t) => {
    const e = timeToMinutes(t.endTime);
    return !t.completed && e <= now.minutesOfDay;
  });

  const overduePast = allOwnerTasks
    .filter((t) => !t.completed && t.date < now.dateStr)
    .sort((a, b) => (b.date + b.endTime).localeCompare(a.date + a.endTime));

  return {
    now,
    todayTasks,
    ongoing,
    nextTask,
    overdueToday,
    overduePast,
    allOverdue: [...overdueToday, ...overduePast],
  };
}

/**
 * Computes settlement summary for a Split Day tile.
 * Returns { netForShlok, amount, from, to, isSettled }
 *   netForShlok > 0 means Prachi owes Shlok
 *   netForShlok < 0 means Shlok owes Prachi
 */
export function calculateSplitDayBalance(tile) {
  let shlokPaid = 0;
  let shlokShare = 0;
  for (const exp of tile.expenses || []) {
    const amt = Number(exp.amount) || 0;
    if (exp.paidBy === 'shlok') shlokPaid += amt;
    if (exp.splitType === 'equal') shlokShare += amt / 2;
    else if (exp.splitType === 'shlok') shlokShare += amt;
    // splitType === 'prachi' -> shlokShare += 0
  }
  const netForShlok = Math.round((shlokPaid - shlokShare) * 100) / 100;
  if (Math.abs(netForShlok) < 0.01) {
    return { netForShlok: 0, amount: 0, from: null, to: null, isSettled: true };
  }
  if (netForShlok > 0) {
    return { netForShlok, amount: netForShlok, from: 'prachi', to: 'shlok', isSettled: false };
  }
  return { netForShlok, amount: Math.abs(netForShlok), from: 'shlok', to: 'prachi', isSettled: false };
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
