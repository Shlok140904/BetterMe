import React, { useState } from 'react';
import {
  X,
  Bell,
  PhoneCall,
  CalendarPlus,
  Siren,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { USERS } from '../lib/constants';
import {
  formatFullDate,
  formatTimeDisplay,
  timeToMinutes,
  convertTimeBetweenTimezones,
} from '../lib/timeUtils';

const IST_TZ = 'Asia/Kolkata';
const UAE_TZ = 'Asia/Dubai';

function formatIstAndUae(dateStr, startTime, endTime) {
  if (!dateStr || !startTime || !endTime) return null;
  const uStart = convertTimeBetweenTimezones(dateStr, startTime, IST_TZ, UAE_TZ);
  const uEnd = convertTimeBetweenTimezones(dateStr, endTime, IST_TZ, UAE_TZ);
  const uaeText =
    uStart.dateStr === uEnd.dateStr
      ? `${formatTimeDisplay(uStart.timeStr)} – ${formatTimeDisplay(uEnd.timeStr)} UAE${uStart.dateStr !== dateStr ? ` (${formatFullDate(uStart.dateStr)})` : ''}`
      : `${formatFullDate(uStart.dateStr)} ${formatTimeDisplay(uStart.timeStr)} – ${formatFullDate(uEnd.dateStr)} ${formatTimeDisplay(uEnd.timeStr)} UAE`;
  return {
    istText: `${formatTimeDisplay(startTime)} – ${formatTimeDisplay(endTime)} IST`,
    uaeText,
  };
}

export function NotificationsDrawer({
  notifications,
  currentUserId,
  onMarkReadAndReview,
  onAcknowledge,
  onClose,
}) {
  const mine = notifications
    .filter((n) => n.recipientId === currentUserId)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

  const unread = mine.filter((n) => !n.isRead);
  const readHistory = mine.filter((n) => n.isRead);

  const renderIcon = (n) => {
    if (n.type === 'sos') return <Siren size={17} color="#dc2626" />;
    if (n.type === 'call_request') return <PhoneCall size={17} color="#2563eb" />;
    if (n.type === 'activity_request') return <CalendarPlus size={17} color="#7c3aed" />;
    if (n.type === 'response_accepted') return <CheckCircle2 size={17} color="#059669" />;
    if (n.type === 'response_declined') return <XCircle size={17} color="#dc2626" />;
    return <AlertTriangle size={17} color="#d97706" />;
  };

  const renderCard = (n) => {
    const sender = USERS[n.senderId]?.name || n.senderId;
    const isSos = n.type === 'sos';
    const isRequest = n.type === 'call_request' || n.type === 'activity_request';
    const isActionableUnread = !n.isRead && isRequest;

    return (
      <div
        key={n.id}
        className={`notif-item ${!n.isRead ? 'unread' : ''} ${isSos && !n.isRead ? 'sos' : ''}`}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {renderIcon(n)}
            <strong style={{ fontSize: 13.5, color: isSos ? '#991b1b' : '#0f172a' }}>
              {n.title}
            </strong>
          </div>
          {!n.isRead && (
            <span className={`chip ${isSos ? 'chip-red' : 'chip-blue'}`} style={{ fontSize: 10, padding: '1px 7px' }}>
              Unread
            </span>
          )}
        </div>

        <div style={{ fontSize: 12.5, color: '#475569' }}>
          From <strong>{sender}</strong>
          {n.callMode && ` • ${n.callMode.toUpperCase()}`}
          {n.eventDate && ` • ${formatFullDate(n.eventDate)}`}
          {n.startTime && n.endTime && (() => {
            if (isRequest) {
              const pair = formatIstAndUae(n.eventDate, n.startTime, n.endTime);
              return pair ? ` • ${pair.istText} (${pair.uaeText})` : '';
            }
            return ` (${formatTimeDisplay(n.startTime)} – ${formatTimeDisplay(n.endTime)})`;
          })()}
        </div>

        {n.message && (
          <div
            style={{
              fontSize: 12.5,
              background: 'rgba(255,255,255,0.75)',
              border: '1px solid #e2e8f0',
              borderRadius: 8,
              padding: '7px 9px',
              color: '#334155',
            }}
          >
            {n.message}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ fontSize: 11, color: '#94a3b8' }}>
            {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
          </span>

          {!n.isRead ? (
            isActionableUnread ? (
              <button
                className="btn btn-primary btn-xs"
                onClick={() => onMarkReadAndReview(n)}
              >
                Mark Read & Respond
              </button>
            ) : (
              <button
                className={`btn btn-xs ${isSos ? 'btn-danger' : 'btn-success'}`}
                onClick={() => onAcknowledge(n.id)}
              >
                Acknowledge
              </button>
            )
          ) : (
            <span className="chip" style={{ fontSize: 10.5, padding: '1px 7px' }}>
              {n.actionTaken ? n.actionTaken.toUpperCase() : 'READ'}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <Bell size={18} color="#2563eb" />
            <span>Notifications</span>
            {unread.length > 0 && (
              <span className="chip chip-red" style={{ fontSize: 11 }}>
                {unread.length} Unread
              </span>
            )}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {mine.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: 36, fontSize: 13.5 }}>
              No notifications yet. Requests and alerts from your partner will appear here and stay until acknowledged.
            </div>
          ) : (
            <>
              {unread.length > 0 && (
                <>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase', marginBottom: 8 }}>
                    Action Required ({unread.length})
                  </div>
                  {unread.map(renderCard)}
                </>
              )}
              {readHistory.length > 0 && (
                <>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase', marginTop: 14, marginBottom: 8 }}>
                    History ({readHistory.length})
                  </div>
                  {readHistory.slice(0, 20).map(renderCard)}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Box that opens immediately after marking a Call Request or Activity Request notification as read.
 * Offers the exact 3 options: Accept, Reschedule, Decline.
 * Rescheduling sends a new notification back to the sender with the exact same 3 options!
 */
export function RequestActionModal({
  notif,
  todayStr,
  onAccept,
  onReschedule,
  onDecline,
  onClose,
}) {
  const [mode, setMode] = useState('review'); // 'review' | 'reschedule' | 'decline'
  const [newDate, setNewDate] = useState(notif.eventDate || todayStr);
  const [newStart, setNewStart] = useState(notif.startTime || '19:00');
  const [newEnd, setNewEnd] = useState(notif.endTime || '19:30');
  const [comment, setComment] = useState('');
  const [err, setErr] = useState('');

  const senderName = USERS[notif.senderId]?.name || notif.senderId;
  const isCall = notif.type === 'call_request';

  const handleConfirmReschedule = (e) => {
    e.preventDefault();
    if (timeToMinutes(newEnd) <= timeToMinutes(newStart)) {
      setErr('End time must be after start time.');
      return;
    }
    setErr('');
    onReschedule(notif, {
      eventDate: newDate,
      startTime: newStart,
      endTime: newEnd,
      message: comment.trim(),
    });
  };

  const handleConfirmDecline = () => {
    onDecline(notif, comment.trim());
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            {isCall ? (
              <PhoneCall size={18} color="#2563eb" />
            ) : (
              <CalendarPlus size={18} color="#7c3aed" />
            )}
            <span>{notif.title}</span>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            <X size={17} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div
            style={{
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: 12,
              padding: 12,
              fontSize: 13.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
            }}
          >
            <div>
              <strong>From:</strong> {senderName}
            </div>
            <div>
              <strong>Type:</strong>{' '}
              {isCall
                ? `Call Request (${notif.callMode ? notif.callMode.toUpperCase() : 'SCHEDULED'})`
                : 'Activity Request'}
            </div>
            {notif.eventDate && (
              <div>
                <strong>Date:</strong> {formatFullDate(notif.eventDate)}
              </div>
            )}
            {notif.startTime && notif.endTime && (() => {
              const pair = formatIstAndUae(notif.eventDate, notif.startTime, notif.endTime);
              return (
                <>
                  <div>
                    <strong>Proposed Time (IST — Prachi):</strong> {pair ? pair.istText : `${formatTimeDisplay(notif.startTime)} – ${formatTimeDisplay(notif.endTime)} IST`}
                  </div>
                  {pair && (
                    <div>
                      <strong>Equivalent Time (UAE — Shlok):</strong> {pair.uaeText}
                    </div>
                  )}
                </>
              );
            })()}
            {notif.message && (
              <div style={{ marginTop: 4, color: '#334155', fontStyle: 'italic' }}>
                “{notif.message}”
              </div>
            )}
          </div>

          {mode === 'review' && (
            <p style={{ fontSize: 13, color: '#64748b' }}>
              Choose how to respond. If you <strong>Accept</strong>, it is automatically added to <strong>Prachi’s pie chart in IST</strong> and to <strong>Shlok’s pie chart in UAE time</strong> (any overlap turns <strong>red</strong> as a clash). If you <strong>Reschedule</strong>, {senderName} will receive a notification with Accept / Reschedule / Decline options!
            </p>
          )}

          {mode === 'reschedule' && (
            <form id="resched-req-form" onSubmit={handleConfirmReschedule} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {err && <div className="login-error">{err}</div>}
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label className="field-label">Propose New Date (IST — India Time)</label>
                <input type="date" className="input" value={newDate} onChange={(e) => setNewDate(e.target.value)} required />
              </div>
              <div className="form-grid-2">
                <div className="field-group" style={{ marginBottom: 0 }}>
                  <label className="field-label">From Time (IST)</label>
                  <input type="time" className="input" value={newStart} onChange={(e) => setNewStart(e.target.value)} required />
                </div>
                <div className="field-group" style={{ marginBottom: 0 }}>
                  <label className="field-label">To Time (IST)</label>
                  <input type="time" className="input" value={newEnd} onChange={(e) => setNewEnd(e.target.value)} required />
                </div>
              </div>
              {(() => {
                const pair = formatIstAndUae(newDate, newStart, newEnd);
                return pair ? (
                  <div
                    style={{
                      fontSize: 12.5,
                      color: '#1e3a8a',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      borderRadius: 10,
                      padding: 9,
                    }}
                  >
                    <strong>Prachi (IST):</strong> {pair.istText} &nbsp;•&nbsp;{' '}
                    <strong>Shlok (UAE):</strong> {pair.uaeText}
                  </div>
                ) : null;
              })()}
              <div className="field-group" style={{ marginBottom: 0 }}>
                <label className="field-label">Note / Reason (Optional)</label>
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="e.g., Busy then — can we do this time instead?"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </div>
            </form>
          )}

          {mode === 'decline' && (
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label">Reason for declining (Optional)</label>
              <textarea
                className="textarea"
                rows={2}
                placeholder="Let them know why..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
          )}
        </div>

        <div className="modal-footer" style={{ flexWrap: 'wrap' }}>
          {mode === 'review' && (
            <>
              <button className="btn btn-danger btn-sm" onClick={() => setMode('decline')}>
                <XCircle size={15} /> Decline
              </button>
              <button className="btn btn-warning btn-sm" onClick={() => setMode('reschedule')}>
                <RefreshCw size={15} /> Reschedule
              </button>
              <button
                className="btn btn-success btn-sm"
                onClick={() => onAccept(notif)}
              >
                <CheckCircle2 size={15} /> Accept
              </button>
            </>
          )}

          {mode === 'reschedule' && (
            <>
              <button className="btn btn-outline btn-sm" onClick={() => setMode('review')}>
                Back
              </button>
              <button type="submit" form="resched-req-form" className="btn btn-warning btn-sm">
                <RefreshCw size={15} /> Send Reschedule Proposal
              </button>
            </>
          )}

          {mode === 'decline' && (
            <>
              <button className="btn btn-outline btn-sm" onClick={() => setMode('review')}>
                Back
              </button>
              <button className="btn btn-danger btn-sm" onClick={handleConfirmDecline}>
                <XCircle size={15} /> Confirm Decline
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
