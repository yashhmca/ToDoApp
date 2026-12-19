import { useState, useEffect, useCallback } from 'react';
import api, { errMsg } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import TaskCard from '../components/TaskCard.jsx';
import TaskForm from '../components/TaskForm.jsx';

const TABS = [
  { key: 'all', label: 'All', stat: 'total' },
  { key: 'pending', label: 'Pending', stat: 'pending' },
  { key: 'upcoming', label: 'Upcoming', stat: 'upcoming' },
  { key: 'overdue', label: 'Overdue', stat: 'overdue' },
  { key: 'completed', label: 'Completed', stat: 'completed' },
];

const EMPTY_TEXT = {
  all: 'No tasks yet. Add your first task to get started!',
  pending: 'Nothing pending — nice work!',
  upcoming: 'No upcoming tasks with a due date.',
  overdue: 'No overdue tasks. You are all caught up.',
  completed: 'No completed tasks yet.',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [priority, setPriority] = useState('');
  const [sort, setSort] = useState('due');
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0, overdue: 0, upcoming: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formTask, setFormTask] = useState(undefined); // undefined = closed, null = new, object = edit
  const [toDelete, setToDelete] = useState(null);

  // debounce search typing
  useEffect(() => {
    const t = setTimeout(() => setQuery(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setError('');
    try {
      const params = { sort };
      if (tab !== 'all') params.status = tab;
      if (priority) params.priority = priority;
      if (query.trim()) params.q = query.trim();
      const [t, s] = await Promise.all([api.get('/tasks', { params }), api.get('/tasks/stats')]);
      setTasks(t.data.tasks);
      setStats(s.data.stats);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setLoading(false);
    }
  }, [tab, priority, query, sort]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (task) => {
    try {
      await api.patch(`/tasks/${task._id}/toggle`);
      load();
    } catch (err) {
      setError(errMsg(err));
    }
  };

  const confirmDelete = async () => {
    try {
      await api.delete(`/tasks/${toDelete._id}`);
      setToDelete(null);
      load();
    } catch (err) {
      setError(errMsg(err));
      setToDelete(null);
    }
  };

  const hasFilters = query || priority;
  const firstName = (user?.name || '').split(' ')[0];

  return (
    <main className="container">
      <div className="page-head">
        <div>
          <h1>Hello, {firstName} 👋</h1>
          <p className="muted">Here is what’s on your plate.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setFormTask(null)}>
          + New task
        </button>
      </div>

      <section className="stats">
        {TABS.map((t) => (
          <button
            key={t.key}
            className={`stat stat-${t.key} ${tab === t.key ? 'active' : ''}`}
            onClick={() => setTab(t.key)}
          >
            <span className="stat-num">{stats[t.stat]}</span>
            <span className="stat-label">{t.label}</span>
          </button>
        ))}
      </section>

      <section className="toolbar">
        <div className="search">
          <span>🔍</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks by title or description…" />
          {search && (
            <button className="icon-btn" onClick={() => setSearch('')} aria-label="Clear search">
              ✕
            </button>
          )}
        </div>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Filter by priority">
          <option value="">All priorities</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort tasks">
          <option value="due">Sort: Due date</option>
          <option value="priority">Sort: Priority</option>
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
        </select>
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="empty">Loading your tasks…</div>
      ) : tasks.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">📝</div>
          <p>{hasFilters ? 'No tasks match your search or filters.' : EMPTY_TEXT[tab]}</p>
          {!hasFilters && tab === 'all' && (
            <button className="btn btn-primary" onClick={() => setFormTask(null)}>
              + Add a task
            </button>
          )}
        </div>
      ) : (
        <section className="task-list">
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} onToggle={toggle} onEdit={setFormTask} onDelete={setToDelete} />
          ))}
        </section>
      )}

      {formTask !== undefined && (
        <TaskForm
          task={formTask}
          onClose={() => setFormTask(undefined)}
          onSaved={() => {
            setFormTask(undefined);
            load();
          }}
        />
      )}

      {toDelete && (
        <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && setToDelete(null)}>
          <div className="modal modal-sm">
            <h2>Delete task?</h2>
            <p className="muted">
              “{toDelete.title}” will be permanently deleted. This can’t be undone.
            </p>
            <div className="modal-foot">
              <button className="btn btn-ghost" onClick={() => setToDelete(null)}>
                Cancel
              </button>
              <button className="btn btn-danger-solid" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
