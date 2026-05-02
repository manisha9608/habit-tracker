import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { isApplicable } from '../store/useHabits';

function getDaysInMonth(year, month) { return new Date(year, month + 1, 0).getDate(); }
function getFirstDow(year, month) { return new Date(year, month, 1).getDay(); }

function toLocalDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

export default function CalendarView({ habits, logs, getHabitProgress, getCompletionForDate }) {
  const today = new Date();
  const todayStr = toLocalDateStr(today);
  const [viewDate, setViewDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedHabitId, setSelectedHabitId] = useState('all');
  const [selected, setSelected] = useState(null);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const days = getDaysInMonth(year, month);
  const startDow = getFirstDow(year, month);
  const monthLabel = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const selectedHabit = habits.find(h => h.id === selectedHabitId);

  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= days; d++) cells.push(d);

  // Returns { pct, emoji, na } for a day cell. `na` = habit/day not applicable
  const getDaySummary = (dateStr) => {
    if (selectedHabitId === 'all') {
      const c = getCompletionForDate(dateStr);
      if (!c || c.total === 0) return { pct: 0, emoji: null, na: true };
      const pct = Math.round((c.done / c.total) * 100);
      return { pct, emoji: pct === 100 ? '🔥' : null, na: false };
    } else {
      if (!selectedHabit) return { pct: 0, emoji: null, na: true };
      if (!isApplicable(selectedHabit, dateStr)) return { pct: 0, emoji: null, na: true };
      const p = getHabitProgress(dateStr, selectedHabitId);
      if (p.total === 0) return { pct: 0, emoji: null, na: true };
      return { pct: p.pct, emoji: p.completed ? selectedHabit?.emoji : null, na: false };
    }
  };

  return (
    <div className="view">
      {/* Habit filter pills */}
      <div className="habit-pills">
        <button
          className={`habit-pill ${selectedHabitId === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedHabitId('all')}
        >
          All
        </button>
        {habits.map(h => (
          <button
            key={h.id}
            className={`habit-pill ${selectedHabitId === h.id ? 'active' : ''}`}
            style={selectedHabitId === h.id ? { background: h.color + '22', borderColor: h.color, color: h.color } : {}}
            onClick={() => setSelectedHabitId(h.id)}
          >
            {h.emoji} {h.name}
          </button>
        ))}
      </div>

      {/* Month nav */}
      <div className="cal-header">
        <button className="icon-btn" onClick={() => setViewDate(new Date(year, month - 1, 1))}>
          <ChevronLeft size={20} />
        </button>
        <span className="cal-month-label">{monthLabel}</span>
        <button
          className="icon-btn"
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          disabled={year === today.getFullYear() && month === today.getMonth()}
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* DOW headers */}
      <div className="cal-dow-row">
        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
          <div key={d} className="cal-dow">{d}</div>
        ))}
      </div>

      {/* Grid */}
      <div className="cal-grid">
        {cells.map((day, idx) => {
          if (!day) return <div key={`e-${idx}`} />;
          const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
          const isFuture = dateStr > todayStr;
          const isToday = dateStr === todayStr;
          const isSelected = selected === dateStr;
          const { pct, emoji, na } = getDaySummary(dateStr);
          const accentColor = selectedHabitId === 'all' ? '#6366f1' : (selectedHabit?.color || '#6366f1');

          return (
            <button
              key={dateStr}
              className={`cal-day ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''} ${na && !isFuture ? 'na' : ''}`}
              onClick={() => setSelected(isSelected ? null : dateStr)}
            >
              {emoji
                ? <span className="cal-day-emoji">{emoji}</span>
                : (!isFuture && !na)
                  ? <span className="cal-day-pct" style={{ color: pct > 0 ? accentColor : 'var(--text-muted)' }}>{pct}%</span>
                  : null
              }
              <span className="cal-day-num muted-num">{day}</span>
            </button>
          );
        })}
      </div>


      {/* Day detail */}
      {selected && (
        <div className="cal-detail">
          <div className="cal-detail-date">
            {new Date(selected + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </div>

          {habits.length === 0 ? (
            <div className="muted">No habits yet</div>
          ) : selectedHabitId === 'all' ? (
            /* Per-habit breakdown — only applicable habits for this day */
            (() => {
              const applicable = habits.filter(h => isApplicable(h, selected));
              if (applicable.length === 0) return <div className="muted">No habits scheduled</div>;
              return (
                <div className="cal-habit-rows">
                  {applicable.map(h => {
                    const p = getHabitProgress(selected, h.id);
                    return (
                      <div key={h.id} className="cal-habit-row">
                        <span className="chr-emoji">{h.emoji}</span>
                        <span className="chr-name">{h.name}</span>
                        <div className="chr-bar-wrap">
                          <div className="chr-bar-fill" style={{ width: `${p.pct}%`, background: h.color }} />
                        </div>
                        <span className="chr-pct" style={{ color: p.pct > 0 ? h.color : 'var(--text-muted)' }}>
                          {p.total === 0 ? '—' : `${p.pct}%`}
                        </span>
                        <span className="chr-fraction muted">
                          {p.total > 0 ? `${p.done}/${p.total}` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()
          ) : (
            /* Per-task checklist for selected habit */
            (() => {
              const h = selectedHabit;
              if (!h) return null;
              if (!isApplicable(h, selected)) {
                return <div className="muted">{h.emoji} {h.name} isn't scheduled for this day</div>;
              }
              const dayLog = logs[selected]?.[h.id];
              return (
                <div className="cal-task-rows">
                  {h.items.length === 0 && <div className="muted">No tasks in this habit</div>}
                  {h.items.map(item => {
                    const done = dayLog?.items?.[item.id] || false;
                    return (
                      <div key={item.id} className={`cal-task-row ${done ? 'done' : ''}`}>
                        <span className="cal-task-check" style={{ color: done ? h.color : 'var(--border)' }}>
                          {done ? '✓' : '✗'}
                        </span>
                        <span className="cal-task-label">{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()
          )}
        </div>
      )}
    </div>
  );
}
