export const isOverdue = (task) =>
  !task.completed && task.dueDate && new Date(task.dueDate) < new Date();

function formatDue(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function TaskCard({ task, onToggle, onEdit, onDelete }) {
  const overdue = isOverdue(task);

  return (
    <article className={`task ${task.completed ? 'done' : ''} ${overdue ? 'overdue' : ''}`}>
      <button
        className={`check ${task.completed ? 'checked' : ''}`}
        onClick={() => onToggle(task)}
        aria-label={task.completed ? 'Reopen task' : 'Mark as complete'}
        title={task.completed ? 'Reopen task' : 'Mark as complete'}
      >
        {task.completed ? '✓' : ''}
      </button>

      <div className="task-body">
        <div className="task-top">
          <h3 className="task-title">{task.title}</h3>
          <span className={`pill pill-${task.priority}`}>{task.priority}</span>
          {task.completed && <span className="pill pill-done">Completed</span>}
          {overdue && <span className="pill pill-overdue">Overdue</span>}
        </div>
        {task.description && <p className="task-desc">{task.description}</p>}
        <p className="task-meta">
          {task.dueDate ? <>📅 Due {formatDue(task.dueDate)}</> : <>No due date</>}
        </p>
      </div>

      <div className="task-actions">
        <button className="btn btn-ghost btn-sm" onClick={() => onEdit(task)}>
          Edit
        </button>
        <button className="btn btn-danger btn-sm" onClick={() => onDelete(task)}>
          Delete
        </button>
      </div>
    </article>
  );
}
