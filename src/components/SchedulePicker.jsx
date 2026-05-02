const DOW = [
  { v: 0, l: 'Su' }, { v: 1, l: 'Mo' }, { v: 2, l: 'Tu' },
  { v: 3, l: 'We' }, { v: 4, l: 'Th' }, { v: 5, l: 'Fr' }, { v: 6, l: 'Sa' },
];

export default function SchedulePicker({ schedule, onChange, color = '#6366f1' }) {
  const s = schedule || { type: 'daily', days: [] };
  const setType = (type) => {
    if (type === 'weekly') onChange({ type, days: s.type === 'weekly' ? s.days : [1, 2, 3, 4, 5] });
    else if (type === 'monthly') onChange({ type, days: s.type === 'monthly' ? s.days : [1] });
    else onChange({ type: 'daily', days: [] });
  };
  const toggleDay = (d) => {
    const set = new Set(s.days || []);
    if (set.has(d)) set.delete(d); else set.add(d);
    onChange({ ...s, days: [...set] });
  };

  return (
    <div className="schedule-picker">
      <div className="sched-type-row">
        {['daily', 'weekly', 'monthly'].map(t => (
          <button
            key={t}
            type="button"
            className={`sched-type-btn ${s.type === t ? 'active' : ''}`}
            style={s.type === t ? { background: color, borderColor: color, color: '#fff' } : {}}
            onClick={() => setType(t)}
          >
            {t === 'daily' ? 'Daily' : t === 'weekly' ? 'Weekly' : 'Monthly'}
          </button>
        ))}
      </div>

      {s.type === 'weekly' && (
        <div className="sched-dow-row">
          {DOW.map(d => {
            const active = (s.days || []).includes(d.v);
            return (
              <button
                key={d.v}
                type="button"
                className={`sched-dow-btn ${active ? 'active' : ''}`}
                style={active ? { background: color, borderColor: color, color: '#fff' } : {}}
                onClick={() => toggleDay(d.v)}
              >
                {d.l}
              </button>
            );
          })}
        </div>
      )}

      {s.type === 'monthly' && (
        <div className="sched-dom-grid">
          {Array.from({ length: 31 }, (_, i) => i + 1).map(d => {
            const active = (s.days || []).includes(d);
            return (
              <button
                key={d}
                type="button"
                className={`sched-dom-btn ${active ? 'active' : ''}`}
                style={active ? { background: color, borderColor: color, color: '#fff' } : {}}
                onClick={() => toggleDay(d)}
              >
                {d}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
