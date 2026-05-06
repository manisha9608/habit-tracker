import { useState, useEffect } from 'react';

const HABITS_KEY = 'ht_habits';
const LOGS_KEY = 'ht_logs';

const DAILY = { type: 'daily', days: [] };

const DEFAULT_HABITS = [
  {
    id: 'h1', name: 'Healthy Lifestyle', emoji: '💪', color: '#22c55e',
    schedule: DAILY,
    items: [
      { id: 'h1i1', label: 'Exercise 30 mins' },
      { id: 'h1i2', label: 'Drink 8 glasses of water' },
      { id: 'h1i3', label: 'Sleep by 11pm' },
      { id: 'h1i4', label: 'No junk food' },
    ],
  },
  {
    id: 'h2', name: 'Side Project', emoji: '🚀', color: '#6366f1',
    schedule: { type: 'weekly', days: [0, 6] },
    items: [
      { id: 'h2i1', label: 'Write 100 lines of code' },
      { id: 'h2i2', label: 'Review PRs' },
      { id: 'h2i3', label: 'Read tech articles' },
    ],
  },
  {
    id: 'h3', name: 'Mindfulness', emoji: '🧘', color: '#f59e0b',
    schedule: DAILY,
    items: [
      { id: 'h3i1', label: 'Meditate 10 mins' },
      { id: 'h3i2', label: 'Journaling' },
      { id: 'h3i3', label: 'Gratitude practice' },
    ],
  },
];

// Schedule helpers
export function isApplicable(habit, dateStr) {
  const s = habit?.schedule || { type: 'daily', days: [] };
  if (s.type === 'daily') return true;
  const d = new Date(dateStr + 'T12:00:00');
  if (s.type === 'weekly') return (s.days || []).includes(d.getDay());
  if (s.type === 'monthly') return (s.days || []).includes(d.getDate());
  return true;
}

const DOW_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function scheduleLabel(schedule) {
  const s = schedule || { type: 'daily', days: [] };
  if (s.type === 'daily') return 'Daily';
  if (s.type === 'weekly') {
    const days = [...(s.days || [])].sort((a, b) => a - b);
    if (days.length === 0) return 'No days selected';
    if (days.length === 7) return 'Daily';
    if (days.length === 5 && [1, 2, 3, 4, 5].every(d => days.includes(d))) return 'Weekdays';
    if (days.length === 2 && days.includes(0) && days.includes(6)) return 'Weekends';
    return days.map(d => DOW_NAMES[d]).join(', ');
  }
  if (s.type === 'monthly') {
    const days = [...(s.days || [])].sort((a, b) => a - b);
    if (days.length === 0) return 'No dates selected';
    const ord = (n) => {
      const m100 = n % 100, m10 = n % 10;
      if (m100 >= 11 && m100 <= 13) return n + 'th';
      if (m10 === 1) return n + 'st';
      if (m10 === 2) return n + 'nd';
      if (m10 === 3) return n + 'rd';
      return n + 'th';
    };
    return days.map(ord).join(', ') + ' of month';
  }
  return '';
}

function migrateHabits(arr) {
  if (!Array.isArray(arr)) return DEFAULT_HABITS;
  return arr.map(h => ({
    ...h,
    schedule: h.schedule || { type: 'daily', days: [] },
    // existing habits without createdAt get no date — insights will use full 30-day window
  }));
}

function load(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

export const localDateStr = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function useDateRange(days = 90) {
  const today = new Date();
  const todayStr = localDateStr(today);
  const dates = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(localDateStr(d));
  }
  return { dates, todayStr };
}

export function useHabits() {
  const [habits, setHabits] = useState(() => migrateHabits(load(HABITS_KEY, DEFAULT_HABITS)));
  const [logs, setLogs] = useState(() => load(LOGS_KEY, {}));

  useEffect(() => { save(HABITS_KEY, habits); }, [habits]);
  useEffect(() => { save(LOGS_KEY, logs); }, [logs]);

  const toggleItem = (date, habitId, itemId) => {
    setLogs(prev => {
      const day = prev[date] || {};
      const habit = day[habitId] || { items: {} };
      const newItems = { ...habit.items, [itemId]: !habit.items[itemId] };
      const h = habits.find(h => h.id === habitId);
      const allDone = h ? h.items.every(i => newItems[i.id]) : false;
      return {
        ...prev,
        [date]: { ...day, [habitId]: { ...habit, items: newItems, completed: allDone } },
      };
    });
  };

  const toggleHabit = (date, habitId) => {
    setLogs(prev => {
      const day = prev[date] || {};
      const habit = day[habitId] || { items: {} };
      const h = habits.find(h => h.id === habitId);
      const currentlyDone = habit.completed;
      const newItems = {};
      if (h) h.items.forEach(i => { newItems[i.id] = !currentlyDone; });
      return {
        ...prev,
        [date]: { ...day, [habitId]: { items: newItems, completed: !currentlyDone } },
      };
    });
  };

  const addHabit = (name, emoji, color, schedule) => {
    const id = 'h' + Date.now();
    setHabits(prev => [...prev, {
      id, name, emoji, color,
      schedule: schedule || { type: 'daily', days: [] },
      items: [],
      createdAt: localDateStr(new Date()),
    }]);
    return id;
  };

  const updateHabit = (habitId, patch) => {
    setHabits(prev => prev.map(h => h.id === habitId ? { ...h, ...patch } : h));
  };

  const deleteHabit = (habitId) => {
    setHabits(prev => prev.filter(h => h.id !== habitId));
  };

  const addItem = (habitId, label) => {
    setHabits(prev => prev.map(h =>
      h.id === habitId
        ? { ...h, items: [...h.items, { id: 'i' + Date.now(), label }] }
        : h
    ));
  };

  const deleteItem = (habitId, itemId) => {
    setHabits(prev => prev.map(h =>
      h.id === habitId ? { ...h, items: h.items.filter(i => i.id !== itemId) } : h
    ));
  };

  const reorderHabits = (fromIndex, toIndex) => {
    setHabits(prev => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const renameHabit = (habitId, name) => {
    setHabits(prev => prev.map(h => h.id === habitId ? { ...h, name } : h));
  };

  const renameItem = (habitId, itemId, label) => {
    setHabits(prev => prev.map(h =>
      h.id === habitId
        ? { ...h, items: h.items.map(i => i.id === itemId ? { ...i, label } : i) }
        : h
    ));
  };

  const reorderItems = (habitId, fromIndex, toIndex) => {
    setHabits(prev => prev.map(h => {
      if (h.id !== habitId) return h;
      const next = [...h.items];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { ...h, items: next };
    }));
  };

  // Returns { done, total, pct } for one habit on one date
  const getHabitProgress = (date, habitId) => {
    const habit = habits.find(h => h.id === habitId);
    if (!habit || habit.items.length === 0) return { done: 0, total: 0, pct: 0, completed: false };
    const dayHabit = logs[date]?.[habitId];
    if (dayHabit?.completed) return { done: habit.items.length, total: habit.items.length, pct: 100, completed: true };
    const total = habit.items.length;
    const done = habit.items.filter(i => dayHabit?.items?.[i.id]).length;
    return { done, total, pct: Math.round((done / total) * 100), completed: false };
  };

  // Habits applicable on a given date
  const habitsForDate = (date) => habits.filter(h => isApplicable(h, date));

  // Overall completion for a date — counts only applicable habits
  const getCompletionForDate = (date) => {
    const applicable = habitsForDate(date);
    if (applicable.length === 0) return null;
    const day = logs[date] || {};
    const done = applicable.filter(h => day[h.id]?.completed).length;
    return { done, total: applicable.length };
  };

  // Per-habit insights over last 90 days — applicability-aware
  const getHabitInsights = (habitId) => {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return null;
    const { dates, todayStr } = useDateRange90();
    const allDates = dates.filter(d => d <= todayStr);
    const applicable = allDates.filter(d => isApplicable(habit, d));

    const spark = applicable.slice(-30).map(d => getHabitProgress(d, habitId).pct);

    const avgPct = applicable.length > 0
      ? Math.round(applicable.reduce((s, d) => s + getHabitProgress(d, habitId).pct, 0) / applicable.length)
      : 0;

    // Streak only considers applicable days, walking back from today
    let streak = 0;
    for (let i = applicable.length - 1; i >= 0; i--) {
      if (getHabitProgress(applicable[i], habitId).done > 0) streak++;
      else break;
    }

    let bestStreak = 0, cur = 0;
    applicable.forEach(d => {
      if (getHabitProgress(d, habitId).done > 0) { cur++; if (cur > bestStreak) bestStreak = cur; }
      else cur = 0;
    });

    const dow = Array(7).fill(null).map(() => ({ sum: 0, count: 0 }));
    applicable.forEach(d => {
      const day = new Date(d + 'T12:00:00').getDay();
      const p = getHabitProgress(d, habitId);
      dow[day].sum += p.pct;
      dow[day].count++;
    });
    const dowAvg = dow.map(d => d.count > 0 ? Math.round(d.sum / d.count) : null);

    const taskStats = habit.items.map(item => {
      const doneCount = applicable.filter(d => logs[d]?.[habitId]?.items?.[item.id]).length;
      return { item, pct: applicable.length > 0 ? Math.round((doneCount / applicable.length) * 100) : 0 };
    });

    return { habit, avgPct, streak, bestStreak, spark, dowAvg, taskStats, applicableCount: applicable.length };
  };

  // Overall insights — perfect = all applicable habits done; ignores days with 0 applicable habits
  const getOverallInsights = () => {
    const { dates, todayStr } = useDateRange90();
    const activeDates = dates.filter(d => d <= todayStr);

    let overallStreak = 0;
    for (let i = activeDates.length - 1; i >= 0; i--) {
      const c = getCompletionForDate(activeDates[i]);
      if (!c) continue; // no applicable habits that day, skip
      if (c.done === c.total && c.total > 0) overallStreak++;
      else break;
    }

    const dow = Array(7).fill(null).map(() => ({ perfectDays: 0, count: 0 }));
    activeDates.forEach(d => {
      const day = new Date(d + 'T12:00:00').getDay();
      const c = getCompletionForDate(d);
      if (c) { dow[day].count++; if (c.done === c.total && c.total > 0) dow[day].perfectDays++; }
    });
    const dowPct = dow.map(d => d.count > 0 ? Math.round((d.perfectDays / d.count) * 100) : null);

    const spark = activeDates.slice(-30).map(d => {
      const c = getCompletionForDate(d);
      return c && c.total > 0 ? Math.round((c.done / c.total) * 100) : null;
    });

    return { overallStreak, dowPct, spark };
  };

  return {
    habits, logs,
    toggleItem, toggleHabit,
    addHabit, updateHabit, deleteHabit, addItem, deleteItem,
    getHabitProgress, getCompletionForDate, habitsForDate,
    getHabitInsights, getOverallInsights,
    reorderHabits, reorderItems,
    renameHabit, renameItem,
  };
}

// Module-level helper so getHabitInsights/getOverallInsights can call it without hook rules issues
function useDateRange90() {
  const today = new Date();
  const todayStr = localDateStr(today);
  const dates = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    dates.push(localDateStr(d));
  }
  return { dates, todayStr };
}
