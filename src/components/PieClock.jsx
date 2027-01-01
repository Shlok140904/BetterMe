import React, { useState } from 'react';
import { COMPLETED_GREEN_SHADES } from '../lib/constants';
import {
  timeToMinutes,
  minutesToTime,
  formatTimeDisplay,
  getFreeSlots,
} from '../lib/timeUtils';

const CX = 190;
const CY = 190;
const R = 142;

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcWedge(cx, cy, r, startAngle, endAngle) {
  const sweep = endAngle - startAngle;
  if (sweep >= 359.95) {
    // Full circle path using two arcs
    const p1 = polarToCartesian(cx, cy, r, 0);
    const p2 = polarToCartesian(cx, cy, r, 180);
    return `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${r} ${r} 0 1 1 ${p2.x} ${p2.y} A ${r} ${r} 0 1 1 ${p1.x} ${p1.y} Z`;
  }
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = sweep > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

function describeAnnularArc(cx, cy, rOuter, rInner, startAngle, endAngle) {
  const sweep = endAngle - startAngle;
  if (sweep >= 359.95) {
    return describeArcWedge(cx, cy, rOuter, startAngle, endAngle);
  }
  const oStart = polarToCartesian(cx, cy, rOuter, endAngle);
  const oEnd = polarToCartesian(cx, cy, rOuter, startAngle);
  const iStart = polarToCartesian(cx, cy, rInner, startAngle);
  const iEnd = polarToCartesian(cx, cy, rInner, endAngle);
  const largeArc = sweep > 180 ? 1 : 0;
  return [
    `M ${oStart.x} ${oStart.y}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${oEnd.x} ${oEnd.y}`,
    `L ${iStart.x} ${iStart.y}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 1 ${iEnd.x} ${iEnd.y}`,
    'Z',
  ].join(' ');
}

export default function PieClock({
  title,
  subtitle,
  rangeStartMin, // 0 for AM (1-12), 720 for PM (13-24)
  rangeEndMin,   // 720 or 1440
  tasks,
  clashIds,
  currentMinutesOfDay, // null if not viewing owner's "today"
  onTaskClick,
  pickGreyMode = false,
  onGreySlotClick,
  isPM = false,
}) {
  const [hovered, setHovered] = useState(null);

  const visibleTasks = tasks
    .map((t) => {
      const s = Math.max(rangeStartMin, timeToMinutes(t.startTime));
      const e = Math.min(rangeEndMin, timeToMinutes(t.endTime));
      if (e <= s) return null;
      return { task: t, s, e };
    })
    .filter(Boolean)
    .sort((a, b) => a.s - b.s || a.e - b.e);

  const freeSlots = getFreeSlots(tasks, rangeStartMin, rangeEndMin);

  // Assign distinct green shade index for completed tasks so adjacent completed wedges stay distinguishable
  let greenIdx = 0;
  const greenColorMap = {};
  for (const item of visibleTasks) {
    if (item.task.completed) {
      greenColorMap[item.task.id] = COMPLETED_GREEN_SHADES[greenIdx % COMPLETED_GREEN_SHADES.length];
      greenIdx++;
    }
  }

  // Labels around clock rim: 12 at top, 1..11 clockwise (for PM: 24/12 at top, 13..23 clockwise)
  const hourTicks = [];
  for (let i = 0; i < 12; i++) {
    const angle = i * 30;
    const displayNum = isPM ? (i === 0 ? 12 : i + 12) : (i === 0 ? 12 : i);
    const labelPos = polarToCartesian(CX, CY, R + 22, angle);
    const tickOuter = polarToCartesian(CX, CY, R + 6, angle);
    const tickInner = polarToCartesian(CX, CY, R, angle);
    hourTicks.push({ i, angle, displayNum, labelPos, tickOuter, tickInner });
  }

  const showNowNeedle =
    currentMinutesOfDay !== null &&
    currentMinutesOfDay >= rangeStartMin &&
    currentMinutesOfDay < rangeEndMin;
  const nowAngle = showNowNeedle
    ? ((currentMinutesOfDay - rangeStartMin) / 720) * 360
    : 0;
  const nowTip = polarToCartesian(CX, CY, R + 8, nowAngle);

  return (
    <div className={`clock-panel ${pickGreyMode ? 'pick-mode' : ''}`}>
      <div className="clock-heading">{title}</div>
      <div className="clock-sub">{subtitle}</div>

      <svg viewBox="0 0 380 380" className="clock-svg" role="img" aria-label={title}>
        <defs>
          <filter id={`shadow-${isPM ? 'pm' : 'am'}`} x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.09" />
          </filter>
          <pattern id={`hatch-clash-${isPM ? 'pm' : 'am'}`} width="8" height="8" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#ef4444" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#fecaca" strokeWidth="2.5" strokeOpacity="0.55" />
          </pattern>
        </defs>

        {/* Base grey circle (unplanned time) */}
        <circle
          cx={CX}
          cy={CY}
          r={R}
          fill="#cbd5e1"
          stroke="#94a3b8"
          strokeWidth="2"
          filter={`url(#shadow-${isPM ? 'pm' : 'am'})`}
        />

        {/* Clickable free grey slots (highlighted during Activity Request mode) */}
        {freeSlots.map((slot, idx) => {
          const startAngle = ((slot.startMin - rangeStartMin) / 720) * 360;
          const endAngle = ((slot.endMin - rangeStartMin) / 720) * 360;
          const isHov = hovered?.type === 'free' && hovered.idx === idx;
          return (
            <path
              key={`free-${idx}`}
              d={describeArcWedge(CX, CY, R, startAngle, endAngle)}
              fill={
                pickGreyMode
                  ? isHov
                    ? '#94a3b8'
                    : '#cbd5e1'
                  : '#cbd5e1'
              }
              stroke={pickGreyMode ? '#06b6d4' : '#cbd5e1'}
              strokeWidth={pickGreyMode ? (isHov ? 2.5 : 1.5) : 0.5}
              strokeDasharray={pickGreyMode ? '5 3' : 'none'}
              style={{
                cursor: pickGreyMode ? 'pointer' : 'default',
                transition: 'fill 0.12s',
              }}
              onMouseEnter={() =>
                setHovered({
                  type: 'free',
                  idx,
                  label: pickGreyMode ? 'Click to request activity' : 'Free / Unplanned',
                  time: `${formatTimeDisplay(minutesToTime(slot.startMin))} – ${formatTimeDisplay(minutesToTime(slot.endMin))}`,
                })
              }
              onMouseLeave={() => setHovered(null)}
              onClick={() => {
                if (pickGreyMode && onGreySlotClick) {
                  onGreySlotClick(
                    minutesToTime(slot.startMin),
                    minutesToTime(slot.endMin)
                  );
                }
              }}
            />
          );
        })}

        {/* Task wedges */}
        {visibleTasks.map(({ task, s, e }) => {
          const startAngle = ((s - rangeStartMin) / 720) * 360;
          const endAngle = ((e - rangeStartMin) / 720) * 360;
          const isClash = clashIds?.has(task.id);
          const isCompleted = task.completed;
          const isHov = hovered?.type === 'task' && hovered.id === task.id;

          let fill = '#06b6d4'; // cyan blue for planned tasks
          if (isCompleted) fill = greenColorMap[task.id] || '#10b981';
          if (isClash) fill = `url(#hatch-clash-${isPM ? 'pm' : 'am'})`;

          const midAngle = (startAngle + endAngle) / 2;
          const sweep = endAngle - startAngle;
          const showInlineLabel = sweep >= 22;
          const labelPt = polarToCartesian(CX, CY, R * 0.62, midAngle);
          const shortTitle = task.title.length > 12 ? task.title.slice(0, 11) + '…' : task.title;

          return (
            <g key={task.id}>
              <path
                d={describeArcWedge(CX, CY, isHov ? R + 4 : R, startAngle, endAngle)}
                fill={fill}
                stroke={isClash ? '#7f1d1d' : '#0f172a'}
                strokeWidth={isClash ? 2.5 : 2}
                strokeLinejoin="round"
                style={{
                  cursor: 'pointer',
                  transition: 'all 0.14s ease',
                  opacity: isHov ? 0.96 : 0.94,
                }}
                onMouseEnter={() =>
                  setHovered({
                    type: 'task',
                    id: task.id,
                    label: task.title,
                    time: `${formatTimeDisplay(task.startTime)} – ${formatTimeDisplay(task.endTime)}`,
                    status: isClash
                      ? 'CLASH DETECTED'
                      : isCompleted
                      ? 'Completed'
                      : 'Planned',
                  })
                }
                onMouseLeave={() => setHovered(null)}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onTaskClick?.(task);
                }}
              />
              {showInlineLabel && (
                <text
                  x={labelPt.x}
                  y={labelPt.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#ffffff"
                  fontSize="11"
                  fontWeight="700"
                  style={{
                    pointerEvents: 'none',
                    textShadow: '0 1px 3px rgba(15,23,42,0.75)',
                  }}
                >
                  {shortTitle}
                </text>
              )}
            </g>
          );
        })}

        {/* Subtle radial hour guide lines */}
        {hourTicks.map(({ i, angle }) => {
          const p = polarToCartesian(CX, CY, R, angle);
          return (
            <line
              key={`guide-${i}`}
              x1={CX}
              y1={CY}
              x2={p.x}
              y2={p.y}
              stroke="#ffffff"
              strokeOpacity="0.28"
              strokeWidth={i % 3 === 0 ? 1.5 : 0.8}
              style={{ pointerEvents: 'none' }}
            />
          );
        })}

        {/* Outer ring & hour numbers */}
        <circle
          cx={CX}
          cy={CY}
          r={R}
          fill="none"
          stroke="#475569"
          strokeWidth="1.5"
          style={{ pointerEvents: 'none' }}
        />

        {hourTicks.map(({ i, displayNum, labelPos, tickOuter, tickInner }) => (
          <g key={`tick-${i}`} style={{ pointerEvents: 'none' }}>
            <line
              x1={tickInner.x}
              y1={tickInner.y}
              x2={tickOuter.x}
              y2={tickOuter.y}
              stroke="#334155"
              strokeWidth={i % 3 === 0 ? 2.5 : 1.4}
            />
            <text
              x={labelPos.x}
              y={labelPos.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill={i % 3 === 0 ? '#0f172a' : '#475569'}
              fontSize={i % 3 === 0 ? '13.5' : '11.5'}
              fontWeight={i % 3 === 0 ? '800' : '600'}
            >
              {displayNum}
            </text>
          </g>
        ))}

        {/* Small inner hub ring for clean clock aesthetic */}
        <circle cx={CX} cy={CY} r={16} fill="#ffffff" stroke="#475569" strokeWidth="2" style={{ pointerEvents: 'none' }} />
        <text
          x={CX}
          y={CY + 0.5}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="9"
          fontWeight="800"
          fill="#0f172a"
          style={{ pointerEvents: 'none' }}
        >
          {isPM ? 'PM' : 'AM'}
        </text>

        {/* Live current-time hand in owner's timezone */}
        {showNowNeedle && (
          <g style={{ pointerEvents: 'none' }}>
            <line
              x1={CX}
              y1={CY}
              x2={nowTip.x}
              y2={nowTip.y}
              stroke="#0f172a"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.35"
            />
            <line
              x1={CX}
              y1={CY}
              x2={nowTip.x}
              y2={nowTip.y}
              stroke="#f59e0b"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx={nowTip.x} cy={nowTip.y} r={5} fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
          </g>
        )}
      </svg>

      {/* Hover status strip */}
      <div
        style={{
          marginTop: 6,
          minHeight: 24,
          fontSize: 12.5,
          fontWeight: 600,
          color: hovered?.status === 'CLASH DETECTED' ? '#dc2626' : '#334155',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          textAlign: 'center',
        }}
      >
        {hovered ? (
          <>
            <span>{hovered.label}</span>
            <span style={{ color: '#64748b', fontWeight: 500 }}>({hovered.time})</span>
            {hovered.status && (
              <span
                className={`chip ${
                  hovered.status === 'CLASH DETECTED'
                    ? 'chip-red'
                    : hovered.status === 'Completed'
                    ? 'chip-green'
                    : 'chip-cyan'
                }`}
                style={{ padding: '1px 7px', fontSize: 11 }}
              >
                {hovered.status}
              </span>
            )}
          </>
        ) : (
          <span style={{ color: '#94a3b8', fontWeight: 500 }}>
            {pickGreyMode
              ? 'Click any dashed grey area to request an activity'
              : 'Hover or click any section for details'}
          </span>
        )}
      </div>
    </div>
  );
}
