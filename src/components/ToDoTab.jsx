import React, { useMemo, useState } from 'react';
import {
  ListChecks,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Eye,
  Pencil,
  Calendar,
  X,
} from 'lucide-react';
import { USERS } from '../lib/constants';
import { addDays, formatFullDate, getNowInTimezone } from '../lib/timeUtils';

export default function ToDoTab({
  currentUserId,
  profiles,
  todos,
  nowDate,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
}) {
  const myTodayStr = getNowInTimezone(profiles[currentUserId].timezone, nowDate).dateStr;
  const [selectedDate, setSelectedDate] = useState(myTodayStr);
  const [pendingModalOwner, setPendingModalOwner] = useState(null); // 'shlok' | 'prachi' | null

  // Compute each person's own "today" in their own country timezone so overdue check is exact!
  const todayByUser = useMemo(
    () => ({
      shlok: getNowInTimezone(profiles.shlok.timezone, nowDate).dateStr,
      prachi: getNowInTimezone(profiles.prachi.timezone, nowDate).dateStr,
    }),
    [profiles.shlok.timezone, profiles.prachi.timezone, nowDate]
  );

  // Overdue pending to-dos: STRICTLY past days (todo.date < owner's today) and NOT done!
  const overdueByUser = useMemo(() => {
    const out = { shlok: [], prachi: [] };
    for (const td of todos || []) {
      if (td.completed) continue;
      const ownerToday = todayByUser[td.ownerId] || myTodayStr;
      if (td.date < ownerToday) {
        if (!out[td.ownerId]) out[td.ownerId] = [];
        out[td.ownerId].push(td);
      }
    }
    for (const k of ['shlok', 'prachi']) {
      out[k].sort((a, b) => b.date.localeCompare(a.date));
    }
    return out;
  }, [todos, todayByUser, myTodayStr]);

  const columnsOrder = useMemo(() => ['shlok', 'prachi'], []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header + Date Picker */}
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 22,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <ListChecks size={23} color="#2563eb" />
            <span>Daily To Do List</span>
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>
            Fresh list every day. Edit your own column & view your partner’s list anytime. Warning ⚠️ appears only after a day ends with unchecked items.
          </p>
        </div>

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
          {selectedDate !== myTodayStr && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setSelectedDate(myTodayStr)}
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* 2 Columns: Shlok's To Do & Prachi's To Do */}
      <div className="todo-columns-grid">
        {columnsOrder.map((ownerId) => {
          const isMine = ownerId === currentUserId;
          const dayItems = (todos || []).filter(
            (td) => td.ownerId === ownerId && td.date === selectedDate
          );
          const doneCount = dayItems.filter((td) => td.completed).length;
          const overdueItems = overdueByUser[ownerId] || [];

          return (
            <TodoColumnCard
              key={ownerId}
              ownerId={ownerId}
              isMine={isMine}
              selectedDate={selectedDate}
              ownerTodayStr={todayByUser[ownerId]}
              items={dayItems}
              doneCount={doneCount}
              overdueCount={overdueItems.length}
              onAdd={(title) => onAddTodo(ownerId, selectedDate, title)}
              onToggle={(id) => onToggleTodo(id)}
              onDelete={(id) => onDeleteTodo(id)}
              onOpenPending={() => setPendingModalOwner(ownerId)}
            />
          );
        })}
      </div>

      {/* Modal showing which day & which to-do is still pending */}
      {pendingModalOwner && (
        <PendingTodosModal
          ownerId={pendingModalOwner}
          isMine={pendingModalOwner === currentUserId}
          overdueItems={overdueByUser[pendingModalOwner] || []}
          onToggleDone={(id) => onToggleTodo(id)}
          onJumpToDate={(d) => {
            setSelectedDate(d);
            setPendingModalOwner(null);
          }}
          onClose={() => setPendingModalOwner(null)}
        />
      )}
    </div>
  );
}

function TodoColumnCard({
  ownerId,
  isMine,
  selectedDate,
  ownerTodayStr,
  items,
  doneCount,
  overdueCount,
  onAdd,
  onToggle,
  onDelete,
  onOpenPending,
}) {
  const [text, setText] = useState('');
  const meta = USERS[ownerId];
  const isToday = selectedDate === ownerTodayStr;
  const isPastDay = selectedDate < ownerTodayStr;

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    onAdd(clean);
    setText('');
  };

  const pct = items.length ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        borderTop: `4px solid ${ownerId === 'prachi' ? '#7c3aed' : '#2563eb'}`,
      }}
    >
      {/* Column Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="user-avatar"
            style={{
              width: 36,
              height: 36,
              fontSize: 13,
              background:
                ownerId === 'prachi'
                  ? 'linear-gradient(135deg,#7c3aed,#ec4899)'
                  : 'linear-gradient(135deg,#2563eb,#06b6d4)',
            }}
          >
            {meta.initials}
          </div>
          <div>
            <div
              style={{
                fontWeight: 800,
                fontSize: 16.5,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span>{meta.shortName}'s To Do</span>
              {/* Warning icon ONLY when a past day has ended with pending unchecked items! */}
              {overdueCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenPending}
                  title="Click to see pending to-dos from past days"
                  style={{
                    border: '1.5px solid #f87171',
                    background: '#fef2f2',
                    color: '#dc2626',
                    borderRadius: 99,
                    padding: '3px 9px',
                    fontSize: 11.5,
                    fontWeight: 800,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    animation: 'pulseBorder 2s infinite',
                  }}
                >
                  <AlertTriangle size={14} />
                  <span>{overdueCount} Pending</span>
                </button>
              )}
            </div>
            <div
              style={{
                fontSize: 12,
                color: '#64748b',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 2,
                flexWrap: 'wrap',
              }}
            >
              <span>
                {formatFullDate(selectedDate)}
                {isToday ? ' • Today' : isPastDay ? ' • Past Day' : ' • Upcoming'}
              </span>
              <span className={`chip ${isMine ? 'chip-blue' : 'chip-purple'}`} style={{ fontSize: 10.5, padding: '1px 7px' }}>
                {isMine ? (
                  <>
                    <Pencil size={10} /> Editable
                  </>
                ) : (
                  <>
                    <Eye size={10} /> View Only
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <span className={`chip ${items.length > 0 && doneCount === items.length ? 'chip-green' : ''}`}>
          {doneCount}/{items.length} done ({pct}%)
        </span>
      </div>

      {/* Progress bar */}
      <div
        style={{
          height: 6,
          background: '#e2e8f0',
          borderRadius: 99,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: ownerId === 'prachi' ? '#7c3aed' : '#2563eb',
            transition: 'width 0.25s ease',
          }}
        />
      </div>

      {/* Add To-Do Input (ONLY owner can edit their own column!) */}
      {isMine && (
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
          <input
            className="input"
            placeholder={`Add a to-do for ${formatFullDate(selectedDate)}...`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            style={{ flex: 1 }}
          />
          <button type="submit" className="btn btn-primary" disabled={!text.trim()}>
            <Plus size={16} />
            <span>Add</span>
          </button>
        </form>
      )}

      {/* To-Do Items List */}
      {items.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '28px 14px',
            color: '#94a3b8',
            fontSize: 13.5,
            background: '#f8fafc',
            border: '1.5px dashed #cbd5e1',
            borderRadius: 12,
          }}
        >
          {isMine
            ? isToday
              ? 'Your list for today is blank — add your first to-do above!'
              : `No to-dos saved for ${formatFullDate(selectedDate)}.`
            : `No to-dos from ${meta.shortName} on ${formatFullDate(selectedDate)}.`}
        </div>
      ) : (
        <div className="task-list">
          {items.map((td) => {
            const isOverdueItem = !td.completed && td.date < ownerTodayStr;
            return (
              <div
                key={td.id}
                className={`task-row ${td.completed ? 'completed' : ''} ${isOverdueItem ? 'overdue' : ''}`}
                style={{ flexDirection: 'row', alignItems: 'center' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 11, minWidth: 0, flex: 1 }}>
                  {isMine ? (
                    <button
                      type="button"
                      onClick={() => onToggle(td.id)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        display: 'flex',
                        padding: 0,
                        flexShrink: 0,
                      }}
                      title={td.completed ? 'Mark not done' : 'Mark done'}
                    >
                      {td.completed ? (
                        <CheckCircle2 size={22} color="#059669" />
                      ) : (
                        <Circle size={22} color={isOverdueItem ? '#dc2626' : '#64748b'} />
                      )}
                    </button>
                  ) : td.completed ? (
                    <CheckCircle2 size={21} color="#059669" style={{ flexShrink: 0 }} />
                  ) : (
                    <Circle size={21} color={isOverdueItem ? '#dc2626' : '#94a3b8'} style={{ flexShrink: 0 }} />
                  )}

                  <span
                    style={{
                      fontSize: 14.5,
                      fontWeight: 600,
                      textDecoration: td.completed ? 'line-through' : 'none',
                      color: td.completed ? '#047857' : isOverdueItem ? '#b91c1c' : '#0f172a',
                      wordBreak: 'break-word',
                    }}
                  >
                    {td.title}
                  </span>

                  {isOverdueItem && (
                    <span
                      className="chip chip-red"
                      style={{ fontSize: 10, padding: '1px 6px', marginLeft: 'auto', flexShrink: 0 }}
                    >
                      Pending
                    </span>
                  )}
                </div>

                {isMine && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    style={{ color: '#dc2626', flexShrink: 0 }}
                    onClick={() => onDelete(td.id)}
                    title="Delete to-do"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PendingTodosModal({
  ownerId,
  isMine,
  overdueItems,
  onToggleDone,
  onJumpToDate,
  onClose,
}) {
  const meta = USERS[ownerId];

  // Group pending items by date (newest past date first)
  const grouped = useMemo(() => {
    const map = {};
    for (const td of overdueItems) {
      if (!map[td.date]) map[td.date] = [];
      map[td.date].push(td);
    }
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [overdueItems]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header" style={{ background: '#fef2f2' }}>
          <div className="modal-title" style={{ color: '#b91c1c' }}>
            <AlertTriangle size={19} color="#dc2626" />
            <span>Pending To-Dos — {meta.shortName}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {grouped.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#059669', padding: 24, fontWeight: 700 }}>
              All caught up! No pending to-dos from past days.
            </div>
          ) : (
            grouped.map(([dateStr, items]) => (
              <div
                key={dateStr}
                style={{
                  border: '1.5px solid #fecaca',
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: '#fff',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '9px 12px',
                    background: '#fef2f2',
                    borderBottom: '1px solid #fecaca',
                    fontSize: 13,
                    fontWeight: 700,
                    color: '#991b1b',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Calendar size={14} /> {formatFullDate(dateStr)} ({items.length})
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-xs"
                    onClick={() => onJumpToDate(dateStr)}
                  >
                    Open Day
                  </button>
                </div>

                <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {items.map((td) => (
                    <div
                      key={td.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        fontSize: 13.5,
                      }}
                    >
                      <span style={{ fontWeight: 600, color: '#0f172a', wordBreak: 'break-word' }}>
                        • {td.title}
                      </span>
                      {isMine && (
                        <button
                          type="button"
                          className="btn btn-success btn-xs"
                          style={{ flexShrink: 0 }}
                          onClick={() => onToggleDone(td.id)}
                        >
                          <CheckCircle2 size={12} /> Done
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
