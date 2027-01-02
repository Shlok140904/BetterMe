import React, { useState, useMemo } from 'react';
import {
  MapPin,
  Plus,
  Pencil,
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  PhoneCall,
  CalendarPlus,
  Siren,
  Sparkles,
  Trash2,
  RefreshCw,
  X,
  Globe,
  Wallet,
  Eye,
} from 'lucide-react';
import PieClock from './PieClock';
import ThoughtsModal from './ThoughtsModal';
import {
  USERS,
  LOCATION_PRESETS,
  ALL_TIMEZONES,
  getPartnerId,
} from '../lib/constants';
import {
  addDays,
  detectClashes,
  evaluateLiveSchedule,
  formatClockNow,
  formatDuration,
  formatFullDate,
  formatOffsetDifference,
  formatTimeDisplay,
  formatUtcOffset,
  timeToMinutes,
  convertTimeBetweenTimezones,
  calculateSplitDayBalance,
} from '../lib/timeUtils';

export default function PersonTab({
  ownerId,
  currentUserId,
  profiles,
  tasks,
  thoughtsMap,
  splitDays,
  nowDate,
  onUpdateProfile,
  onSaveTask,
  onDeleteTask,
  onToggleComplete,
  onRescheduleTask,
  onSaveThought,
  onSendCallRequest,
  onSendActivityRequest,
  onSendSos,
  onMarkSplitPaid,
}) {
  const isOwner = ownerId === currentUserId;
  const partnerId = getPartnerId(ownerId);
  const ownerMeta = USERS[ownerId];
  const ownerProfile = profiles[ownerId];
  const viewerProfile = profiles[currentUserId];

  const live = useMemo(
    () => evaluateLiveSchedule(tasks.filter((t) => t.ownerId === ownerId), ownerProfile.timezone, nowDate),
    [tasks, ownerId, ownerProfile.timezone, nowDate]
  );

  const [selectedDate, setSelectedDate] = useState(live.now.dateStr);
  const [activityPickMode, setActivityPickMode] = useState(false);

  // Modals
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [showTimetableModal, setShowTimetableModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [showThoughts, setShowThoughts] = useState(false);

  const requestCompleteOrUndo = (task) => {
    if (!task.completed) {
      setCompleteTarget(task);
    } else {
      onToggleComplete(task.id, { forceCompleted: false });
    }
  };

  // Partner request modals
  const [showCallModal, setShowCallModal] = useState(false);
  const [activitySlot, setActivitySlot] = useState(null); // { minStart, maxEnd }
  const [showSosModal, setShowSosModal] = useState(false);

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.ownerId === ownerId && t.date === selectedDate)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [tasks, ownerId, selectedDate]
  );

  const { clashIds, clashPairs } = useMemo(() => detectClashes(dayTasks), [dayTasks]);

  const completedCount = dayTasks.filter((t) => t.completed).length;
  const completionPct = dayTasks.length
    ? Math.round((completedCount / dayTasks.length) * 100)
    : 0;

  // Pending split-days owed balances (shown on user's own tab!)
  const pendingSplits = useMemo(() => {
    if (!isOwner) return [];
    return splitDays
      .filter((tile) => !tile.isPaid)
      .map((tile) => ({ tile, bal: calculateSplitDayBalance(tile) }))
      .filter((item) => !item.bal.isSettled);
  }, [isOwner, splitDays]);

  const ownerClockNow = formatClockNow(ownerProfile.timezone, nowDate);
  const viewerClockNow = formatClockNow(viewerProfile.timezone, nowDate);
  const tzDiff = formatOffsetDifference(ownerProfile.timezone, viewerProfile.timezone, nowDate);

  const isViewingOwnerToday = selectedDate === live.now.dateStr;

  const openAddTask = () => {
    setEditingTask(null);
    setShowTaskForm(true);
  };

  const openEditTask = (t) => {
    setEditingTask(t);
    setSelectedTask(null);
    setShowTaskForm(true);
  };

  const todayThoughtKey = `${ownerId}__${selectedDate}`;
  const hasThought =
    Boolean(thoughtsMap[todayThoughtKey]?.text?.trim()) ||
    Boolean(thoughtsMap[todayThoughtKey]?.drawingDataUrl) ||
    Boolean(thoughtsMap[todayThoughtKey]?.stickers?.length);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header Card with Name, Location & Live Cross-Country Time */}
      <div className="card tab-header-card">
        <div className="profile-heading">
          <div
            className="profile-avatar-lg"
            style={{
              background:
                ownerId === 'prachi'
                  ? 'linear-gradient(135deg,#7c3aed,#ec4899)'
                  : 'linear-gradient(135deg,#2563eb,#06b6d4)',
            }}
          >
            {ownerMeta.initials}
          </div>
          <div>
            <div className="profile-name-row">
              <h1 className="profile-name">{ownerMeta.name}</h1>
              <span className={`chip ${isOwner ? 'chip-blue' : 'chip-purple'}`}>
                {isOwner ? (
                  <>
                    <Pencil size={12} /> My Tab (Editable)
                  </>
                ) : (
                  <>
                    <Eye size={12} /> View Only
                  </>
                )}
              </span>
              {isOwner ? (
                <button
                  className="chip"
                  style={{ cursor: 'pointer', background: '#fff' }}
                  onClick={() => setShowLocationModal(true)}
                  title="Change your city, country & timezone"
                >
                  <MapPin size={12} color="#2563eb" />
                  <span>
                    {ownerProfile.city}, {ownerProfile.country}
                  </span>
                  <Pencil size={11} color="#64748b" />
                </button>
              ) : (
                <span className="chip">
                  <MapPin size={12} color="#7c3aed" />
                  {ownerProfile.city}, {ownerProfile.country}
                </span>
              )}
            </div>

            <div className="tz-strip">
              <span className="live-clock-pill">
                <Clock size={12} color="#fbbf24" />
                <span>
                  {ownerMeta.shortName}'s Time ({ownerProfile.country}): {ownerClockNow}
                </span>
                <span style={{ color: '#94a3b8', fontSize: 11 }}>
                  {formatUtcOffset(ownerProfile.timezone, nowDate)}
                </span>
              </span>

              {!isOwner && (
                <span className="chip chip-cyan">
                  <Globe size={12} />
                  Your Time ({viewerProfile.country}): {viewerClockNow} ({tzDiff})
                </span>
              )}
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Today in {ownerProfile.country}: <strong>{formatFullDate(live.now.dateStr)}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Date Selector & Owner Quick Actions */}
        <div className="date-controls">
          <button
            className="btn btn-outline btn-sm"
            onClick={() => setSelectedDate(addDays(selectedDate, -1))}
            title="Previous day"
          >
            <ChevronLeft size={16} />
          </button>
          <input
            type="date"
            className="input"
            style={{ width: 150, padding: '6px 10px', fontSize: 13 }}
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
          />
          <button
            className="btn btn-outline btn-sm"
            onClick={() => setSelectedDate(addDays(selectedDate, 1))}
            title="Next day"
          >
            <ChevronRight size={16} />
          </button>
          {!isViewingOwnerToday && (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setSelectedDate(live.now.dateStr)}
            >
              Today
            </button>
          )}
          {isOwner && (
            <>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setShowTimetableModal(true)}
                title="Edit Timetable"
              >
                <Pencil size={14} />
                <span>Edit Timetable</span>
              </button>
              <button className="btn btn-primary btn-sm" onClick={openAddTask}>
                <Plus size={16} />
                <span>Add Task</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Pending Split Days Owed Banner (shown on respective user's tab) */}
      {isOwner && pendingSplits.length > 0 && (
        <div className="banner banner-owe">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800 }}>
              <Wallet size={16} />
              <span>Pending Split Days Settlement{pendingSplits.length > 1 ? 's' : ''}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {pendingSplits.map(({ tile, bal }) => {
                const fromName = USERS[bal.from].shortName;
                const toName = USERS[bal.to].shortName;
                return (
                  <div
                    key={tile.id}
                    style={{
                      background: 'rgba(255,255,255,0.85)',
                      border: '1px solid #f59e0b',
                      borderRadius: 10,
                      padding: '5px 10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 12.5,
                    }}
                  >
                    <span>
                      <strong>{tile.date}</strong>
                      {tile.title ? ` (${tile.title})` : ''}:{' '}
                      <strong>{fromName}</strong> has to pay <strong>{toName}</strong>{' '}
                      <strong style={{ color: '#b91c1c' }}>
                        {bal.amount.toFixed(2)} {tile.currency}
                      </strong>
                    </span>
                    <button
                      className="btn btn-success btn-xs"
                      onClick={() => onMarkSplitPaid(tile.id)}
                    >
                      Mark Paid
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Ongoing Activity Card (Top of the Pie Chart — Country Timezone Accurate!) */}
      <div className="ongoing-card">
        <div>
          <div className="ongoing-label">
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 99,
                background: live.ongoing.length ? '#34d399' : '#94a3b8',
                display: 'inline-block',
              }}
            />
            <span>
              Ongoing Activity Now ({ownerProfile.city}, {ownerProfile.country} • {ownerClockNow})
            </span>
          </div>
          {live.ongoing.length > 0 ? (
            <>
              <div className="ongoing-title">
                {live.ongoing.map((t) => t.title).join(' / ')}
                {live.ongoing.length > 1 && (
                  <span
                    className="chip chip-red"
                    style={{ marginLeft: 10, verticalAlign: 'middle', fontSize: 11 }}
                  >
                    CLASH
                  </span>
                )}
              </div>
              <div className="ongoing-sub">
                {live.ongoing.map((t) => (
                  <span key={t.id} style={{ marginRight: 14 }}>
                    {formatTimeDisplay(t.startTime)} – {formatTimeDisplay(t.endTime)}
                    {t.completed ? ' • Completed ✓' : ''}
                    {t.completed && t.completionComment ? ` — “${t.completionComment}”` : ''}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="ongoing-title">Free / No ongoing task right now</div>
              <div className="ongoing-sub">
                Unplanned grey time in {ownerMeta.shortName}'s {ownerProfile.country} schedule.
              </div>
            </>
          )}
        </div>

        <div>
          <div className="ongoing-label">Next Scheduled Task</div>
          {live.nextTask ? (
            <>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{live.nextTask.title}</div>
              <div className="ongoing-sub">
                {formatTimeDisplay(live.nextTask.startTime)} – {formatTimeDisplay(live.nextTask.endTime)} (
                {formatDuration(live.nextTask.startTime, live.nextTask.endTime)})
              </div>
            </>
          ) : (
            <div className="ongoing-sub">No more tasks scheduled today in {ownerProfile.country}.</div>
          )}
        </div>

        <div className="progress-ring-box">
          <svg width="52" height="52" viewBox="0 0 52 52">
            <circle cx="26" cy="26" r="21" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="5" />
            <circle
              cx="26"
              cy="26"
              r="21"
              fill="none"
              stroke="#34d399"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${(completionPct / 100) * 131.95} 131.95`}
              transform="rotate(-90 26 26)"
            />
          </svg>
          <div>
            <div className="progress-pct">{completionPct}%</div>
            <div style={{ fontSize: 11.5, color: '#cbd5e1' }}>
              {completedCount}/{dayTasks.length} tasks done
            </div>
          </div>
        </div>
      </div>

      {/* Below ongoing card: small red overdue undone tasks with Reschedule / Mark Complete */}
      {isOwner && live.allOverdue.length > 0 && (
        <div className="overdue-list">
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              color: '#b91c1c',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <AlertTriangle size={13} />
            <span>Past Deadline — Not Completed ({live.allOverdue.length})</span>
          </div>
          {live.allOverdue.slice(0, 6).map((t) => (
            <div key={t.id} className="overdue-item">
              <div>
                <strong>{t.title}</strong>{' '}
                <span style={{ color: '#991b1b' }}>
                  ({t.date !== live.now.dateStr ? `${t.date} • ` : ''}
                  {formatTimeDisplay(t.startTime)} – {formatTimeDisplay(t.endTime)})
                </span>
                {t.rescheduleCount > 0 && (
                  <span style={{ marginLeft: 6, fontSize: 11, color: '#b45309' }}>
                    • Rescheduled {t.rescheduleCount}×
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className="btn btn-warning btn-xs"
                  onClick={() => setRescheduleTarget(t)}
                >
                  <RefreshCw size={11} /> Reschedule
                </button>
                <button
                  className="btn btn-success btn-xs"
                  onClick={() => requestCompleteOrUndo(t)}
                >
                  <CheckCircle2 size={11} /> Mark Complete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Clash Alert Banner */}
      {clashPairs.length > 0 && (
        <div className="banner banner-clash">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} color="#dc2626" />
            <div>
              <strong>Schedule Clash Detected on {formatFullDate(selectedDate)}!</strong>
              <div style={{ fontSize: 12.5, marginTop: 2 }}>
                {clashPairs.map(([a, b], i) => (
                  <span key={i} style={{ marginRight: 12 }}>
                    <strong>{a.title}</strong> overlaps with <strong>{b.title}</strong>
                  </span>
                ))}
                {isOwner
                  ? '— Click any red section on the pie chart to adjust timings.'
                  : `— ${ownerMeta.shortName} can edit timings in their tab.`}
              </div>
            </div>
          </div>
          {isOwner && (
            <button
              className="btn btn-danger btn-sm"
              onClick={() => setShowTimetableModal(true)}
            >
              Fix Clashes
            </button>
          )}
        </div>
      )}

      {/* Activity Request Pick Mode Banner */}
      {!isOwner && activityPickMode && (
        <div className="banner banner-pick">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CalendarPlus size={18} color="#0284c7" />
            <span>
              <strong>Activity Request Mode Active:</strong> Click any dashed{' '}
              <strong>grey (unplanned) area</strong> on {ownerMeta.shortName}'s pie charts for{' '}
              <strong>{formatFullDate(selectedDate)}</strong> to request an activity.
            </span>
          </div>
          <button
            className="btn btn-outline btn-sm"
            onClick={() => setActivityPickMode(false)}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Main 2-Clock Pie Chart Section */}
      <div className="card">
        <div className="clocks-toolbar">
          <div>
            <div className="card-title">
              <span>24-Hour Daily Schedule — {formatFullDate(selectedDate)}</span>
              {isViewingOwnerToday && (
                <span className="chip chip-amber" style={{ fontSize: 11 }}>
                  Gold hand = {ownerMeta.shortName}'s live time ({ownerClockNow})
                </span>
              )}
            </div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              All times shown in {ownerProfile.city}, {ownerProfile.country} timezone ({formatUtcOffset(ownerProfile.timezone, nowDate)})
            </div>
          </div>

          {isOwner && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => setShowTimetableModal(true)}
                title="Edit tasks"
              >
                <Pencil size={14} /> Edit
              </button>
              <button
                className="btn btn-cyan btn-sm"
                onClick={openAddTask}
                title="Add new task"
              >
                <Plus size={15} /> Add Task
              </button>
            </div>
          )}
        </div>

        <div className="clocks-grid">
          <PieClock
            title="1 – 12 Hours (AM / Morning)"
            subtitle="12:00 AM – 12:00 PM"
            rangeStartMin={0}
            rangeEndMin={720}
            tasks={dayTasks}
            clashIds={clashIds}
            currentMinutesOfDay={isViewingOwnerToday ? live.now.minutesOfDay : null}
            onTaskClick={(t) => setSelectedTask(t)}
            pickGreyMode={!isOwner && activityPickMode}
            onGreySlotClick={(minStart, maxEnd) => {
              setActivitySlot({ minStart, maxEnd });
              setActivityPickMode(false);
            }}
            isPM={false}
          />
          <PieClock
            title="13 – 24 Hours (PM / Afternoon & Night)"
            subtitle="12:00 PM – 12:00 AM"
            rangeStartMin={720}
            rangeEndMin={1440}
            tasks={dayTasks}
            clashIds={clashIds}
            currentMinutesOfDay={isViewingOwnerToday ? live.now.minutesOfDay : null}
            onTaskClick={(t) => setSelectedTask(t)}
            pickGreyMode={!isOwner && activityPickMode}
            onGreySlotClick={(minStart, maxEnd) => {
              setActivitySlot({ minStart, maxEnd });
              setActivityPickMode(false);
            }}
            isPM={true}
          />
        </div>

        <div className="clock-legend">
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: '#cbd5e1' }} /> Unplanned (Grey)
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: '#06b6d4', borderColor: '#0f172a' }} /> Planned Task (Cyan Blue)
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: 'linear-gradient(135deg,#10b981,#047857)' }} /> Completed (Green Shades)
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: '#ef4444' }} /> Time Clash (Red)
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: '#f59e0b', borderRadius: 99 }} /> Live Current Time
          </span>
        </div>

        {/* Partner View: 3 Required Buttons Below the 2 Pie Charts */}
        {!isOwner && (
          <div className="partner-actions">
            <button
              className="partner-action-btn partner-action-call"
              onClick={() => setShowCallModal(true)}
            >
              <PhoneCall size={20} />
              <span>Call Request</span>
            </button>

            <button
              className={`partner-action-btn partner-action-activity ${activityPickMode ? 'active' : ''}`}
              onClick={() => setActivityPickMode((v) => !v)}
            >
              <CalendarPlus size={20} />
              <span>{activityPickMode ? 'Click a Grey Area Above…' : 'Activity Request'}</span>
            </button>

            <button
              className="partner-action-btn partner-action-sos"
              onClick={() => setShowSosModal(true)}
            >
              <Siren size={20} />
              <span>SOS</span>
            </button>
          </div>
        )}
      </div>

      {/* Day Task Summary List */}
      <div className="card">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div className="card-title">
            <span>Schedule List — {formatFullDate(selectedDate)}</span>
            <span className="chip">{dayTasks.length} tasks</span>
          </div>
          {isOwner && (
            <button className="btn btn-outline btn-sm" onClick={openAddTask}>
              <Plus size={14} /> Add Task
            </button>
          )}
        </div>

        {dayTasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 12px', color: '#94a3b8', fontSize: 13.5 }}>
            No tasks scheduled for {formatFullDate(selectedDate)} yet.
            {isOwner && (
              <div style={{ marginTop: 10 }}>
                <button className="btn btn-primary btn-sm" onClick={openAddTask}>
                  <Plus size={14} /> Plan Your First Task
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="task-list">
            {dayTasks.map((t) => {
              const isClash = clashIds.has(t.id);
              const isPastUndone =
                !t.completed &&
                (t.date < live.now.dateStr ||
                  (t.date === live.now.dateStr && timeToMinutes(t.endTime) <= live.now.minutesOfDay));
              return (
                <div
                  key={t.id}
                  className={`task-row ${t.completed ? 'completed' : ''} ${isClash ? 'clash' : ''} ${isPastUndone ? 'overdue' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                    {isOwner ? (
                      <button
                        onClick={() => requestCompleteOrUndo(t)}
                        style={{ border: 'none', background: 'transparent', display: 'flex', padding: 0 }}
                        title={t.completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {t.completed ? (
                          <CheckCircle2 size={21} color="#059669" />
                        ) : (
                          <Circle size={21} color={isClash ? '#dc2626' : '#06b6d4'} />
                        )}
                      </button>
                    ) : (
                      <span
                        className="task-dot"
                        style={{
                          background: isClash ? '#ef4444' : t.completed ? '#10b981' : '#06b6d4',
                        }}
                      />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          textDecoration: t.completed ? 'line-through' : 'none',
                          color: t.completed ? '#047857' : isClash ? '#991b1b' : '#0f172a',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>{t.title}</span>
                        {t.category === 'call' && (
                          <span className="chip chip-blue" style={{ padding: '1px 7px', fontSize: 10.5 }}>
                            Call
                          </span>
                        )}
                        {t.category === 'activity' && (
                          <span className="chip chip-purple" style={{ padding: '1px 7px', fontSize: 10.5 }}>
                            Shared Activity
                          </span>
                        )}
                        {isClash && (
                          <span className="chip chip-red" style={{ padding: '1px 7px', fontSize: 10.5 }}>
                            Clash
                          </span>
                        )}
                        {isPastUndone && !isClash && (
                          <span className="chip chip-red" style={{ padding: '1px 7px', fontSize: 10.5 }}>
                            Overdue
                          </span>
                        )}
                        {t.rescheduleCount > 0 && (
                          <span className="chip chip-amber" style={{ padding: '1px 7px', fontSize: 10.5 }}>
                            Rescheduled {t.rescheduleCount}×
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                        {formatTimeDisplay(t.startTime)} – {formatTimeDisplay(t.endTime)} (
                        {formatDuration(t.startTime, t.endTime)})
                        {t.notes ? ` • ${t.notes}` : ''}
                      </div>
                      {t.completed && t.completionComment && (
                        <div
                          style={{
                            marginTop: 6,
                            fontSize: 12.5,
                            color: '#065f46',
                            background: '#d1fae5',
                            border: '1px solid #a7f3d0',
                            borderRadius: 8,
                            padding: '5px 9px',
                            display: 'inline-block',
                          }}
                        >
                          <strong>Completion comment:</strong> {t.completionComment}
                        </div>
                      )}
                    </div>
                  </div>

                  {isOwner && (
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      {t.completed && (
                        <button
                          className="btn btn-outline btn-xs"
                          onClick={() => setCompleteTarget(t)}
                          title="Add or edit completion comment"
                        >
                          {t.completionComment ? 'Edit Comment' : 'Add Comment'}
                        </button>
                      )}
                      <button
                        className="btn btn-outline btn-xs"
                        onClick={() => setRescheduleTarget(t)}
                        title="Reschedule"
                      >
                        <RefreshCw size={12} /> Reschedule
                      </button>
                      <button
                        className="btn btn-outline btn-xs"
                        onClick={() => openEditTask(t)}
                        title="Edit"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        className="btn btn-ghost btn-xs"
                        style={{ color: '#dc2626' }}
                        onClick={() => onDeleteTask(t.id)}
                        title="Delete"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Thoughts of the Day Section (Editable on own tab, View-Only on partner's tab) */}
      <div className="thoughts-trigger">
        <div>
          <div
            style={{
              fontSize: 17,
              fontWeight: 800,
              color: '#4c1d95',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <Sparkles size={20} color="#7c3aed" />
            <span>
              {isOwner ? 'Thoughts of the Day' : `${ownerMeta.shortName}'s Thoughts of the Day`}
            </span>
            {!isOwner && (
              <span className="chip chip-purple" style={{ fontSize: 11 }}>
                <Eye size={11} /> View Only
              </span>
            )}
            {hasThought && (
              <span className="chip chip-green" style={{ fontSize: 11 }}>
                Entry Saved for {selectedDate}
              </span>
            )}
          </div>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>
            {isOwner
              ? 'Write freely, draw doodles, add stickers & all emojis. Today’s page stays saved, tomorrow opens blank, and you can browse any past date!'
              : `Read ${ownerMeta.shortName}'s daily notebook, drawings, stickers & past dates (view-only).`}
          </p>
        </div>
        <button
          className="btn btn-purple btn-lg"
          onClick={() => setShowThoughts(true)}
        >
          {isOwner ? <Sparkles size={17} /> : <Eye size={17} />}
          <span>{isOwner ? 'Open Daily Notepad' : `View ${ownerMeta.shortName}'s Notebook`}</span>
        </button>
      </div>

      {/* ==================== MODALS ==================== */}

      {showLocationModal && (
        <LocationModal
          profile={ownerProfile}
          onSave={(updated) => {
            onUpdateProfile(ownerId, updated);
            setShowLocationModal(false);
          }}
          onClose={() => setShowLocationModal(false)}
        />
      )}

      {showTaskForm && (
        <TaskFormModal
          ownerId={ownerId}
          initialDate={selectedDate}
          editingTask={editingTask}
          onSave={(taskObj) => {
            onSaveTask(taskObj);
            setSelectedDate(taskObj.date);
            setShowTaskForm(false);
            setEditingTask(null);
          }}
          onClose={() => {
            setShowTaskForm(false);
            setEditingTask(null);
          }}
        />
      )}

      {showTimetableModal && (
        <TimetableEditorModal
          date={selectedDate}
          tasks={dayTasks}
          clashIds={clashIds}
          onEdit={(t) => {
            setShowTimetableModal(false);
            openEditTask(t);
          }}
          onReschedule={(t) => {
            setShowTimetableModal(false);
            setRescheduleTarget(t);
          }}
          onToggleComplete={(taskObj) => {
            setShowTimetableModal(false);
            requestCompleteOrUndo(taskObj);
          }}
          onDelete={onDeleteTask}
          onAdd={() => {
            setShowTimetableModal(false);
            openAddTask();
          }}
          onClose={() => setShowTimetableModal(false)}
        />
      )}

      {selectedTask && (
        <TaskDetailsModal
          task={tasks.find((x) => x.id === selectedTask.id) || selectedTask}
          isOwner={isOwner}
          isClash={clashIds.has(selectedTask.id)}
          onToggleComplete={(taskObj) => {
            setSelectedTask(null);
            requestCompleteOrUndo(taskObj);
          }}
          onEditComment={(taskObj) => {
            setSelectedTask(null);
            setCompleteTarget(taskObj);
          }}
          onEdit={(t) => openEditTask(t)}
          onReschedule={(t) => {
            setSelectedTask(null);
            setRescheduleTarget(t);
          }}
          onDelete={(id) => {
            onDeleteTask(id);
            setSelectedTask(null);
          }}
          onClose={() => setSelectedTask(null)}
        />
      )}

      {rescheduleTarget && (
        <RescheduleTaskModal
          task={rescheduleTarget}
          onConfirm={(newDate, newStart, newEnd) => {
            onRescheduleTask(rescheduleTarget.id, newDate, newStart, newEnd);
            setSelectedDate(newDate);
            setRescheduleTarget(null);
          }}
          onClose={() => setRescheduleTarget(null)}
        />
      )}

      {completeTarget && (
        <CompleteTaskModal
          task={completeTarget}
          onConfirm={(comment) => {
            onToggleComplete(completeTarget.id, {
              forceCompleted: true,
              comment,
              commentOnly: completeTarget.completed,
            });
            setCompleteTarget(null);
          }}
          onClose={() => setCompleteTarget(null)}
        />
      )}

      {showThoughts && (
        <ThoughtsModal
          ownerName={ownerMeta.name}
          ownerId={ownerId}
          initialDate={selectedDate}
          todayStr={live.now.dateStr}
          thoughtsMap={thoughtsMap}
          onSaveThought={onSaveThought}
          readOnly={!isOwner}
          onClose={() => setShowThoughts(false)}
        />
      )}

      {showCallModal && (
        <CallRequestModal
          partnerName={ownerMeta.name}
          partnerProfile={ownerProfile}
          viewerProfile={viewerProfile}
          defaultDate={selectedDate}
          onSubmit={(payload) => {
            onSendCallRequest(payload);
            setShowCallModal(false);
          }}
          onClose={() => setShowCallModal(false)}
        />
      )}

      {activitySlot && (
        <ActivityRequestModal
          partnerName={ownerMeta.name}
          partnerProfile={ownerProfile}
          viewerProfile={viewerProfile}
          date={selectedDate}
          minStart={activitySlot.minStart}
          maxEnd={activitySlot.maxEnd}
          onSubmit={(payload) => {
            onSendActivityRequest(payload);
            setActivitySlot(null);
          }}
          onClose={() => setActivitySlot(null)}
        />
      )}

      {showSosModal && (
        <SosModal
          partnerName={ownerMeta.name}
          onSubmit={(msg) => {
            onSendSos(msg);
            setShowSosModal(false);
          }}
          onClose={() => setShowSosModal(false)}
        />
      )}
    </div>
  );
}

// ==================== SUB-MODALS ====================

function LocationModal({ profile, onSave, onClose }) {
  const [city, setCity] = useState(profile.city);
  const [country, setCountry] = useState(profile.country);
  const [timezone, setTimezone] = useState(profile.timezone);

  const applyPreset = (p) => {
    setCity(p.city);
    setCountry(p.country);
    setTimezone(p.timezone);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <MapPin size={18} color="#2563eb" /> Set Your Location & Timezone
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={17} />
          </button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 13, color: '#64748b', marginBottom: 14 }}>
            Your daily clocks and current activity will automatically convert to this country's real-time clock when your partner views your tab.
          </p>

          <div className="field-label" style={{ marginBottom: 8 }}>Quick City Presets</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
            {LOCATION_PRESETS.slice(0, 12).map((p) => (
              <button
                key={`${p.country}-${p.city}`}
                type="button"
                className={`btn btn-xs ${city === p.city && country === p.country ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => applyPreset(p)}
              >
                {p.flag} {p.city}, {p.country}
              </button>
            ))}
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label">City</label>
              <input className="input" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            <div className="field-group">
              <label className="field-label">Country</label>
              <input className="input" value={country} onChange={(e) => setCountry(e.target.value)} />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Timezone</label>
            <select className="select" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {ALL_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz} ({formatUtcOffset(tz)})
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: 10,
              padding: 10,
              fontSize: 13,
              color: '#1e3a8a',
            }}
          >
            Preview local time right now: <strong>{formatClockNow(timezone)}</strong> ({formatUtcOffset(timezone)})
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            onClick={() => onSave({ city: city.trim() || 'Dubai', country: country.trim() || 'UAE', timezone })}
          >
            Save Location
          </button>
        </div>
      </div>
    </div>
  );
}

function TaskFormModal({ ownerId, initialDate, editingTask, onSave, onClose }) {
  const [title, setTitle] = useState(editingTask?.title || '');
  const [date, setDate] = useState(editingTask?.date || initialDate);
  const [startTime, setStartTime] = useState(editingTask?.startTime || '09:00');
  const [endTime, setEndTime] = useState(editingTask?.endTime || '10:00');
  const [notes, setNotes] = useState(editingTask?.notes || '');
  const [err, setErr] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErr('Please enter a task title.');
      return;
    }
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setErr('End time must be after start time.');
      return;
    }
    onSave({
      id: editingTask?.id,
      ownerId,
      title: title.trim(),
      date,
      startTime,
      endTime,
      notes: notes.trim(),
      category: editingTask?.category || 'personal',
      completed: editingTask?.completed || false,
      rescheduleCount: editingTask?.rescheduleCount || 0,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            {editingTask ? <Pencil size={18} color="#2563eb" /> : <Plus size={18} color="#06b6d4" />}
            <span>{editingTask ? 'Edit Task' : 'Add New Task'}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={17} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {err && (
              <div className="login-error">
                <AlertTriangle size={15} /> {err}
              </div>
            )}
            <div className="field-group">
              <label className="field-label">Task Title</label>
              <input
                className="input"
                placeholder="e.g., Study, Gym, Work Meeting, Reading"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </div>
            <div className="field-group">
              <label className="field-label">Date</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label">From Time</label>
                <input type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label">To Time</label>
                <input type="time" className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>
            <div className="field-group">
              <label className="field-label">Notes (Optional)</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="Any extra details..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">
              {editingTask ? 'Save Changes' : 'Add to Pie Chart'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TaskDetailsModal({
  task,
  isOwner,
  isClash,
  onToggleComplete,
  onEditComment,
  onEdit,
  onReschedule,
  onDelete,
  onClose,
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <span>{task.title}</span>
            {task.completed && <span className="chip chip-green">Completed</span>}
            {isClash && <span className="chip chip-red">Clash</span>}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={17} /></button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 14, color: '#334155' }}>
            <strong>Date:</strong> {formatFullDate(task.date)}
          </div>
          <div style={{ fontSize: 14, color: '#334155' }}>
            <strong>Time:</strong> {formatTimeDisplay(task.startTime)} – {formatTimeDisplay(task.endTime)} ({formatDuration(task.startTime, task.endTime)})
          </div>
          {task.rescheduleCount > 0 && (
            <div style={{ fontSize: 13.5, color: '#b45309' }}>
              <strong>Rescheduled:</strong> {task.rescheduleCount} time{task.rescheduleCount > 1 ? 's' : ''}
            </div>
          )}
          {task.notes && (
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 10,
                fontSize: 13.5,
              }}
            >
              <strong style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 3 }}>
                Task Notes
              </strong>
              {task.notes}
            </div>
          )}
          {task.completed && task.completionComment && (
            <div
              style={{
                background: '#ecfdf5',
                border: '1px solid #a7f3d0',
                borderRadius: 10,
                padding: 10,
                fontSize: 13.5,
                color: '#065f46',
              }}
            >
              <strong style={{ fontSize: 12, color: '#047857', display: 'block', marginBottom: 3 }}>
                Completion Comment
              </strong>
              {task.completionComment}
            </div>
          )}
          {isClash && (
            <div className="banner banner-clash" style={{ padding: '8px 12px' }}>
              <AlertTriangle size={16} />
              <span>This task overlaps with another scheduled task. Consider rescheduling!</span>
            </div>
          )}
        </div>
        <div className="modal-footer" style={{ flexWrap: 'wrap' }}>
          {isOwner ? (
            <>
              <button
                className="btn btn-ghost btn-sm"
                style={{ color: '#dc2626', marginRight: 'auto' }}
                onClick={() => onDelete(task.id)}
              >
                <Trash2 size={14} /> Delete
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => onEdit(task)}>
                <Pencil size={14} /> Edit
              </button>
              <button className="btn btn-warning btn-sm" onClick={() => onReschedule(task)}>
                <RefreshCw size={14} /> Reschedule
              </button>
              {task.completed && (
                <button className="btn btn-outline btn-sm" onClick={() => onEditComment(task)}>
                  {task.completionComment ? 'Edit Comment' : 'Add Comment'}
                </button>
              )}
              <button
                className={`btn btn-sm ${task.completed ? 'btn-outline' : 'btn-success'}`}
                onClick={() => onToggleComplete(task)}
              >
                <CheckCircle2 size={15} />
                {task.completed ? 'Mark Incomplete' : 'Mark Complete'}
              </button>
            </>
          ) : (
            <button className="btn btn-outline" onClick={onClose}>Close</button>
          )}
        </div>
      </div>
    </div>
  );
}

function CompleteTaskModal({ task, onConfirm, onClose }) {
  const [comment, setComment] = useState(task.completionComment || '');
  const isEditing = Boolean(task.completed);

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(comment.trim());
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ background: '#ecfdf5' }}>
          <div className="modal-title" style={{ color: '#047857' }}>
            <CheckCircle2 size={19} color="#059669" />
            <span>{isEditing ? 'Completion Comment' : 'Mark Task Complete'}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={17} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 10,
                fontSize: 13.5,
              }}
            >
              <strong>{task.title}</strong>
              <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                {formatFullDate(task.date)} • {formatTimeDisplay(task.startTime)} – {formatTimeDisplay(task.endTime)}
              </div>
            </div>

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Comment (Optional — visible to both of you)</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder="e.g., Finished all chapters! Feeling great about this one."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-success">
              <CheckCircle2 size={15} />
              {isEditing ? 'Save Comment' : 'Save & Mark Complete'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function RescheduleTaskModal({ task, onConfirm, onClose }) {
  const [date, setDate] = useState(task.date);
  const [startTime, setStartTime] = useState(task.startTime);
  const [endTime, setEndTime] = useState(task.endTime);
  const [err, setErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setErr('End time must be after start time.');
      return;
    }
    onConfirm(date, startTime, endTime);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <RefreshCw size={18} color="#d97706" /> Reschedule “{task.title}”
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={17} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="modal-body">
            {err && <div className="login-error">{err}</div>}
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>
              After rescheduling, this task clears from overdue red alerts and logs reschedule #{(task.rescheduleCount || 0) + 1} in your Progress tab.
            </p>
            <div className="field-group">
              <label className="field-label">New Date</label>
              <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label">New From Time</label>
                <input type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label">New To Time</label>
                <input type="time" className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-warning">Confirm Reschedule</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TimetableEditorModal({
  date,
  tasks,
  clashIds,
  onEdit,
  onReschedule,
  onToggleComplete,
  onDelete,
  onAdd,
  onClose,
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Pencil size={18} color="#2563eb" /> Edit Timetable — {formatFullDate(date)}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={onAdd}>
              <Plus size={14} /> Add Task
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={17} /></button>
          </div>
        </div>
        <div className="modal-body">
          {tasks.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: 24 }}>
              No tasks for this date yet.
            </div>
          ) : (
            <div className="task-list">
              {tasks.map((t) => (
                <div
                  key={t.id}
                  className={`task-row ${t.completed ? 'completed' : ''} ${clashIds.has(t.id) ? 'clash' : ''}`}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {t.title}{' '}
                      {clashIds.has(t.id) && (
                        <span className="chip chip-red" style={{ fontSize: 10, padding: '1px 6px' }}>
                          CLASH
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>
                      {formatTimeDisplay(t.startTime)} – {formatTimeDisplay(t.endTime)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className={`btn btn-xs ${t.completed ? 'btn-outline' : 'btn-success'}`}
                      onClick={() => onToggleComplete(t)}
                    >
                      {t.completed ? 'Undo' : 'Complete'}
                    </button>
                    <button className="btn btn-warning btn-xs" onClick={() => onReschedule(t)}>
                      Reschedule
                    </button>
                    <button className="btn btn-outline btn-xs" onClick={() => onEdit(t)}>
                      Edit
                    </button>
                    <button
                      className="btn btn-ghost btn-xs"
                      style={{ color: '#dc2626' }}
                      onClick={() => onDelete(t.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}

function CallRequestModal({
  partnerName,
  partnerProfile,
  viewerProfile,
  defaultDate,
  onSubmit,
  onClose,
}) {
  const IST_TZ = 'Asia/Kolkata';
  const UAE_TZ = 'Asia/Dubai';
  const defaultIstDate =
    partnerProfile?.timezone === IST_TZ
      ? defaultDate
      : convertTimeBetweenTimezones(defaultDate, '12:00', partnerProfile.timezone, IST_TZ).dateStr;

  const [callMode, setCallMode] = useState('urgent'); // 'urgent' | 'anytime' | 'scheduled'
  const [date, setDate] = useState(defaultIstDate);
  const [startTime, setStartTime] = useState('19:00');
  const [endTime, setEndTime] = useState('19:30');
  const [message, setMessage] = useState('');

  const uaeStartConv =
    callMode === 'scheduled'
      ? convertTimeBetweenTimezones(date, startTime, IST_TZ, UAE_TZ)
      : null;
  const uaeEndConv =
    callMode === 'scheduled'
      ? convertTimeBetweenTimezones(date, endTime, IST_TZ, UAE_TZ)
      : null;

  const handleSend = (e) => {
    e.preventDefault();
    onSubmit({
      callMode,
      eventDate: date,
      startTime: callMode === 'scheduled' ? startTime : null,
      endTime: callMode === 'scheduled' ? endTime : null,
      message: message.trim(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <PhoneCall size={18} color="#2563eb" /> Call Request to {partnerName}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={17} /></button>
        </div>
        <form onSubmit={handleSend}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '10px 16px',
              background: '#eff6ff',
              borderBottom: '1px solid #bfdbfe',
              flexShrink: 0,
            }}
          >
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm">
              <PhoneCall size={14} /> Send Call Request
            </button>
          </div>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-grid-3">
              {[
                { id: 'urgent', label: 'Urgent', sub: 'Call ASAP' },
                { id: 'anytime', label: 'Anytime', sub: 'Flexible today' },
                { id: 'scheduled', label: 'Pick Time', sub: 'Select in IST' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCallMode(opt.id)}
                  style={{
                    border: callMode === opt.id ? '2px solid #2563eb' : '1.5px solid #e2e8f0',
                    background: callMode === opt.id ? '#eff6ff' : '#fff',
                    borderRadius: 12,
                    padding: '12px 8px',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 13.5, color: opt.id === 'urgent' ? '#dc2626' : '#0f172a' }}>
                    {opt.label}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#64748b' }}>{opt.sub}</div>
                </button>
              ))}
            </div>

            {callMode === 'scheduled' && (
              <>
                <div className="field-group" style={{ marginBottom: 0 }}>
                  <label className="field-label">Date (IST — India Time)</label>
                  <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                <div className="form-grid-2">
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label className="field-label">From Time (IST)</label>
                    <input type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                  </div>
                  <div className="field-group" style={{ marginBottom: 0 }}>
                    <label className="field-label">To Time (IST)</label>
                    <input type="time" className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                  </div>
                </div>
                {uaeStartConv && uaeEndConv && (
                  <div
                    style={{
                      fontSize: 12.5,
                      color: '#1e3a8a',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      padding: 10,
                      borderRadius: 10,
                      lineHeight: 1.5,
                    }}
                  >
                    <div>
                      <strong>Prachi (IST):</strong> {formatFullDate(date)}, {formatTimeDisplay(startTime)} – {formatTimeDisplay(endTime)}
                    </div>
                    <div>
                      <strong>Shlok (UAE):</strong>{' '}
                      {uaeStartConv.dateStr === uaeEndConv.dateStr
                        ? `${formatFullDate(uaeStartConv.dateStr)}, ${formatTimeDisplay(uaeStartConv.timeStr)} – ${formatTimeDisplay(uaeEndConv.timeStr)}`
                        : `${formatFullDate(uaeStartConv.dateStr)} ${formatTimeDisplay(uaeStartConv.timeStr)} – ${formatFullDate(uaeEndConv.dateStr)} ${formatTimeDisplay(uaeEndConv.timeStr)}`}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Message / Note (Optional)</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="e.g., Want to catch up about weekend plans!"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary">Send Call Request</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ActivityRequestModal({
  partnerName,
  partnerProfile,
  date,
  minStart,
  maxEnd,
  onSubmit,
  onClose,
}) {
  const IST_TZ = 'Asia/Kolkata';
  const UAE_TZ = 'Asia/Dubai';

  // Convert the clicked free grey slot on partner's chart into IST so ALL requests use IST
  const slotStartIst =
    partnerProfile.timezone === IST_TZ
      ? { dateStr: date, timeStr: minStart }
      : convertTimeBetweenTimezones(date, minStart, partnerProfile.timezone, IST_TZ);
  const slotEndIst =
    partnerProfile.timezone === IST_TZ
      ? { dateStr: date, timeStr: maxEnd }
      : convertTimeBetweenTimezones(date, maxEnd, partnerProfile.timezone, IST_TZ);

  const sameIstDay = slotStartIst.dateStr === slotEndIst.dateStr;
  const defaultEndMin = sameIstDay
    ? Math.min(timeToMinutes(slotEndIst.timeStr), timeToMinutes(slotStartIst.timeStr) + 60)
    : Math.min(1439, timeToMinutes(slotStartIst.timeStr) + 60);

  const [title, setTitle] = useState('Activity Together');
  const [eventDate, setEventDate] = useState(slotStartIst.dateStr);
  const [startTime, setStartTime] = useState(slotStartIst.timeStr);
  const [endTime, setEndTime] = useState(
    `${String(Math.floor(defaultEndMin / 60)).padStart(2, '0')}:${String(defaultEndMin % 60).padStart(2, '0')}`
  );
  const [comments, setComments] = useState('');
  const [err, setErr] = useState('');

  const uaeStartConv = convertTimeBetweenTimezones(eventDate, startTime, IST_TZ, UAE_TZ);
  const uaeEndConv = convertTimeBetweenTimezones(eventDate, endTime, IST_TZ, UAE_TZ);

  const handleSend = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setErr('Please enter an activity title.');
      return;
    }
    const s = timeToMinutes(startTime);
    const en = timeToMinutes(endTime);
    if (en <= s) {
      setErr('End time must be after start time.');
      return;
    }
    if (sameIstDay && eventDate === slotStartIst.dateStr) {
      if (s < timeToMinutes(slotStartIst.timeStr) || en > timeToMinutes(slotEndIst.timeStr)) {
        setErr(
          `Please stay inside the free grey window: ${formatTimeDisplay(slotStartIst.timeStr)} – ${formatTimeDisplay(slotEndIst.timeStr)} IST.`
        );
        return;
      }
    }
    onSubmit({
      title: title.trim(),
      eventDate,
      startTime,
      endTime,
      message: comments.trim(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <CalendarPlus size={18} color="#7c3aed" /> Request Activity with {partnerName}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={17} /></button>
        </div>
        <form onSubmit={handleSend}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '10px 16px',
              background: '#f5f3ff',
              borderBottom: '1px solid #ddd6fe',
              flexShrink: 0,
            }}
          >
            <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-purple btn-sm">
              <CalendarPlus size={14} /> Send Activity Request
            </button>
          </div>
          <div className="modal-body">
            {err && <div className="login-error">{err}</div>}
            <div className="banner banner-pick" style={{ marginBottom: 14, padding: '8px 12px' }}>
              <span>
                Free grey slot in <strong>IST</strong>:{' '}
                <strong>
                  {sameIstDay
                    ? `${formatFullDate(slotStartIst.dateStr)}, ${formatTimeDisplay(slotStartIst.timeStr)} – ${formatTimeDisplay(slotEndIst.timeStr)} IST`
                    : `${formatFullDate(slotStartIst.dateStr)} ${formatTimeDisplay(slotStartIst.timeStr)} – ${formatFullDate(slotEndIst.dateStr)} ${formatTimeDisplay(slotEndIst.timeStr)} IST`}
                </strong>
              </span>
            </div>
            <div className="field-group">
              <label className="field-label">Activity Title</label>
              <input
                className="input"
                placeholder="e.g., Movie Night, Study Session, Video Dinner"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                autoFocus
              />
            </div>
            <div className="field-group">
              <label className="field-label">Date (IST — India Time)</label>
              <input
                type="date"
                className="input"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>
            <div className="form-grid-2">
              <div className="field-group">
                <label className="field-label">Start Time (IST)</label>
                <input type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              </div>
              <div className="field-group">
                <label className="field-label">End Time (IST)</label>
                <input type="time" className="input" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              </div>
            </div>
            <div
              style={{
                fontSize: 12.5,
                color: '#4c1d95',
                background: '#f5f3ff',
                border: '1px solid #ddd6fe',
                padding: 10,
                borderRadius: 10,
                marginBottom: 12,
                lineHeight: 1.5,
              }}
            >
              <div>
                <strong>Prachi (IST):</strong> {formatFullDate(eventDate)}, {formatTimeDisplay(startTime)} – {formatTimeDisplay(endTime)}
              </div>
              <div>
                <strong>Shlok (UAE):</strong>{' '}
                {uaeStartConv.dateStr === uaeEndConv.dateStr
                  ? `${formatFullDate(uaeStartConv.dateStr)}, ${formatTimeDisplay(uaeStartConv.timeStr)} – ${formatTimeDisplay(uaeEndConv.timeStr)}`
                  : `${formatFullDate(uaeStartConv.dateStr)} ${formatTimeDisplay(uaeStartConv.timeStr)} – ${formatFullDate(uaeEndConv.dateStr)} ${formatTimeDisplay(uaeEndConv.timeStr)}`}
              </div>
            </div>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Comments</label>
              <textarea
                className="textarea"
                rows={3}
                placeholder="Add any details or message..."
                value={comments}
                onChange={(e) => setComments(e.target.value)}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-purple">Send Activity Request</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SosModal({ partnerName, onSubmit, onClose }) {
  const [msg, setMsg] = useState('Urgent! Please check BetterMe and call me right away.');
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ background: '#fef2f2' }}>
          <div className="modal-title" style={{ color: '#b91c1c' }}>
            <Siren size={20} color="#dc2626" /> Send SOS Alert to {partnerName}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={17} /></button>
        </div>
        <div className="modal-body">
          <p style={{ fontSize: 13.5, color: '#475569', marginBottom: 12 }}>
            This sends a high-priority red alert that stays pinned at the top of {partnerName}'s screen until they explicitly acknowledge it.
          </p>
          <div className="field-group" style={{ marginBottom: 0 }}>
            <label className="field-label">SOS Message</label>
            <textarea
              className="textarea"
              rows={3}
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
            />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={() => onSubmit(msg.trim())}>
            <Siren size={16} /> Send SOS Now
          </button>
        </div>
      </div>
    </div>
  );
}
