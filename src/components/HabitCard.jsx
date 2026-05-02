import { useState } from 'react';
import { CheckCircle2, Circle, ChevronDown, ChevronUp, Trash2, Plus, GripVertical } from 'lucide-react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function EditableText({ value, onSave, editable, className, inputClassName }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const commit = () => {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) onSave(trimmed);
    else setDraft(value);
    setEditing(false);
  };

  if (editing && editable) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={e => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') { setDraft(value); setEditing(false); }
        }}
        className={inputClassName}
        onClick={e => e.stopPropagation()}
      />
    );
  }
  return (
    <span
      className={className}
      onClick={editable ? (e => { e.stopPropagation(); setDraft(value); setEditing(true); }) : undefined}
      style={editable ? { cursor: 'text' } : {}}
    >
      {value}
    </span>
  );
}

function SortableTaskItem({ item, habit, checked, editable, onToggleItem, onDeleteItem, onRenameItem }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };
  return (
    <div ref={setNodeRef} style={style} className={`habit-item ${checked ? 'checked' : ''}`}>
      {editable && (
        <div className="grip-handle task-grip" {...attributes} {...listeners}>
          <GripVertical size={14} />
        </div>
      )}
      <button
        className="item-check"
        style={{ '--color': habit.color }}
        onClick={() => onToggleItem(item.id)}
      >
        {checked ? <CheckCircle2 size={20} /> : <Circle size={20} />}
      </button>
      <EditableText
        value={item.label}
        onSave={(label) => onRenameItem(item.id, label)}
        editable={editable}
        className="item-label"
        inputClassName="item-label-input"
      />
      {editable && (
        <button className="icon-btn danger sm" onClick={() => onDeleteItem(item.id)}>
          <Trash2 size={14} />
        </button>
      )}
    </div>
  );
}

export default function HabitCard({ habit, log = {}, onToggleItem, onToggleHabit, onAddItem, onDeleteItem, onDelete, onReorderItems, onRenameHabit, onRenameItem, editable, dragHandleProps }) {
  const [expanded, setExpanded] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newLabel, setNewLabel] = useState('');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const itemsDone = habit.items.filter(i => log.items?.[i.id]).length;
  const allDone = log.completed;
  const progress = habit.items.length > 0 ? itemsDone / habit.items.length : 0;

  const handleAddItem = (e) => {
    e.preventDefault();
    if (newLabel.trim()) {
      onAddItem(habit.id, newLabel.trim());
      setNewLabel('');
      setAdding(false);
    }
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
    <div style={{ borderLeft: `3px solid ${habit.color}` }} className="habit-card">
      <div className="habit-header" onClick={() => !editable && setExpanded(e => !e)}>
        <div className="habit-header-left">
          {editable && (
            <div className="grip-handle" onClick={e => e.stopPropagation()} {...dragHandleProps}>
              <GripVertical size={16} />
            </div>
          )}
          <span className="habit-emoji">{habit.emoji}</span>
          <div>
            <EditableText
              value={habit.name}
              onSave={onRenameHabit}
              editable={editable}
              className="habit-name"
              inputClassName="habit-name-input"
            />
            <div className="habit-sub">{itemsDone}/{habit.items.length} tasks</div>
          </div>
        </div>
        <div className="habit-header-right">
          {!editable && (
            <button
              className={`habit-check-btn ${allDone ? 'done' : ''}`}
              style={{ '--color': habit.color }}
              onClick={e => { e.stopPropagation(); onToggleHabit(); }}
            >
              {allDone ? <CheckCircle2 size={26} /> : <Circle size={26} />}
            </button>
          )}
          {editable && (
            <button className="icon-btn danger" onClick={e => { e.stopPropagation(); onDelete(); }}>
              <Trash2 size={18} />
            </button>
          )}
          <button className="icon-btn" onClick={e => { e.stopPropagation(); setExpanded(v => !v); }}>
            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>
      </div>

      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${progress * 100}%`, background: habit.color }} />
      </div>

      {expanded && (
        <div className="habit-items">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={habit.items.map(i => i.id)} strategy={verticalListSortingStrategy}>
              {habit.items.map(item => (
                <SortableTaskItem
                  key={item.id}
                  item={item}
                  habit={habit}
                  checked={log.items?.[item.id] || false}
                  editable={editable}
                  onToggleItem={onToggleItem}
                  onDeleteItem={onDeleteItem}
                  onRenameItem={onRenameItem}
                />
              ))}
            </SortableContext>
          </DndContext>

          {editable && (
            adding ? (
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
            )
          )}
        </div>
      )}
    </div>
  );
}
