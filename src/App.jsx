import { useState } from 'react';
import { CalendarDays, BarChart2, CheckSquare, ListChecks } from 'lucide-react';
import { useHabits } from './store/useHabits';
import TodayView from './components/TodayView';
import HabitsView from './components/HabitsView';
import CalendarView from './components/CalendarView';
import InsightsView from './components/InsightsView';
import './App.css';

const TABS = [
  { id: 'today', label: 'Today', Icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
  { id: 'insights', label: 'Insights', Icon: BarChart2 },
  { id: 'habits', label: 'Habits', Icon: ListChecks },
];

export default function App() {
  const [tab, setTab] = useState('today');
  const _d = new Date();
  const today = `${_d.getFullYear()}-${String(_d.getMonth()+1).padStart(2,'0')}-${String(_d.getDate()).padStart(2,'0')}`;
  const store = useHabits();

  return (
    <>
      <div className="topbar">
        <div className="topbar-logo">⚡ Streaks</div>
        <div className="topbar-date">
          {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
        </div>
      </div>

      <div className="content-area">
        {tab === 'today' && (
          <TodayView
            habits={store.habits}
            logs={store.logs}
            today={today}
            toggleItem={store.toggleItem}
            toggleHabit={store.toggleHabit}
            addItem={store.addItem}
            deleteItem={store.deleteItem}
            reorderHabits={store.reorderHabits}
            reorderItems={store.reorderItems}
            renameHabit={store.renameHabit}
            renameItem={store.renameItem}
          />
        )}
        {tab === 'habits' && (
          <HabitsView
            habits={store.habits}
            addHabit={store.addHabit}
            updateHabit={store.updateHabit}
            deleteHabit={store.deleteHabit}
            addItem={store.addItem}
            deleteItem={store.deleteItem}
            renameItem={store.renameItem}
            reorderHabits={store.reorderHabits}
            reorderItems={store.reorderItems}
          />
        )}
        {tab === 'calendar' && (
          <CalendarView
            habits={store.habits}
            logs={store.logs}
            getHabitProgress={store.getHabitProgress}
            getCompletionForDate={store.getCompletionForDate}
          />
        )}
        {tab === 'insights' && (
          <InsightsView habits={store.habits} logs={store.logs} />
        )}
      </div>

      <nav className="bottom-nav">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={`nav-btn ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
            <Icon size={22} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
