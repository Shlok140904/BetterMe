import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Bell,
  Cloud,
  LogOut,
  BarChart3,
  Wallet,
  User,
  Siren,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import LoginPage from './components/LoginPage';
import PersonTab from './components/PersonTab';
import ProgressTab from './components/ProgressTab';
import FinanceTab from './components/FinanceTab';
import { NotificationsDrawer, RequestActionModal } from './components/NotificationsDrawer';
import SupabaseSettingsModal from './components/SupabaseSettingsModal';
import { USERS, getPartnerId } from './lib/constants';
import {
  createInitialData,
  createSupabaseClientFromConfig,
  fetchAllFromSupabase,
  loadLocalData,
  loadSupabaseConfig,
  mapFinanceToDb,
  mapNotifToDb,
  mapProfileToDb,
  mapSplitDayToDb,
  mapTaskToDb,
  mapThoughtToDb,
  pushAllLocalToSupabase,
  saveLocalData,
  saveSupabaseConfig,
} from './lib/storage';
import {
  detectClashes,
  generateId,
  getNowInTimezone,
  formatTimeDisplay,
  formatFullDate,
  minutesToTime,
  convertTimeBetweenTimezones,
} from './lib/timeUtils';

export default function App() {
  const [data, setData] = useState(createInitialData);
  const [hydrated, setHydrated] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [activeTab, setActiveTab] = useState('shlok'); // 'prachi' | 'shlok' | 'progress' | 'finance'

  // Live clock tick (updates every 15s for crisp timezone ongoing activity)
  const [nowDate, setNowDate] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNowDate(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  // Supabase sync state
  const [sbConfig, setSbConfig] = useState({ url: '', anonKey: '' });
  const [sbClient, setSbClient] = useState(null);
  const [sbConnected, setSbConnected] = useState(false);

  // Overlays
  const [showNotifs, setShowNotifs] = useState(false);
  const [reviewNotif, setReviewNotif] = useState(null);
  const [showSbSettings, setShowSbSettings] = useState(false);
  const [toasts, setToasts] = useState([]);

  const dataRef = useRef(data);
  dataRef.current = data;

  const toast = useCallback((message, type = 'info') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  // Initial load: local data + auto-connect Supabase if configured
  useEffect(() => {
    let mounted = true;
    (async () => {
      const local = await loadLocalData();
      if (!mounted) return;
      setData(local);

      const cfg = await loadSupabaseConfig();
      if (!mounted) return;
      setSbConfig(cfg);

      if (cfg?.url && cfg?.anonKey) {
        const client = createSupabaseClientFromConfig(cfg);
        if (client) {
          try {
            const remote = await fetchAllFromSupabase(client);
            if (!mounted) return;
            setSbClient(client);
            setSbConnected(true);
            setData(remote);
            await saveLocalData(remote);
          } catch (err) {
            console.warn('Supabase auto-connect failed, staying local:', err);
          }
        }
      }
      setHydrated(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Persist local copy on every change once hydrated
  useEffect(() => {
    if (!hydrated) return;
    saveLocalData(data);
  }, [data, hydrated]);

  // Realtime subscription when Supabase is connected
  useEffect(() => {
    if (!sbClient || !sbConnected) return;
    const refresh = async () => {
      try {
        const remote = await fetchAllFromSupabase(sbClient);
        setData(remote);
      } catch (err) {
        console.warn('Realtime refresh error:', err);
      }
    };
    const channel = sbClient
      .channel('betterme-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'thoughts' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'finance_entries' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'split_days' }, refresh)
      .subscribe();

    return () => {
      sbClient.removeChannel(channel);
    };
  }, [sbClient, sbConnected]);

  // Supabase helper (non-blocking)
  const syncUpsert = useCallback(
    async (table, payload) => {
      if (!sbClient || !sbConnected) return;
      try {
        await sbClient.from(table).upsert(payload);
      } catch (err) {
        console.error('Supabase upsert error:', table, err);
      }
    },
    [sbClient, sbConnected]
  );

  const syncDelete = useCallback(
    async (table, id) => {
      if (!sbClient || !sbConnected) return;
      try {
        await sbClient.from(table).delete().eq('id', id);
      } catch (err) {
        console.error('Supabase delete error:', table, err);
      }
    },
    [sbClient, sbConnected]
  );

  // ==================== AUTH ====================
  const handleLogin = (userId) => {
    setCurrentUserId(userId);
    setActiveTab(userId);
    toast(`Welcome back, ${USERS[userId].name}!`, 'success');
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setShowNotifs(false);
    setReviewNotif(null);
  };

  // ==================== PROFILE ====================
  const handleUpdateProfile = (userId, updates) => {
    setData((prev) => {
      const nextProf = { ...prev.profiles[userId], ...updates };
      syncUpsert('profiles', mapProfileToDb(nextProf));
      return {
        ...prev,
        profiles: { ...prev.profiles, [userId]: nextProf },
      };
    });
    toast('Location & timezone updated!', 'success');
  };

  // ==================== TASKS ====================
  const handleSaveTask = (taskObj) => {
    const isNew = !taskObj.id;
    const finalTask = {
      id: taskObj.id || generateId('task'),
      ownerId: taskObj.ownerId,
      title: taskObj.title,
      date: taskObj.date,
      startTime: taskObj.startTime,
      endTime: taskObj.endTime,
      notes: taskObj.notes || '',
      category: taskObj.category || 'personal',
      completed: Boolean(taskObj.completed),
      completedAt: taskObj.completedAt || null,
      completionComment: taskObj.completionComment || '',
      rescheduleCount: Number(taskObj.rescheduleCount) || 0,
      linkedRequestId: taskObj.linkedRequestId || null,
    };

    setData((prev) => {
      const existing = prev.tasks.find((t) => t.id === finalTask.id);
      const mergedTask = existing
        ? {
            ...finalTask,
            completedAt: finalTask.completedAt || existing.completedAt || null,
            completionComment:
              taskObj.completionComment !== undefined
                ? taskObj.completionComment
                : existing.completionComment || '',
          }
        : finalTask;
      const nextTasks = isNew
        ? [...prev.tasks, mergedTask]
        : prev.tasks.map((t) => (t.id === mergedTask.id ? mergedTask : t));
      syncUpsert('tasks', mapTaskToDb(mergedTask));
      return { ...prev, tasks: nextTasks };
    });
    toast(isNew ? 'Task added to pie chart!' : 'Task updated!', 'success');
  };

  const handleDeleteTask = (taskId) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    syncDelete('tasks', taskId);
    toast('Task removed.');
  };

  const handleToggleComplete = (taskId, options = {}) => {
    setData((prev) => {
      let updated = null;
      const nextTasks = prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const done = options.forceCompleted !== undefined ? options.forceCompleted : !t.completed;
        updated = {
          ...t,
          completed: done,
          completedAt: done ? (t.completedAt || new Date().toISOString()) : null,
          completionComment: done
            ? (options.comment !== undefined ? options.comment : (t.completionComment || ''))
            : (t.completionComment || ''),
        };
        return updated;
      });
      if (updated) syncUpsert('tasks', mapTaskToDb(updated));
      return { ...prev, tasks: nextTasks };
    });
    if (options.forceCompleted === true) {
      toast(options.comment ? 'Task completed with comment!' : 'Task marked complete!', 'success');
    } else if (options.commentOnly) {
      toast('Completion comment updated!', 'success');
    }
  };

  const handleRescheduleTask = (taskId, newDate, newStart, newEnd) => {
    setData((prev) => {
      let updated = null;
      const nextTasks = prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        updated = {
          ...t,
          date: newDate,
          startTime: newStart,
          endTime: newEnd,
          rescheduleCount: (Number(t.rescheduleCount) || 0) + 1,
        };
        return updated;
      });
      if (updated) syncUpsert('tasks', mapTaskToDb(updated));
      return { ...prev, tasks: nextTasks };
    });
    toast('Task rescheduled! Cleared from overdue alerts.', 'success');
  };

  // ==================== THOUGHTS ====================
  const handleSaveThought = (thoughtObj) => {
    setData((prev) => ({
      ...prev,
      thoughts: { ...prev.thoughts, [thoughtObj.id]: thoughtObj },
    }));
    syncUpsert('thoughts', mapThoughtToDb(thoughtObj));
  };

  // ==================== NOTIFICATIONS & REQUESTS ====================
  const pushNotification = (notifObj) => {
    const full = {
      id: generateId('notif'),
      requestId: notifObj.requestId || generateId('req'),
      type: notifObj.type,
      senderId: notifObj.senderId,
      recipientId: notifObj.recipientId,
      title: notifObj.title,
      message: notifObj.message || '',
      callMode: notifObj.callMode || null,
      eventDate: notifObj.eventDate || null,
      startTime: notifObj.startTime || null,
      endTime: notifObj.endTime || null,
      status: notifObj.status || 'pending',
      isRead: false,
      requiresAction: Boolean(notifObj.requiresAction),
      actionTaken: null,
      metadata: notifObj.metadata || {},
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      notifications: [full, ...prev.notifications],
    }));
    syncUpsert('notifications', mapNotifToDb(full));
    return full;
  };

  const handleSendCallRequest = ({ callMode, eventDate, startTime, endTime, message }) => {
    const recipientId = getPartnerId(currentUserId);
    const label =
      callMode === 'urgent'
        ? 'Urgent Call Request'
        : callMode === 'anytime'
        ? 'Anytime Call Request'
        : 'Scheduled Call Request';

    pushNotification({
      type: 'call_request',
      senderId: currentUserId,
      recipientId,
      title: label,
      message,
      callMode,
      eventDate: eventDate || null,
      startTime: startTime || null,
      endTime: endTime || null,
      requiresAction: true,
    });
    toast(`Call request sent to ${USERS[recipientId].shortName}!`, 'success');
  };

  const handleSendActivityRequest = ({ title, eventDate, startTime, endTime, message }) => {
    const recipientId = getPartnerId(currentUserId);
    pushNotification({
      type: 'activity_request',
      senderId: currentUserId,
      recipientId,
      title: `Activity Request: ${title}`,
      message,
      eventDate,
      startTime,
      endTime,
      requiresAction: true,
      metadata: { activityTitle: title },
    });
    toast(`Activity request sent to ${USERS[recipientId].shortName}!`, 'success');
  };

  const handleSendSos = (message) => {
    const recipientId = getPartnerId(currentUserId);
    pushNotification({
      type: 'sos',
      senderId: currentUserId,
      recipientId,
      title: `SOS ALERT from ${USERS[currentUserId].shortName}!`,
      message: message || 'Urgent! Please check in right away.',
      requiresAction: false,
    });
    toast(`SOS alert sent to ${USERS[recipientId].shortName}!`, 'error');
  };

  const markNotifRead = (notifId, actionTaken = 'read', status = 'acknowledged') => {
    setData((prev) => {
      let updated = null;
      const next = prev.notifications.map((n) => {
        if (n.id !== notifId) return n;
        updated = { ...n, isRead: true, actionTaken, status };
        return updated;
      });
      if (updated) syncUpsert('notifications', mapNotifToDb(updated));
      return { ...prev, notifications: next };
    });
  };

  const handleAcceptRequest = (notif) => {
    const recipientId = notif.recipientId;
    const senderId = notif.senderId;
    const recipientTz = dataRef.current.profiles[recipientId].timezone;
    const senderTz = dataRef.current.profiles[senderId].timezone;
    const recipientNow = getNowInTimezone(recipientTz, new Date());

    // Determine date/time to insert into recipient's schedule (in recipient's local timezone)
    let taskDate = notif.eventDate || recipientNow.dateStr;
    let taskStart = notif.startTime;
    let taskEnd = notif.endTime;

    if (!taskStart || !taskEnd) {
      // Urgent / Anytime call request -> schedule a 30-min block starting now (or nearest minute)
      const startMin = Math.min(1410, Math.floor(recipientNow.minutesOfDay));
      const endMin = Math.min(1439, startMin + 30);
      taskStart = minutesToTime(startMin);
      taskEnd = minutesToTime(endMin);
    }

    const isCall = notif.type === 'call_request';
    const recipientTitle = isCall
      ? `Call with ${USERS[senderId].shortName}`
      : notif.metadata?.activityTitle || notif.title.replace(/^Activity Request:\s*/i, '');
    const senderTitle = isCall
      ? `Call with ${USERS[recipientId].shortName}`
      : recipientTitle;

    const recipientTask = {
      id: generateId('task'),
      ownerId: recipientId,
      title: recipientTitle,
      date: taskDate,
      startTime: taskStart,
      endTime: taskEnd,
      notes: notif.message || `Accepted from ${USERS[senderId].name}`,
      category: isCall ? 'call' : 'activity',
      completed: false,
      completedAt: null,
      rescheduleCount: 0,
      linkedRequestId: notif.requestId,
    };

    // Convert the exact same moment into the SENDER'S local timezone so it appears on BOTH pie charts!
    const senderStartConv = convertTimeBetweenTimezones(taskDate, taskStart, recipientTz, senderTz);
    const senderEndConv = convertTimeBetweenTimezones(taskDate, taskEnd, recipientTz, senderTz);

    const senderTasksToAdd = [];
    if (senderStartConv.dateStr === senderEndConv.dateStr) {
      senderTasksToAdd.push({
        id: generateId('task'),
        ownerId: senderId,
        title: senderTitle,
        date: senderStartConv.dateStr,
        startTime: senderStartConv.timeStr,
        endTime: senderEndConv.timeStr,
        notes: notif.message || `Accepted by ${USERS[recipientId].name}`,
        category: isCall ? 'call' : 'activity',
        completed: false,
        completedAt: null,
        rescheduleCount: 0,
        linkedRequestId: notif.requestId,
      });
    } else {
      // Cross-midnight rollover on sender's clock: split cleanly into 2 wedges
      if (senderStartConv.timeStr !== '23:59') {
        senderTasksToAdd.push({
          id: generateId('task'),
          ownerId: senderId,
          title: senderTitle,
          date: senderStartConv.dateStr,
          startTime: senderStartConv.timeStr,
          endTime: '23:59',
          notes: notif.message || `Accepted by ${USERS[recipientId].name}`,
          category: isCall ? 'call' : 'activity',
          completed: false,
          completedAt: null,
          rescheduleCount: 0,
          linkedRequestId: notif.requestId,
        });
      }
      if (senderEndConv.timeStr !== '00:00') {
        senderTasksToAdd.push({
          id: generateId('task'),
          ownerId: senderId,
          title: senderTitle,
          date: senderEndConv.dateStr,
          startTime: '00:00',
          endTime: senderEndConv.timeStr,
          notes: notif.message || `Accepted by ${USERS[recipientId].name}`,
          category: isCall ? 'call' : 'activity',
          completed: false,
          completedAt: null,
          rescheduleCount: 0,
          linkedRequestId: notif.requestId,
        });
      }
    }

    const newTasks = [recipientTask, ...senderTasksToAdd];

    // Check clashes on recipient's calendar
    const recipientDayTasks = dataRef.current.tasks.filter(
      (t) => t.ownerId === recipientId && t.date === taskDate
    );
    const { clashIds: recipientClashes } = detectClashes([...recipientDayTasks, recipientTask]);
    const hasRecipientClash = recipientClashes.has(recipientTask.id);

    // Check clashes on sender's calendar
    let hasSenderClash = false;
    for (const st of senderTasksToAdd) {
      const senderDayTasks = dataRef.current.tasks.filter(
        (t) => t.ownerId === senderId && t.date === st.date
      );
      const { clashIds: senderClashes } = detectClashes([...senderDayTasks, st]);
      if (senderClashes.has(st.id)) hasSenderClash = true;
    }

    setData((prev) => {
      const nextTasks = [...prev.tasks, ...newTasks];
      let updatedNotif = null;
      const nextNotifs = prev.notifications.map((n) => {
        if (n.id !== notif.id) return n;
        updatedNotif = { ...n, isRead: true, status: 'accepted', actionTaken: 'accepted' };
        return updatedNotif;
      });
      for (const nt of newTasks) {
        syncUpsert('tasks', mapTaskToDb(nt));
      }
      if (updatedNotif) syncUpsert('notifications', mapNotifToDb(updatedNotif));
      return { ...prev, tasks: nextTasks, notifications: nextNotifs };
    });

    const senderTimeSummary =
      senderStartConv.dateStr === senderEndConv.dateStr
        ? `${formatFullDate(senderStartConv.dateStr)} (${formatTimeDisplay(senderStartConv.timeStr)} – ${formatTimeDisplay(senderEndConv.timeStr)})`
        : `${formatFullDate(senderStartConv.dateStr)} ${formatTimeDisplay(senderStartConv.timeStr)} – ${formatFullDate(senderEndConv.dateStr)} ${formatTimeDisplay(senderEndConv.timeStr)}`;

    // Notify sender that request was accepted (stays until acknowledged!)
    pushNotification({
      requestId: notif.requestId,
      type: 'response_accepted',
      senderId: recipientId,
      recipientId: senderId,
      title: `Accepted: ${senderTitle}`,
      message: `${USERS[recipientId].shortName} accepted your request! Added to both schedules — your local time: ${senderTimeSummary}.${hasSenderClash ? ' Warning: This clashes with an existing task on your pie chart (marked in RED).' : ''}${hasRecipientClash ? ` Note: ${USERS[recipientId].shortName} has a clash on their chart.` : ''}`,
      eventDate: senderStartConv.dateStr,
      startTime: senderStartConv.timeStr,
      endTime: senderEndConv.timeStr,
      status: 'accepted',
      requiresAction: false,
    });

    // If clash detected on sender's chart, also send clash alert to sender
    if (hasSenderClash) {
      pushNotification({
        requestId: notif.requestId,
        type: 'clash_alert',
        senderId: recipientId,
        recipientId: senderId,
        title: `Schedule Clash: ${senderTitle}`,
        message: `“${senderTitle}” (${senderTimeSummary}) clashes with an existing task on your chart. Open your tab to edit the red section!`,
        eventDate: senderStartConv.dateStr,
        startTime: senderStartConv.timeStr,
        endTime: senderEndConv.timeStr,
        requiresAction: false,
      });
    }

    // If clash detected on recipient's chart, alert recipient clearly so they can adjust timings
    if (hasRecipientClash) {
      pushNotification({
        requestId: notif.requestId,
        type: 'clash_alert',
        senderId: recipientId,
        recipientId,
        title: `Schedule Clash: ${recipientTitle}`,
        message: `“${recipientTitle}” (${formatTimeDisplay(taskStart)} – ${formatTimeDisplay(taskEnd)}) clashes with an existing task on ${formatFullDate(taskDate)}. Open your tab to edit the red section!`,
        eventDate: taskDate,
        startTime: taskStart,
        endTime: taskEnd,
        requiresAction: false,
      });
      toast('Accepted & added to both charts! Clash marked in RED on your chart.', 'error');
    } else {
      toast('Accepted and added to both Shlok & Prachi’s pie charts!', 'success');
    }

    setReviewNotif(null);
  };

  const handleRescheduleRequest = (notif, { eventDate, startTime, endTime, message }) => {
    markNotifRead(notif.id, 'rescheduled', 'rescheduled');

    // Send a new actionable request back to the original sender -> infinite ping-pong loop!
    pushNotification({
      requestId: notif.requestId,
      type: notif.type,
      senderId: notif.recipientId,
      recipientId: notif.senderId,
      title: `Rescheduled: ${notif.title.replace(/^Rescheduled:\s*/i, '')}`,
      message: message || `${USERS[notif.recipientId].shortName} proposed a new time.`,
      callMode: notif.callMode === 'scheduled' ? 'scheduled' : 'scheduled',
      eventDate,
      startTime,
      endTime,
      status: 'pending',
      requiresAction: true,
      metadata: notif.metadata || {},
    });

    setReviewNotif(null);
    toast(`Reschedule proposal sent back to ${USERS[notif.senderId].shortName}!`, 'success');
  };

  const handleDeclineRequest = (notif, reason) => {
    markNotifRead(notif.id, 'declined', 'declined');
    pushNotification({
      requestId: notif.requestId,
      type: 'response_declined',
      senderId: notif.recipientId,
      recipientId: notif.senderId,
      title: `Declined: ${notif.title.replace(/^Rescheduled:\s*/i, '')}`,
      message: reason || `${USERS[notif.recipientId].shortName} declined this request.`,
      eventDate: notif.eventDate,
      startTime: notif.startTime,
      endTime: notif.endTime,
      status: 'declined',
      requiresAction: false,
    });
    setReviewNotif(null);
    toast(`Declined. ${USERS[notif.senderId].shortName} has been notified.`);
  };

  // ==================== FINANCE ====================
  const handleAddFinanceEntry = (entry) => {
    const full = { ...entry, id: generateId('fin') };
    setData((prev) => ({
      ...prev,
      financeEntries: [full, ...prev.financeEntries],
    }));
    syncUpsert('finance_entries', mapFinanceToDb(full));
    toast(`Added ${full.type} entry (${full.amount.toFixed(2)} ${full.currency})!`, 'success');
  };

  const handleDeleteFinanceEntry = (id) => {
    setData((prev) => ({
      ...prev,
      financeEntries: prev.financeEntries.filter((f) => f.id !== id),
    }));
    syncDelete('finance_entries', id);
    toast('Finance entry deleted.');
  };

  const handleCreateSplitDay = ({ date, title, currency, createdBy }) => {
    const tile = {
      id: generateId('split'),
      date,
      title,
      currency,
      expenses: [],
      isPaid: false,
      paidAt: null,
      createdBy,
    };
    setData((prev) => ({
      ...prev,
      splitDays: [tile, ...prev.splitDays],
    }));
    syncUpsert('split_days', mapSplitDayToDb(tile));
    toast(`Created Split Day tile for ${date} (${currency})!`, 'success');
  };

  const handleAddSplitExpense = (tileId, exp) => {
    const expObj = { ...exp, id: generateId('exp') };
    setData((prev) => {
      let updated = null;
      const next = prev.splitDays.map((sd) => {
        if (sd.id !== tileId) return sd;
        updated = { ...sd, expenses: [...(sd.expenses || []), expObj] };
        return updated;
      });
      if (updated) syncUpsert('split_days', mapSplitDayToDb(updated));
      return { ...prev, splitDays: next };
    });
  };

  const handleDeleteSplitExpense = (tileId, expId) => {
    setData((prev) => {
      let updated = null;
      const next = prev.splitDays.map((sd) => {
        if (sd.id !== tileId) return sd;
        updated = { ...sd, expenses: (sd.expenses || []).filter((e) => e.id !== expId) };
        return updated;
      });
      if (updated) syncUpsert('split_days', mapSplitDayToDb(updated));
      return { ...prev, splitDays: next };
    });
  };

  const handleToggleSplitPaid = (tileId) => {
    setData((prev) => {
      let updated = null;
      const next = prev.splitDays.map((sd) => {
        if (sd.id !== tileId) return sd;
        const paid = !sd.isPaid;
        updated = { ...sd, isPaid: paid, paidAt: paid ? new Date().toISOString() : null };
        return updated;
      });
      if (updated) syncUpsert('split_days', mapSplitDayToDb(updated));
      toast(updated?.isPaid ? 'Marked as Paid! Hidden from pending balances.' : 'Reopened split day tile.', 'success');
      return { ...prev, splitDays: next };
    });
  };

  const handleMarkSplitPaid = (tileId) => {
    setData((prev) => {
      let updated = null;
      const next = prev.splitDays.map((sd) => {
        if (sd.id !== tileId) return sd;
        updated = { ...sd, isPaid: true, paidAt: new Date().toISOString() };
        return updated;
      });
      if (updated) syncUpsert('split_days', mapSplitDayToDb(updated));
      return { ...prev, splitDays: next };
    });
    toast('Marked as Paid! Removed from owed balances.', 'success');
  };

  const handleDeleteSplitDay = (tileId) => {
    setData((prev) => ({
      ...prev,
      splitDays: prev.splitDays.filter((sd) => sd.id !== tileId),
    }));
    syncDelete('split_days', tileId);
    toast('Split day tile deleted.');
  };

  // ==================== SUPABASE CONNECTION ====================
  const handleSaveAndConnectSupabase = async (cfg) => {
    await saveSupabaseConfig(cfg);
    setSbConfig(cfg);
    const client = createSupabaseClientFromConfig(cfg);
    const remote = await fetchAllFromSupabase(client);
    setSbClient(client);
    setSbConnected(true);
    setData(remote);
    await saveLocalData(remote);
    toast('Connected to Supabase Cloud Sync!', 'success');
  };

  const handlePushLocalToCloud = async () => {
    if (!sbClient) return;
    try {
      await pushAllLocalToSupabase(sbClient, dataRef.current);
      toast('All local data uploaded to Supabase!', 'success');
    } catch (err) {
      toast('Upload failed: ' + (err?.message || String(err)), 'error');
    }
  };

  const handleDisconnectSupabase = async () => {
    await saveSupabaseConfig({ url: '', anonKey: '' });
    setSbConfig({ url: '', anonKey: '' });
    setSbClient(null);
    setSbConnected(false);
    setShowSbSettings(false);
    toast('Switched back to Local Mode.');
  };

  // ==================== RENDER ====================
  if (!hydrated) {
    return (
      <div className="login-shell">
        <div style={{ textAlign: 'center', color: '#475569', fontWeight: 600 }}>
          Loading BetterMe...
        </div>
      </div>
    );
  }

  if (!currentUserId) {
    return <LoginPage onLogin={handleLogin} syncConnected={sbConnected} />;
  }

  const unreadNotifs = data.notifications.filter(
    (n) => n.recipientId === currentUserId && !n.isRead
  );
  const unreadSos = unreadNotifs.filter((n) => n.type === 'sos');
  const unreadNonSos = unreadNotifs.filter((n) => n.type !== 'sos');
  const myTodayStr = getNowInTimezone(data.profiles[currentUserId].timezone, nowDate).dateStr;

  return (
    <div className="app-shell">
      {/* Top Navigation Bar with In-App Logo on Top Left */}
      <header className="topbar">
        <div className="brand-area">
          <img src="./in-app-logo.png" alt="BetterMe" className="topbar-logo" />
        </div>

        <nav className="nav-tabs" aria-label="Main Tabs">
          <button
            className={`nav-tab ${activeTab === 'prachi' ? 'active' : ''}`}
            onClick={() => setActiveTab('prachi')}
          >
            <User size={15} />
            <span>Prachi Kadam</span>
            <span className={`nav-tab-badge ${currentUserId === 'prachi' ? 'mine' : ''}`}>
              {currentUserId === 'prachi' ? 'You' : 'View'}
            </span>
          </button>

          <button
            className={`nav-tab ${activeTab === 'shlok' ? 'active' : ''}`}
            onClick={() => setActiveTab('shlok')}
          >
            <User size={15} />
            <span>Shlok Raskar</span>
            <span className={`nav-tab-badge ${currentUserId === 'shlok' ? 'mine' : ''}`}>
              {currentUserId === 'shlok' ? 'You' : 'View'}
            </span>
          </button>

          <button
            className={`nav-tab ${activeTab === 'progress' ? 'active' : ''}`}
            onClick={() => setActiveTab('progress')}
          >
            <BarChart3 size={15} />
            <span>Progress</span>
          </button>

          <button
            className={`nav-tab ${activeTab === 'finance' ? 'active' : ''}`}
            onClick={() => setActiveTab('finance')}
          >
            <Wallet size={15} />
            <span>Finance</span>
          </button>
        </nav>

        <div className="topbar-actions">
          <button
            className={`sync-pill ${sbConnected ? 'connected' : ''}`}
            onClick={() => setShowSbSettings(true)}
            title="Supabase Cloud Sync Settings"
          >
            <span className="sync-dot" />
            <Cloud size={13} />
            <span>{sbConnected ? 'Synced' : 'Local'}</span>
          </button>

          <button
            className={`icon-btn ${unreadNotifs.length > 0 ? 'has-alert' : ''}`}
            onClick={() => setShowNotifs(true)}
            title="Notifications"
          >
            <Bell size={18} />
            {unreadNotifs.length > 0 && (
              <span className="notif-badge-dot">{unreadNotifs.length}</span>
            )}
          </button>

          <div className="user-pill">
            <div
              className="user-avatar"
              style={{
                background:
                  currentUserId === 'prachi'
                    ? 'linear-gradient(135deg,#7c3aed,#ec4899)'
                    : 'linear-gradient(135deg,#2563eb,#06b6d4)',
              }}
            >
              {USERS[currentUserId].initials}
            </div>
            <span>{USERS[currentUserId].shortName}</span>
          </div>

          <button className="btn btn-outline btn-sm" onClick={handleLogout} title="Log out">
            <LogOut size={14} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        {/* Pinned Unread SOS Banners */}
        {unreadSos.map((n) => (
          <div key={n.id} className="banner banner-sos">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Siren size={22} />
              <div>
                <strong>{n.title}</strong>
                <div style={{ fontSize: 13 }}>{n.message}</div>
              </div>
            </div>
            <button
              className="btn btn-outline btn-sm"
              style={{ background: '#fff', color: '#b91c1c', border: 'none' }}
              onClick={() => markNotifRead(n.id, 'acknowledged', 'acknowledged')}
            >
              Acknowledge SOS
            </button>
          </div>
        ))}

        {/* Persistent Unread Notification Strip (stays until marked read / acknowledged) */}
        {unreadNonSos.length > 0 && (
          <div className="banner banner-notif">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={18} color="#2563eb" />
              <span>
                You have <strong>{unreadNonSos.length} unread notification{unreadNonSos.length > 1 ? 's' : ''}</strong>:{' '}
                <strong>{unreadNonSos[0].title}</strong>
                {unreadNonSos.length > 1 ? ` (+${unreadNonSos.length - 1} more)` : ''}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {(unreadNonSos[0].type === 'call_request' || unreadNonSos[0].type === 'activity_request') ? (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => setReviewNotif(unreadNonSos[0])}
                >
                  Mark Read & Respond
                </button>
              ) : (
                <button
                  className="btn btn-success btn-sm"
                  onClick={() => markNotifRead(unreadNonSos[0].id, 'acknowledged', 'acknowledged')}
                >
                  Acknowledge
                </button>
              )}
              <button className="btn btn-outline btn-sm" onClick={() => setShowNotifs(true)}>
                View All ({unreadNotifs.length})
              </button>
            </div>
          </div>
        )}

        {/* Active Tab View */}
        {(activeTab === 'prachi' || activeTab === 'shlok') && (
          <PersonTab
            key={activeTab}
            ownerId={activeTab}
            currentUserId={currentUserId}
            profiles={data.profiles}
            tasks={data.tasks}
            thoughtsMap={data.thoughts}
            splitDays={data.splitDays}
            nowDate={nowDate}
            onUpdateProfile={handleUpdateProfile}
            onSaveTask={handleSaveTask}
            onDeleteTask={handleDeleteTask}
            onToggleComplete={handleToggleComplete}
            onRescheduleTask={handleRescheduleTask}
            onSaveThought={handleSaveThought}
            onSendCallRequest={handleSendCallRequest}
            onSendActivityRequest={handleSendActivityRequest}
            onSendSos={handleSendSos}
            onMarkSplitPaid={handleMarkSplitPaid}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressTab
            tasks={data.tasks}
            profiles={data.profiles}
            currentUserId={currentUserId}
            nowDate={nowDate}
          />
        )}

        {activeTab === 'finance' && (
          <FinanceTab
            currentUserId={currentUserId}
            profiles={data.profiles}
            financeEntries={data.financeEntries}
            splitDays={data.splitDays}
            nowDate={nowDate}
            onAddFinanceEntry={handleAddFinanceEntry}
            onDeleteFinanceEntry={handleDeleteFinanceEntry}
            onCreateSplitDay={handleCreateSplitDay}
            onAddSplitExpense={handleAddSplitExpense}
            onDeleteSplitExpense={handleDeleteSplitExpense}
            onToggleSplitPaid={handleToggleSplitPaid}
            onDeleteSplitDay={handleDeleteSplitDay}
          />
        )}
      </main>

      {/* Drawers & Global Modals */}
      {showNotifs && (
        <NotificationsDrawer
          notifications={data.notifications}
          currentUserId={currentUserId}
          onMarkReadAndReview={(n) => {
            setShowNotifs(false);
            setReviewNotif(n);
          }}
          onAcknowledge={(id) => markNotifRead(id, 'acknowledged', 'acknowledged')}
          onClose={() => setShowNotifs(false)}
        />
      )}

      {reviewNotif && (
        <RequestActionModal
          notif={reviewNotif}
          todayStr={myTodayStr}
          onAccept={handleAcceptRequest}
          onReschedule={handleRescheduleRequest}
          onDecline={handleDeclineRequest}
          onClose={() => setReviewNotif(null)}
        />
      )}

      {showSbSettings && (
        <SupabaseSettingsModal
          config={sbConfig}
          isConnected={sbConnected}
          onSaveAndConnect={handleSaveAndConnectSupabase}
          onPushLocalToCloud={handlePushLocalToCloud}
          onDisconnect={handleDisconnectSupabase}
          onClose={() => setShowSbSettings(false)}
        />
      )}

      {/* Mobile Bottom Navigation Bar (shown on phones & narrow fold screens) */}
      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        <button
          className={`mobile-nav-btn ${activeTab === 'prachi' ? 'active' : ''}`}
          onClick={() => setActiveTab('prachi')}
        >
          <User size={19} />
          <span>Prachi</span>
        </button>
        <button
          className={`mobile-nav-btn ${activeTab === 'shlok' ? 'active' : ''}`}
          onClick={() => setActiveTab('shlok')}
        >
          <User size={19} />
          <span>Shlok</span>
        </button>
        <button
          className={`mobile-nav-btn ${activeTab === 'progress' ? 'active' : ''}`}
          onClick={() => setActiveTab('progress')}
        >
          <BarChart3 size={19} />
          <span>Progress</span>
        </button>
        <button
          className={`mobile-nav-btn ${activeTab === 'finance' ? 'active' : ''}`}
          onClick={() => setActiveTab('finance')}
        >
          <Wallet size={19} />
          <span>Finance</span>
        </button>
      </nav>

      {/* Toast Notifications */}
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'success' && <CheckCircle2 size={16} />}
            {t.type === 'error' && <AlertTriangle size={16} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
