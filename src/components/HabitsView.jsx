import { useState } from 'react';
import { Plus, X, Trash2, Pencil, ChevronDown, ChevronUp, GripVertical } from 'lucide-react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { scheduleLabel } from '../store/useHabits';
import SchedulePicker from './SchedulePicker';

const EMOJIS = [
  '💪','🏃','🚴','🏋️','🤸','🧗','⛹️','🏊','🚶','🧘',
  '🥗','🥤','☕','🍎','💊','🛌','😴','🧴','🪥','🧼',
  '📚','✍️','💡','🎯','🚀','💼','📝','🗓️','⏰','📖',
  '🎨','🎵','🎮','🎭','🎬','📷','🎸','🎹','🖌️','✏️',
  '🌱','🌿','🌞','🌙','⭐','🔥','💧','🌊','🍃','🌸',
  '❤️','🧠','🦷','👁️','🫁','🦵','🤝','😊','🙏','💆',
  '🏠','🧹','🐾','🌍','♻️','💰','📱','💻','🔑','🎁',
];
const COLORS = [
  '#ef4444','#f97316','#f59e0b','#eab308','#84cc16','#22c55e',
  '#10b981','#14b8a6','#06b6d4','#0ea5e9','#3b82f6','#6366f1',
  '#8b5cf6','#a855f7','#ec4899','#f43f5e','#fb7185','#fdba74',
  '#92400e','#78350f','#a16207','#854d0e','#7c2d12','#6b4226',
  '#d97706','#b45309','#9a3412','#7f1d1d','#4d7c0f','#166534',
  '#0f766e','#0369a1','#1d4ed8','#4338ca','#7e22ce','#be185d',
  '#475569','#334155','#1e293b','#6b7280','#374151','#111827',
];

function HabitRow({ habit, onUpdate, onDelete, onAddItem, onDeleteItem, onRenameItem, onReorderItems, dragHandleProps }) {
  const [expanded, setExpanded] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [editingItemDraft, setEditingItemDraft] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(habit.name);
  const [showAllEmoji, setShowAllEmoji] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleAddItem = (e) => {
    e.preventDefault();
    if (newLabel.trim()) { onAddItem(habit.id, newLabel.trim()); setNewLabel(''); setAdding(false); }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const fromIndex = habit.items.findIndex(i => i.id === active.id);
      const toIndex = habit.items.findIndex(i => i.id === over.id);
      if (fromIndex !== -1 && toIndex !== -1) onReorderItems(habit.id, fromIndex, toIndex);
    }
  };

  return (
    <div className="habit-row" style={{ borderLeft: `3px solid ${habit.color}` }}>
      <div className="habit-row-head" onClick={() => setExpanded(v => !v)}>
        <div className="habit-row-left">
          <div className="grip-handle" onClick={e => e.stopPropagation()} {...dragHandleProps}>
            <GripVertical size={16} />
          </div>
          <span className="habit-row-emoji">{habit.emoji}</span>
          <div className="habit-row-meta">
            <div className="habit-row-name">{habit.name}</div>
            <div className="habit-row-sched" style={{ color: habit.color }}>
              {scheduleLabel(habit.schedule)} · {habit.items.length} task{habit.items.length !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
        <button className="icon-btn" onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}>
          {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
      </div>

      {expanded && (
        <div className="habit-row-body">
          {/* Identity */}
          <div className="row-section">
            <div className="row-section-label">Name</div>
            {editingName ? (
              <input
                autoFocus
                value={nameDraft}
                onChange={e => setNameDraft(e.target.value)}
                onBlur={() => { if (nameDraft.trim()) onUpdate({ name: nameDraft.trim() }); setEditingName(false); }}
                onKeyDown={e => {
                  if (e.key === 'Enter') { if (nameDraft.trim()) onUpdate({ name: nameDraft.trim() }); setEditingName(false); }
                  if (e.key === 'Escape') { setNameDraft(habit.name); setEditingName(false); }
                }}
                className="row-input"
              />
            ) : (
              <div className="row-name-line" onClick={() => { setNameDraft(habit.name); setEditingName(true); }}>
                <span>{habit.name}</span>
                <Pencil size={13} className="muted" />
              </div>
            )}
          </div>

          <div className="row-section">
            <div className="row-section-label">Emoji</div>
            <div className="emoji-row">
              {(showAllEmoji ? EMOJIS : EMOJIS.slice(0, 20)).map(e => (
                <button
                  key={e}
                  className={`emoji-opt ${habit.emoji === e ? 'sel' : ''}`}
                  onClick={() => onUpdate({ emoji: e })}
                >{e}</button>
              ))}
              {!showAllEmoji && !EMOJIS.slice(0, 20).includes(habit.emoji) && (
                <button className="emoji-opt sel" style={{ fontSize: 15 }}>{habit.emoji}</button>
              )}
            </div>
            <button className="show-more-btn" onClick={() => setShowAllEmoji(v => !v)}>
              {showAllEmoji ? '▲ Show less' : `▼ Show all (${EMOJIS.length})`}
            </button>
          </div>

          <div className="row-section">
            <div className="row-section-label">Color</div>
            <div className="color-row">
              {COLORS.map(c => (
                <button
                  key={c}
                  className={`color-opt ${habit.color === c ? 'sel' : ''}`}
                  style={{ background: c }}
                  onClick={() => onUpdate({ color: c })}
                />
              ))}
            </div>
          </div>

          {/* Schedule */}
          <div className="row-section">
            <div className="row-section-label">Schedule</div>
            <SchedulePicker
              schedule={habit.schedule}
              color={habit.color}
              onChange={(schedule) => onUpdate({ schedule })}
            />
          </div>

          {/* Tasks */}
          <div className="row-section">
            <div className="row-section-label">Tasks</div>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={habit.items.map(i => i.id)} strategy={verticalListSortingStrategy}>
                {habit.items.map(item => (
                  <SortableManageItem
                    key={item.id}
                    item={item}
                    isEditing={editingItem === item.id}
                    draft={editingItemDraft}
                    onStartEdit={() => { setEditingItem(item.id); setEditingItemDraft(item.label); }}
                    onChangeDraft={setEditingItemDraft}
                    onCommit={() => { if (editingItemDraft.trim()) onRenameItem(habit.id, item.id, editingItemDraft.trim()); setEditingItem(null); }}
                    onCancel={() => setEditingItem(null)}
                    onDelete={() => onDeleteItem(habit.id, item.id)}
                  />
                ))}
              </SortableContext>
            </DndContext>

            {adding ? (
              <form onSubmit={handleAddItem} className="add-item-form">
                <input
                  autoFocus
                  value={newLabel}
                  onChange={e => setNewLabel(e.target.value)}
                  placeholder="New task..."
                  className="add-item-input"
                />
                <button type="submit" className="btn-sm primary">Add</button>
                <button type="button" className="btn-sm" onClick={() => setAdding(false)}>Cancel</button>
              </form>
            ) : (
              <button className="add-task-btn" onClick={() => setAdding(true)}>
                <Plus size={14} /> Add task
              </button>
            )}
          </div>

          <button className="btn-danger-full" onClick={onDelete}>
            <Trash2 size={14} /> Delete habit group
          </button>
        </div>
      )}
    </div>
  );
}

function SortableManageItem({ item, isEditing, draft, onStartEdit, onChangeDraft, onCommit, onCancel, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform), transition,
    opacity: isDragging ? 0.4 : 1,
  };
  return (
    <div ref={setNodeRef} style={style} className="manage-task-row">
      <div className="grip-handle task-grip" {...attributes} {...listeners}>
        <GripVertical size={14} />
      </div>
      {isEditing ? (
        <input
          autoFocus
          value={draft}
          onChange={e => onChangeDraft(e.target.value)}
          onBlur={onCommit}
          onKeyDown={e => { if (e.key === 'Enter') onCommit(); if (e.key === 'Escape') onCancel(); }}
          className="row-input"
        />
      ) : (
        <span className="manage-task-label" onClick={onStartEdit}>{item.label}</span>
      )}
      <button className="icon-btn danger sm" onClick={onDelete}><Trash2 size={14} /></button>
    </div>
  );
}

function SortableHabitRow({ habit, ...props }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: habit.id });
  const style = {
    transform: CSS.Transform.toString(transform), transition,
    opacity: isDragging ? 0.4 : 1,
  };
  return (
    <div ref={setNodeRef} style={style}>
      <HabitRow habit={habit} {...props} dragHandleProps={{ ...attributes, ...listeners, style: { cursor: 'grab', touchAction: 'none' } }} />
    </div>
  );
}

export default function HabitsView({ habits, addHabit, updateHabit, deleteHabit, addItem, deleteItem, renameItem, reorderHabits, reorderItems }) {
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmoji, setNewEmoji] = useState(EMOJIS[0]);
  const [newColor, setNewColor] = useState(COLORS[0]);
  const [newSchedule, setNewSchedule] = useState({ type: 'daily', days: [] });
  const [showAllEmojiNew, setShowAllEmojiNew] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const handleAdd = (e) => {
    e.preventDefault();
    if (newName.trim()) {
      addHabit(newName.trim(), newEmoji, newColor, newSchedule);
      setNewName(''); setNewEmoji(EMOJIS[0]); setNewColor(COLORS[0]); setNewSchedule({ type: 'daily', days: [] });
      setShowAdd(false);
    }
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      const fromIndex = habits.findIndex(h => h.id === active.id);
      const toIndex = habits.findIndex(h => h.id === over.id);
      if (fromIndex !== -1 && toIndex !== -1) reorderHabits(fromIndex, toIndex);
    }
  };

  return (
    <div className="view">
      <div className="page-header">
        <h2 className="page-title">All Habits</h2>
        <div className="page-sub muted">Manage habits, schedules, and tasks</div>
      </div>

      <div className="cards-list">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={habits.map(h => h.id)} strategy={verticalListSortingStrategy}>
            {habits.map(h => (
              <SortableHabitRow
                key={h.id}
                habit={h}
                onUpdate={(patch) => updateHabit(h.id, patch)}
                onDelete={() => { if (confirm(`Delete "${h.name}" and all its data?`)) deleteHabit(h.id); }}
                onAddItem={addItem}
                onDeleteItem={deleteItem}
                onRenameItem={renameItem}
                onReorderItems={reorderItems}
              />
            ))}
          </SortableContext>
        </DndContext>
      </div>

      {habits.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <div>No habits yet. Tap below to create your first.</div>
        </div>
      )}

      {showAdd ? (
        <form onSubmit={handleAdd} className="add-habit-form">
          <div className="add-habit-header">
            <span>New Habit Group</span>
            <button type="button" onClick={() => setShowAdd(false)}><X size={18} /></button>
          </div>
          <input
            autoFocus
            value={newName}
            onChange={e => setNewName(e.target.value)}
            placeholder="e.g. Reading, Fitness..."
            className="add-habit-input"
          />
          <div>
            <div className="row-section-label">Emoji</div>
            <div className="emoji-row">
              {(showAllEmojiNew ? EMOJIS : EMOJIS.slice(0, 20)).map(e => (
                <button key={e} type="button" className={`emoji-opt ${newEmoji === e ? 'sel' : ''}`} onClick={() => setNewEmoji(e)}>{e}</button>
              ))}
            </div>
            <button type="button" className="show-more-btn" onClick={() => setShowAllEmojiNew(v => !v)}>
              {showAllEmojiNew ? '▲ Show less' : `▼ Show all (${EMOJIS.length})`}
            </button>
          </div>
          <div>
            <div className="row-section-label">Color</div>
            <div className="color-row">
              {COLORS.map(c => (
                <button key={c} type="button" className={`color-opt ${newColor === c ? 'sel' : ''}`} style={{ background: c }} onClick={() => setNewColor(c)} />
              ))}
            </div>
          </div>
          <div>
            <div className="row-section-label">Schedule</div>
            <SchedulePicker schedule={newSchedule} color={newColor} onChange={setNewSchedule} />
          </div>
          <button type="submit" className="btn primary full">Create Habit Group</button>
        </form>
      ) : (
        <button className="add-habit-btn" onClick={() => setShowAdd(true)}>
          <Plus size={18} /> New habit group
        </button>
      )}
    </div>
  );
}
