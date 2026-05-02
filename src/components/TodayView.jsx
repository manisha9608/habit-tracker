import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import HabitCard from './HabitCard';
import { isApplicable } from '../store/useHabits';

function SortableHabitCard({ habit, ...props }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: habit.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : 'auto',
  };
  return (
    <div ref={setNodeRef} style={style}>
      <HabitCard
        habit={habit}
        {...props}
        dragHandleProps={{ ...attributes, ...listeners, style: { cursor: 'grab', touchAction: 'none' } }}
      />
    </div>
  );
}

export default function TodayView({ habits, logs, today, toggleItem, toggleHabit, reorderHabits, reorderItems, renameHabit, renameItem, addItem, deleteItem }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  // Filter to habits applicable today
  const applicableHabits = habits.filter(h => isApplicable(h, today));

  const dayLog = logs[today] || {};
  const done = applicableHabits.filter(h => dayLog[h.id]?.completed).length;
  const allDone = applicableHabits.length > 0 && done === applicableHabits.length;
  const label = new Date(today + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    // Reorder within full habits array (not just visible)
    const fromIndex = habits.findIndex(h => h.id === active.id);
    const toIndex = habits.findIndex(h => h.id === over.id);
    if (fromIndex !== -1 && toIndex !== -1) reorderHabits(fromIndex, toIndex);
  };

  return (
    <div className="view">
      <div className="today-header">
        <div>
          <div className="today-label">{label}</div>
          <div className="today-score">
            {done}/{applicableHabits.length} habits complete
            {allDone && <span className="fire-badge">🔥 Perfect day!</span>}
          </div>
        </div>
      </div>

      <div className="overall-progress">
        <div className="overall-fill" style={{ width: applicableHabits.length ? `${(done / applicableHabits.length) * 100}%` : '0%' }} />
      </div>

      {applicableHabits.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🌴</div>
          <div>No habits scheduled for today.</div>
          <div className="muted" style={{ fontSize: 12 }}>Open the Habits tab to add one or change schedules.</div>
        </div>
      ) : (
        <div className="cards-list">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={applicableHabits.map(h => h.id)} strategy={verticalListSortingStrategy}>
              {applicableHabits.map(h => (
                <SortableHabitCard
                  key={h.id}
                  habit={h}
                  log={dayLog[h.id]}
                  editable={false}
                  onToggleItem={(itemId) => toggleItem(today, h.id, itemId)}
                  onToggleHabit={() => toggleHabit(today, h.id)}
                  onAddItem={addItem}
                  onDeleteItem={(itemId) => deleteItem(h.id, itemId)}
                  onDelete={() => {}}
                  onReorderItems={reorderItems}
                  onRenameHabit={(name) => renameHabit(h.id, name)}
                  onRenameItem={(itemId, label) => renameItem(h.id, itemId, label)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
}
