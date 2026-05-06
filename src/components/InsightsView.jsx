import { useState } from 'react';
import { isApplicable, scheduleLabel } from '../store/useHabits';

const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toLocalDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function getLast30Days() {
  const today = new Date();
  const todayStr = toLocalDateStr(today);
  const dates = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(toLocalDateStr(d));
  }
  return { dates, todayStr };
}

// Returns dates capped to max(habit.createdAt, 30-days-ago)
function getEffectiveDates(dates, habit) {
  if (!habit.createdAt) return dates;
  return dates.filter(d => d >= habit.createdAt);
}

function getAllDates(logs) {
  const today = new Date();
  const todayStr = toLocalDateStr(today);
  const loggedDates = Object.keys(logs).filter(d => d <= todayStr).sort();
  if (loggedDates.length === 0) return { dates: [todayStr], todayStr };
  const cur = new Date(loggedDates[0] + 'T12:00:00');
  const dates = [];
  while (toLocalDateStr(cur) <= todayStr) {
    dates.push(toLocalDateStr(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return { dates, todayStr };
}

function getHabitPct(logs, habit, date) {
  if (!habit || habit.items.length === 0) return 0;
  const done = habit.items.filter(i => logs[date]?.[habit.id]?.items?.[i.id]).length;
  return Math.round((done / habit.items.length) * 100);
}

function getHabitDone(logs, habit, date) {
  if (!habit || habit.items.length === 0) return 0;
  return habit.items.filter(i => logs[date]?.[habit.id]?.items?.[i.id]).length;
}

function TrendLine({ data, color, dates }) {
  const [hovered, setHovered] = useState(null);
  const W = 300, H = 90, PAD_T = 14, PAD_B = 8, PAD_X = 30;
  const innerW = W - PAD_X - 8;
  const innerH = H - PAD_T - PAD_B;

  const pts = data.map((v, i) => {
    const x = PAD_X + (i / (data.length - 1)) * innerW;
    const y = PAD_T + (1 - v / 100) * innerH;
    return [x, y];
  });

  const d = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = pts[i - 1];
    const cx1 = px + (x - px) / 3;
    const cx2 = x - (x - px) / 3;
    return `${acc} C${cx1},${py} ${cx2},${y} ${x},${y}`;
  }, '');

  const fillD = `${d} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`;
  const yLabels = [100, 50, 0];

  const tip = hovered !== null ? (() => {
    const [x, y] = pts[hovered];
    const TW = 52, TH = 28;
    const tx = Math.min(Math.max(x - TW / 2, 2), W - TW - 2);
    const ty = y - TH - 6 < 0 ? y + 8 : y - TH - 6;
    const dateLabel = dates?.[hovered]
      ? new Date(dates[hovered] + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : null;
    return { x, y, tx, ty, TW, TH, dateLabel };
  })() : null;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="trend-svg">
      <defs>
        <linearGradient id={`tg-${color.replace('#', '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {yLabels.map(pct => {
        const y = PAD_T + (1 - pct / 100) * innerH;
        return (
          <g key={pct}>
            <line x1={PAD_X} y1={y} x2={W - 8} y2={y} stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3,3" />
            <text x={PAD_X - 4} y={y + 3.5} textAnchor="end" fontSize="8" fill="var(--text-muted)">{pct}%</text>
          </g>
        );
      })}

      <path d={fillD} fill={`url(#tg-${color.replace('#', '')})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {pts.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={hovered === i ? 4 : 2.5} fill={color} opacity={hovered === i ? 1 : 0.7}
            style={{ transition: 'r 0.1s' }} />
          <circle cx={x} cy={y} r="10" fill="transparent"
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            onTouchStart={() => setHovered(hovered === i ? null : i)}
            style={{ cursor: 'pointer' }}
          />
        </g>
      ))}

      {/* First & last labels */}
      {[0, data.length - 1].map(i => {
        if (!data[i]) return null;
        const [x, y] = pts[i];
        const above = y > PAD_T + 12;
        return (
          <text key={i} x={x} y={above ? y - 5 : y + 12} textAnchor="middle" fontSize="9" fontWeight="600" fill={color}>
            {data[i]}%
          </text>
        );
      })}

      {/* Hover tooltip */}
      {tip && (
        <g>
          <rect x={tip.tx} y={tip.ty} width={tip.TW} height={tip.TH} rx="4"
            fill="var(--surface)" stroke={color} strokeWidth="1" opacity="0.97" />
          <text x={tip.tx + tip.TW / 2} y={tip.ty + 11} textAnchor="middle" fontSize="10" fontWeight="700" fill={color}>
            {data[hovered]}%
          </text>
          {tip.dateLabel && (
            <text x={tip.tx + tip.TW / 2} y={tip.ty + 22} textAnchor="middle" fontSize="8" fill="var(--text-muted)">
              {tip.dateLabel}
            </text>
          )}
        </g>
      )}
    </svg>
  );
}

function DowChart({ data, color }) {
  const validValues = data.filter(v => v !== null && v !== undefined);
  const max = Math.max(...validValues, 1);
  const bestIdx = data.reduce((bi, v, i) => {
    const bv = data[bi];
    if (v === null || v === undefined) return bi;
    if (bv === null || bv === undefined) return i;
    return v > bv ? i : bi;
  }, 0);

  return (
    <div>
      <div className="dow-chart">
        {data.map((v, i) => {
          const isBest = i === bestIdx && v !== null && v !== undefined && v > 0;
          const h = (v !== null && v !== undefined && max > 0) ? Math.max((v / max) * 100, 4) : 4;
          return (
            <div key={i} className="dow-col">
              <div className="dow-bar-wrap">
                <div
                  className="dow-bar"
                  style={{ height: `${h}%`, background: isBest ? color : 'var(--border)' }}
                />
              </div>
              <div className="dow-label" style={{ color: isBest ? color : undefined }}>
                {DOW_LABELS[i]}
              </div>
            </div>
          );
        })}
      </div>
      {data[bestIdx] !== null && data[bestIdx] > 0 && (
        <div className="insight-caption">{DOW_LABELS[bestIdx]}s are your strongest day</div>
      )}
    </div>
  );
}

function OverallView({ habits, logs }) {
  const { dates, todayStr } = getLast30Days();
  const activeDates = dates.filter(d => d <= todayStr);

  const { dates: allDatesRaw } = getAllDates(logs);
  const allDates = allDatesRaw.filter(d => d <= todayStr);

  // For each date, only count habits applicable that day
  const dayStats = (d) => {
    const applicable = habits.filter(h => isApplicable(h, d));
    if (applicable.length === 0) return null;
    const done = applicable.filter(h => logs[d]?.[h.id]?.completed).length;
    return { done, total: applicable.length, pct: Math.round((done / applicable.length) * 100) };
  };

  // Any progress on a day = at least one item checked in any applicable habit
  const anyProgressOnDay = (d) =>
    habits.filter(h => isApplicable(h, d)).some(h => {
      const dayLog = logs[d]?.[h.id];
      if (!dayLog) return false;
      if (dayLog.completed) return true;
      return Object.values(dayLog.items || {}).some(Boolean);
    });

  // Overall streak — perfect days; skip days with no applicable habits (all-time)
  // Today is skipped if incomplete — day isn't over yet
  let overallStreak = 0;
  for (let i = allDates.length - 1; i >= 0; i--) {
    const d = allDates[i];
    const s = dayStats(d);
    if (!s) continue;
    if (d === todayStr && !(s.done === s.total && s.total > 0)) continue;
    if (s.done === s.total && s.total > 0) overallStreak++;
    else break;
  }

  let bestStreak = 0, curStreak = 0;
  allDates.forEach(d => {
    const s = dayStats(d);
    if (!s) return;
    if (s.done === s.total && s.total > 0) { curStreak++; if (curStreak > bestStreak) bestStreak = curStreak; }
    else curStreak = 0;
  });

  // Progress streak — any applicable habit had any progress (all-time)
  // Today is skipped if no progress yet — day isn't over yet
  let progressStreak = 0;
  for (let i = allDates.length - 1; i >= 0; i--) {
    const d = allDates[i];
    const s = dayStats(d);
    if (!s) continue;
    if (d === todayStr && !anyProgressOnDay(d)) continue;
    if (anyProgressOnDay(d)) progressStreak++;
    else break;
  }

  let bestProgressStreak = 0, curProgress = 0;
  allDates.forEach(d => {
    const s = dayStats(d);
    if (!s) return;
    if (anyProgressOnDay(d)) { curProgress++; if (curProgress > bestProgressStreak) bestProgressStreak = curProgress; }
    else curProgress = 0;
  });

  // 30-day spark
  const sparkDates = activeDates.slice(-30);
  const spark = sparkDates.map(d => {
    const s = dayStats(d);
    return s ? s.pct : 0;
  });

  // DOW: only count days with applicable habits
  const dow = Array(7).fill(null).map(() => ({ perfect: 0, count: 0 }));
  activeDates.forEach(d => {
    const s = dayStats(d);
    if (!s) return;
    const day = new Date(d + 'T12:00:00').getDay();
    dow[day].count++;
    if (s.done === s.total && s.total > 0) dow[day].perfect++;
  });
  const dowPct = dow.map(d => d.count > 0 ? Math.round((d.perfect / d.count) * 100) : null);

  // Overall avg % — item-level, per habit uses max(createdAt, 30 days ago) window
  let avgTotal = 0, avgCount = 0;
  habits.forEach(h => {
    const effectiveDates = getEffectiveDates(activeDates, h).filter(d => isApplicable(h, d));
    effectiveDates.forEach(d => {
      avgTotal += getHabitPct(logs, h, d);
      avgCount++;
    });
  });
  const overallAvgPct = avgCount > 0 ? Math.round(avgTotal / avgCount) : 0;

  const overallAdjective =
    overallAvgPct >= 80 ? 'crushing it' :
    overallAvgPct >= 60 ? 'making solid progress' :
    overallAvgPct >= 40 ? 'partially keeping up' :
    overallAvgPct >= 10 ? 'occasionally showing up' :
    'just getting started';

  return (
    <>
      <div className="insight-hero">
        <div className="insight-hero-num">{overallAvgPct}%</div>
        <div className="insight-hero-label">avg completion on scheduled days</div>
        <div className="insight-hero-sub">You're {overallAdjective} across all your habits</div>
      </div>

      <div className="streak-section-label">Active streak — any progress</div>
      <div className="streak-pills">
        <div className="streak-pill">
          <div className="streak-pill-num" style={{ color: '#22c55e' }}>{progressStreak}</div>
          <div className="streak-pill-label">current</div>
        </div>
        <div className="streak-divider" />
        <div className="streak-pill">
          <div className="streak-pill-num" style={{ color: '#22c55e' }}>{bestProgressStreak}</div>
          <div className="streak-pill-label">best</div>
        </div>
      </div>

      <div className="streak-section-label">Perfect streak — all habits done</div>
      <div className="streak-pills">
        <div className="streak-pill">
          <div className="streak-pill-num" style={{ color: '#6366f1' }}>{overallStreak}</div>
          <div className="streak-pill-label">current</div>
        </div>
        <div className="streak-divider" />
        <div className="streak-pill">
          <div className="streak-pill-num" style={{ color: '#6366f1' }}>{bestStreak}</div>
          <div className="streak-pill-label">best</div>
        </div>
      </div>

      <div className="insight-section">
        <div className="insight-section-title">Last 30 days — % habits done</div>
        <div className="trend-wrap">
          <TrendLine data={spark} color="#6366f1" dates={sparkDates} />
        </div>
        <div className="spark-labels">
          <span className="muted" style={{ fontSize: 11 }}>30 days ago</span>
          <span className="muted" style={{ fontSize: 11 }}>Today</span>
        </div>
      </div>

      {habits.length > 0 && (() => {
        const habitStats = habits.map(h => {
          const scheduled30 = getEffectiveDates(activeDates, h).filter(d => isApplicable(h, d));
          const scheduledAll = allDates.filter(d => isApplicable(h, d));

          const pct = scheduled30.length > 0
            ? Math.round(scheduled30.reduce((s, d) => s + getHabitPct(logs, h, d), 0) / scheduled30.length)
            : 0;

          let activeStreak = 0;
          for (let i = scheduledAll.length - 1; i >= 0; i--) {
            const d = scheduledAll[i];
            if (d === todayStr && getHabitDone(logs, h, d) === 0) continue;
            if (getHabitDone(logs, h, d) > 0) activeStreak++;
            else break;
          }

          let perfectStreak = 0;
          for (let i = scheduledAll.length - 1; i >= 0; i--) {
            const d = scheduledAll[i];
            if (d === todayStr && !logs[d]?.[h.id]?.completed) continue;
            if (logs[d]?.[h.id]?.completed) perfectStreak++;
            else break;
          }

          return { h, pct, activeStreak, perfectStreak };
        });
        return (
          <div className="insight-section">
            <div className="insight-section-title">Habit breakdown (30-day avg)</div>
            <div className="task-stats">
              {[...habitStats].sort((a, b) => b.pct - a.pct).map(({ h, pct, activeStreak, perfectStreak }) => (
                <div key={h.id} className="task-stat-row">
                  <span className="task-stat-label">{h.emoji} {h.name}</span>
                  <div className="task-stat-bar-wrap">
                    <div className="task-stat-bar-fill" style={{ width: `${pct}%`, background: h.color }} />
                  </div>
                  <span className="task-stat-pct" style={{ color: pct > 40 ? h.color : 'var(--text-muted)' }}>
                    {pct}%
                  </span>
                  <div className="habit-streak-badges">
                    <span className="habit-streak-badge" title="Active streak (any progress)">
                      ⚡{activeStreak}
                    </span>
                    <span className="habit-streak-badge" title="Perfect streak (all tasks done)">
                      🔥{perfectStreak}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {habits.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <div>Add habits and start tracking to see insights.</div>
        </div>
      )}
    </>
  );
}

function HabitView({ habit, logs }) {
  const { dates, todayStr } = getLast30Days();
  const activeDates30 = dates.filter(d => d <= todayStr).filter(d => isApplicable(habit, d));

  const { dates: allDatesRaw } = getAllDates(logs);
  // All-time applicable days for streaks
  const allApplicable = allDatesRaw.filter(d => d <= todayStr && isApplicable(habit, d));

  // Effective window for charts/avgs: max(createdAt, 30 days ago)
  const activeDates = getEffectiveDates(activeDates30, habit);
  const sparkDates = activeDates.slice(-30);
  const spark = sparkDates.map(d => getHabitPct(logs, habit, d));

  const avgPct = activeDates.length > 0
    ? Math.round(activeDates.reduce((s, d) => s + getHabitPct(logs, habit, d), 0) / activeDates.length)
    : 0;

  // Progress streak — any item checked (all-time); today skipped if not started yet
  let streak = 0;
  for (let i = allApplicable.length - 1; i >= 0; i--) {
    const d = allApplicable[i];
    if (d === todayStr && getHabitDone(logs, habit, d) === 0) continue;
    if (getHabitDone(logs, habit, d) > 0) streak++;
    else break;
  }

  let bestStreak = 0, cur = 0;
  allApplicable.forEach(d => {
    if (getHabitDone(logs, habit, d) > 0) { cur++; if (cur > bestStreak) bestStreak = cur; }
    else cur = 0;
  });

  // Perfect streak — all items completed (all-time); today skipped if not done yet
  let perfectStreak = 0;
  for (let i = allApplicable.length - 1; i >= 0; i--) {
    const d = allApplicable[i];
    if (d === todayStr && !logs[d]?.[habit.id]?.completed) continue;
    if (logs[d]?.[habit.id]?.completed) perfectStreak++;
    else break;
  }

  let bestPerfectStreak = 0, curPerfect = 0;
  allApplicable.forEach(d => {
    if (logs[d]?.[habit.id]?.completed) { curPerfect++; if (curPerfect > bestPerfectStreak) bestPerfectStreak = curPerfect; }
    else curPerfect = 0;
  });

  // Day of week avg % — only days the habit is scheduled
  const dowBuckets = Array(7).fill(null).map(() => ({ sum: 0, count: 0 }));
  activeDates.forEach(d => {
    const day = new Date(d + 'T12:00:00').getDay();
    dowBuckets[day].sum += getHabitPct(logs, habit, d);
    dowBuckets[day].count++;
  });
  const dowAvg = dowBuckets.map(b => b.count > 0 ? Math.round(b.sum / b.count) : null);

  // Per-task completion rate (30-day) + all-time streak
  const taskStats = habit.items.map(item => {
    const doneCount = sparkDates.filter(d => logs[d]?.[habit.id]?.items?.[item.id]).length;
    const pct = sparkDates.length > 0 ? Math.round((doneCount / sparkDates.length) * 100) : 0;

    let taskStreak = 0;
    for (let i = allApplicable.length - 1; i >= 0; i--) {
      const d = allApplicable[i];
      if (d === todayStr && !logs[d]?.[habit.id]?.items?.[item.id]) continue;
      if (logs[d]?.[habit.id]?.items?.[item.id]) taskStreak++;
      else break;
    }

    return { item, pct, taskStreak };
  });

  const adjective =
    avgPct >= 80 ? 'crushing' :
    avgPct >= 60 ? 'making solid progress on' :
    avgPct >= 40 ? 'partially completing' :
    avgPct >= 10 ? 'occasionally touching' :
    'barely touching';

  return (
    <>
      <div
        className="insight-hero"
        style={{
          background: `linear-gradient(135deg, ${habit.color}18, ${habit.color}30)`,
          borderColor: habit.color + '55',
        }}
      >
        <div className="insight-hero-emoji">{habit.emoji}</div>
        <div className="insight-hero-num" style={{ WebkitTextFillColor: habit.color, backgroundImage: 'none' }}>
          {avgPct}%
        </div>
        <div className="insight-hero-label">avg completion on scheduled days</div>
        <div className="insight-hero-sub">
          You're {adjective} <strong>{habit.name}</strong> on its scheduled days
        </div>
        <div className="insight-hero-sched" style={{ background: habit.color + '33', color: habit.color }}>
          📅 {scheduleLabel(habit.schedule)} · {activeDates.length} scheduled day{activeDates.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="streak-section-label">Active streak — any progress</div>
      <div className="streak-pills">
        <div className="streak-pill">
          <div className="streak-pill-num" style={{ color: habit.color }}>{streak}</div>
          <div className="streak-pill-label">current</div>
        </div>
        <div className="streak-divider" />
        <div className="streak-pill">
          <div className="streak-pill-num" style={{ color: habit.color }}>{bestStreak}</div>
          <div className="streak-pill-label">best</div>
        </div>
      </div>

      <div className="streak-section-label">Perfect streak — all tasks done</div>
      <div className="streak-pills">
        <div className="streak-pill">
          <div className="streak-pill-num" style={{ color: habit.color }}>{perfectStreak}</div>
          <div className="streak-pill-label">current</div>
        </div>
        <div className="streak-divider" />
        <div className="streak-pill">
          <div className="streak-pill-num" style={{ color: habit.color }}>{bestPerfectStreak}</div>
          <div className="streak-pill-label">best</div>
        </div>
      </div>

      <div className="insight-section">
        <div className="insight-section-title">Last 30 days — daily %</div>
        <div className="trend-wrap">
          <TrendLine data={spark} color={habit.color} dates={sparkDates} />
        </div>
        <div className="spark-labels">
          <span className="muted" style={{ fontSize: 11 }}>30 days ago</span>
          <span className="muted" style={{ fontSize: 11 }}>Today</span>
        </div>
      </div>

      {taskStats.length > 0 && (
        <div className="insight-section">
          <div className="insight-section-title">Task breakdown (30-day avg)</div>
          <div className="task-stats">
            {[...taskStats].sort((a, b) => b.pct - a.pct).map(({ item, pct, taskStreak }) => (
              <div key={item.id} className="task-stat-row">
                <span className="task-stat-label">{item.label}</span>
                <div className="task-stat-bar-wrap">
                  <div className="task-stat-bar-fill" style={{ width: `${pct}%`, background: habit.color }} />
                </div>
                <span className="task-stat-pct" style={{ color: pct > 40 ? habit.color : 'var(--text-muted)' }}>
                  {pct}%
                </span>
                <div className="habit-streak-badges">
                  <span className="habit-streak-badge" title="Current streak (consecutive scheduled days done)">
                    🔥{taskStreak}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

export default function InsightsView({ habits, logs }) {
  const [selectedId, setSelectedId] = useState('all');
  const selectedHabit = habits.find(h => h.id === selectedId);

  return (
    <div className="view">
      <div className="habit-pills">
        <button
          className={`habit-pill ${selectedId === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedId('all')}
        >
          All
        </button>
        {habits.map(h => (
          <button
            key={h.id}
            className={`habit-pill ${selectedId === h.id ? 'active' : ''}`}
            style={selectedId === h.id ? { background: h.color + '22', borderColor: h.color, color: h.color } : {}}
            onClick={() => setSelectedId(h.id)}
          >
            {h.emoji} {h.name}
          </button>
        ))}
      </div>

      {selectedId === 'all' || !selectedHabit
        ? <OverallView habits={habits} logs={logs} />
        : <HabitView habit={selectedHabit} logs={logs} />
      }
    </div>
  );
}
