import React, { useMemo, useState } from 'react';
import { BarChart3, CheckCircle2, RefreshCw, AlertTriangle, TrendingUp } from 'lucide-react';
import { USERS } from '../lib/constants';
import { addDays, getNowInTimezone } from '../lib/timeUtils';

function classifyTasks(tasksSubset) {
  let doneOnTime = 0;
  let reschedOnce = 0;
  let reschedMulti = 0;
  for (const t of tasksSubset) {
    const rc = Number(t.rescheduleCount) || 0;
    if (rc >= 2) reschedMulti++;
    else if (rc === 1) reschedOnce++;
    else if (t.completed) doneOnTime++;
  }
  return { doneOnTime, reschedOnce, reschedMulti, total: tasksSubset.length };
}

function getProcrastinationInfo(stats) {
  const denom = stats.doneOnTime + stats.reschedOnce + stats.reschedMulti;
  if (denom === 0) {
    return { score: 0, label: 'No Data Yet', color: '#64748b', bg: '#f1f5f9', tip: 'Complete or reschedule tasks to measure your procrastination level.' };
  }
  const weighted = (stats.reschedOnce * 0.45 + stats.reschedMulti * 1.0) / denom;
  const score = Math.min(100, Math.round(weighted * 100));
  if (score <= 20) {
    return { score, label: 'Low (Great Discipline!)', color: '#059669', bg: '#ecfdf5', tip: 'Most tasks are completed right on time without rescheduling.' };
  }
  if (score <= 50) {
    return { score, label: 'Moderate', color: '#d97706', bg: '#fffbeb', tip: 'A few tasks are being pushed back. Try smaller focused blocks!' };
  }
  return { score, label: 'High', color: '#dc2626', bg: '#fef2f2', tip: 'Frequent rescheduling detected. Break big tasks into easier first steps.' };
}

function GroupedBarChart({ buckets, title, subtitle }) {
  const maxVal = Math.max(
    4,
    ...buckets.flatMap((b) => [b.doneOnTime, b.reschedOnce, b.reschedMulti])
  );
  const svgW = Math.max(640, buckets.length * 76 + 80);
  const svgH = 270;
  const padL = 44;
  const padR = 20;
  const padT = 20;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const groupW = plotW / Math.max(1, buckets.length);
  const barW = Math.min(18, Math.max(8, (groupW - 18) / 3));

  const yTicks = 4;
  const gridVals = Array.from({ length: yTicks + 1 }, (_, i) =>
    Math.round((maxVal / yTicks) * i)
  );

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        <div>
          <div className="card-title">{title}</div>
          <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>{subtitle}</div>
        </div>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, fontWeight: 600 }}>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: '#10b981' }} /> Done in Time
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: '#f59e0b' }} /> Rescheduled Once
          </span>
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: '#ef4444' }} /> Rescheduled 2+ Times
          </span>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', minWidth: Math.min(svgW, 560), height: 'auto' }}>
          {/* Horizontal grid lines */}
          {gridVals.map((val, idx) => {
            const y = padT + plotH - (val / maxVal) * plotH;
            return (
              <g key={idx}>
                <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#e2e8f0" strokeDasharray={idx === 0 ? 'none' : '4 4'} />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                  {val}
                </text>
              </g>
            );
          })}

          {/* Grouped bars */}
          {buckets.map((b, i) => {
            const gx = padL + i * groupW + groupW / 2;
            const totalBarsW = barW * 3 + 6;
            const x0 = gx - totalBarsW / 2;
            const items = [
              { val: b.doneOnTime, color: '#10b981', label: 'Done in time' },
              { val: b.reschedOnce, color: '#f59e0b', label: 'Rescheduled 1×' },
              { val: b.reschedMulti, color: '#ef4444', label: 'Rescheduled 2+×' },
            ];
            return (
              <g key={b.key}>
                {items.map((it, j) => {
                  const h = (it.val / maxVal) * plotH;
                  const bx = x0 + j * (barW + 3);
                  const by = padT + plotH - h;
                  return (
                    <g key={j}>
                      <rect
                        x={bx}
                        y={by}
                        width={barW}
                        height={Math.max(0, h)}
                        rx={4}
                        fill={it.color}
                      >
                        <title>{`${b.label} — ${it.label}: ${it.val}`}</title>
                      </rect>
                      {it.val > 0 && (
                        <text
                          x={bx + barW / 2}
                          y={by - 4}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill="#334155"
                        >
                          {it.val}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text
                  x={gx}
                  y={padT + plotH + 20}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="600"
                  fill="#475569"
                >
                  {b.label}
                </text>
                {b.sub && (
                  <text
                    x={gx}
                    y={padT + plotH + 34}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#94a3b8"
                  >
                    {b.sub}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export default function ProgressTab({ tasks, profiles, currentUserId, nowDate }) {
  const [period, setPeriod] = useState('weekly'); // 'weekly' | 'monthly'
  const [who, setWho] = useState(currentUserId); // 'prachi' | 'shlok' | 'both'

  const filteredTasks = useMemo(() => {
    if (who === 'both') return tasks;
    return tasks.filter((t) => t.ownerId === who);
  }, [tasks, who]);

  const refTz = who === 'both' ? profiles[currentUserId].timezone : profiles[who].timezone;
  const todayStr = getNowInTimezone(refTz, nowDate).dateStr;

  const { buckets, rangeTasks } = useMemo(() => {
    if (period === 'weekly') {
      const list = [];
      const dateSet = new Set();
      for (let i = 6; i >= 0; i--) {
        const d = addDays(todayStr, -i);
        dateSet.add(d);
        const [yy, mm, dd] = d.split('-').map(Number);
        const dt = new Date(Date.UTC(yy, mm - 1, dd, 12, 0, 0));
        const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(dt);
        const dayNum = `${mm}/${dd}`;
        const dayItems = filteredTasks.filter((t) => t.date === d);
        list.push({
          key: d,
          label: dayName,
          sub: dayNum,
          ...classifyTasks(dayItems),
        });
      }
      return {
        buckets: list,
        rangeTasks: filteredTasks.filter((t) => dateSet.has(t.date)),
      };
    }

    // Monthly view: last 6 months including current month
    const [cy, cm] = todayStr.split('-').map(Number);
    const list = [];
    const monthSet = new Set();
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(Date.UTC(cy, cm - 1 - i, 1));
      const ym = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
      monthSet.add(ym);
      const label = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' }).format(dt);
      const sub = String(dt.getUTCFullYear());
      const monthItems = filteredTasks.filter((t) => t.date.startsWith(ym));
      list.push({
        key: ym,
        label,
        sub,
        ...classifyTasks(monthItems),
      });
    }
    return {
      buckets: list,
      rangeTasks: filteredTasks.filter((t) => monthSet.has(t.date.slice(0, 7))),
    };
  }, [period, todayStr, filteredTasks]);

  const stats = useMemo(() => classifyTasks(rangeTasks), [rangeTasks]);
  const proc = useMemo(() => getProcrastinationInfo(stats), [stats]);

  const prachiStats = useMemo(
    () => classifyTasks(tasks.filter((t) => t.ownerId === 'prachi')),
    [tasks]
  );
  const shlokStats = useMemo(
    () => classifyTasks(tasks.filter((t) => t.ownerId === 'shlok')),
    [tasks]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={22} color="#2563eb" />
            <span>Progress & Procrastination Tracker</span>
          </h1>
          <p style={{ fontSize: 13, color: '#64748b', marginTop: 3 }}>
            Track tasks completed on time vs. rescheduled once or multiple times across weeks and months.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="segmented">
            <button className={who === 'prachi' ? 'active' : ''} onClick={() => setWho('prachi')}>
              Prachi
            </button>
            <button className={who === 'shlok' ? 'active' : ''} onClick={() => setWho('shlok')}>
              Shlok
            </button>
            <button className={who === 'both' ? 'active' : ''} onClick={() => setWho('both')}>
              Both
            </button>
          </div>
          <div className="segmented">
            <button className={period === 'weekly' ? 'active' : ''} onClick={() => setPeriod('weekly')}>
              Weekly
            </button>
            <button className={period === 'monthly' ? 'active' : ''} onClick={() => setPeriod('monthly')}>
              Monthly
            </button>
          </div>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="kpi-grid">
        <div className="kpi-card" style={{ borderTop: '4px solid #10b981' }}>
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <CheckCircle2 size={13} color="#10b981" /> Tasks Done in Time
          </div>
          <div className="kpi-value" style={{ color: '#059669' }}>{stats.doneOnTime}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Completed with 0 reschedules</div>
        </div>

        <div className="kpi-card" style={{ borderTop: '4px solid #f59e0b' }}>
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={13} color="#f59e0b" /> Rescheduled Once
          </div>
          <div className="kpi-value" style={{ color: '#d97706' }}>{stats.reschedOnce}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Moved exactly 1 time</div>
        </div>

        <div className="kpi-card" style={{ borderTop: '4px solid #ef4444' }}>
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <AlertTriangle size={13} color="#ef4444" /> Rescheduled 2+ Times
          </div>
          <div className="kpi-value" style={{ color: '#dc2626' }}>{stats.reschedMulti}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>Repeatedly delayed</div>
        </div>

        <div className="kpi-card" style={{ borderTop: `4px solid ${proc.color}`, background: proc.bg }}>
          <div className="kpi-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <TrendingUp size={13} color={proc.color} /> Procrastination Level
          </div>
          <div className="kpi-value" style={{ color: proc.color }}>{proc.score}%</div>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: proc.color }}>{proc.label}</div>
        </div>
      </div>

      {/* Grouped Bar Graph */}
      <GroupedBarChart
        buckets={buckets}
        title={period === 'weekly' ? 'Weekly Breakdown (Last 7 Days)' : 'Monthly Breakdown (Last 6 Months)'}
        subtitle={`Showing ${who === 'both' ? 'Prachi & Shlok combined' : USERS[who].name} — ${proc.tip}`}
      />

      {/* Side-by-side All-Time Comparison */}
      <div className="form-grid-2">
        {[
          { id: 'prachi', st: prachiStats },
          { id: 'shlok', st: shlokStats },
        ].map(({ id, st }) => {
          const info = getProcrastinationInfo(st);
          const total = Math.max(1, st.doneOnTime + st.reschedOnce + st.reschedMulti);
          return (
            <div key={id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div className="card-title">{USERS[id].name} — All-Time</div>
                <span
                  className="chip"
                  style={{ background: info.bg, color: info.color, borderColor: info.color }}
                >
                  Procrastination: {info.score}%
                </span>
              </div>
              <div
                style={{
                  height: 16,
                  borderRadius: 99,
                  overflow: 'hidden',
                  background: '#e2e8f0',
                  display: 'flex',
                  marginBottom: 10,
                }}
              >
                <div style={{ width: `${(st.doneOnTime / total) * 100}%`, background: '#10b981' }} />
                <div style={{ width: `${(st.reschedOnce / total) * 100}%`, background: '#f59e0b' }} />
                <div style={{ width: `${(st.reschedMulti / total) * 100}%`, background: '#ef4444' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: '#475569', flexWrap: 'wrap', gap: 6 }}>
                <span><strong style={{ color: '#059669' }}>{st.doneOnTime}</strong> on time</span>
                <span><strong style={{ color: '#d97706' }}>{st.reschedOnce}</strong> rescheduled 1×</span>
                <span><strong style={{ color: '#dc2626' }}>{st.reschedMulti}</strong> rescheduled 2+×</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
