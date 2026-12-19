const router = require('express').Router();
const mongoose = require('mongoose');
const { Task } = require('../models');
const { wrap, auth } = require('../middleware');

const PRIORITIES = ['low', 'medium', 'high'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Privacy: every query is scoped to req.user.id (from the JWT), so other users' tasks match nothing (404).
const owned = (req) => ({ _id: req.params.id, user: req.user.id });

// undefined = not sent, null = cleared, false = invalid, Date = valid.
const parseDueDate = (value) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? false : d;
};

router.use(auth);

// List tasks with status, priority, search and sort filters.
router.get(
  '/',
  wrap(async (req, res) => {
    const { status, priority, q, sort, from, to } = req.query;
    const now = new Date();
    const filter = { user: req.user.id };

    if (status === 'completed') filter.completed = true;
    else if (status === 'pending') filter.completed = false;
    else if (status === 'overdue') Object.assign(filter, { completed: false, dueDate: { $lt: now } });
    else if (status === 'upcoming') Object.assign(filter, { completed: false, dueDate: { $gte: now } });

    if (PRIORITIES.includes(priority)) filter.priority = priority;

    if (q && q.trim()) {
      const rx = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [{ title: rx }, { description: rx }];
    }

    if (from || to) {
      filter.dueDate = { ...(filter.dueDate || {}) };
      if (from) filter.dueDate.$gte = new Date(from);
      if (to) filter.dueDate.$lte = new Date(to);
    }

    const sortMap = { due: { dueDate: 1 }, newest: { createdAt: -1 }, oldest: { createdAt: 1 }, priority: {} };
    const tasks = await Task.find(filter).sort(sortMap[sort] || sortMap.newest);

    if (sort === 'priority') {
      const rank = { high: 0, medium: 1, low: 2 };
      tasks.sort((a, b) => rank[a.priority] - rank[b.priority]);
    }
    if (sort === 'due') {
      const t = (task) => (task.dueDate ? task.dueDate.getTime() : Infinity);
      tasks.sort((a, b) => (t(a) === t(b) ? 0 : t(a) < t(b) ? -1 : 1));
    }
    res.json({ tasks });
  })
);

// Counts for the overview cards.
router.get(
  '/stats',
  wrap(async (req, res) => {
    const now = new Date();
    const user = new mongoose.Types.ObjectId(req.user.id);
    const count = (extra = {}) => Task.countDocuments({ user, ...extra });
    const [total, completed, pending, overdue, upcoming] = await Promise.all([
      count(),
      count({ completed: true }),
      count({ completed: false }),
      count({ completed: false, dueDate: { $lt: now } }),
      count({ completed: false, dueDate: { $gte: now } }),
    ]);
    res.json({ stats: { total, completed, pending, overdue, upcoming } });
  })
);

// Create a task owned by the logged-in user.
router.post(
  '/',
  wrap(async (req, res) => {
    const { title, description, priority, dueDate } = req.body;
    if (!title || !String(title).trim()) return res.status(400).json({ message: 'Title is required' });
    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: 'Priority must be low, medium or high' });
    }
    const due = parseDueDate(dueDate);
    if (due === false) return res.status(400).json({ message: 'Invalid due date' });

    const task = await Task.create({ user: req.user.id, title, description, priority, dueDate: due ?? null });
    res.status(201).json({ task });
  })
);

// Get one task.
router.get(
  '/:id',
  wrap(async (req, res) => {
    const task = await Task.findOne(owned(req));
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ task });
  })
);

// Edit a task.
router.put(
  '/:id',
  wrap(async (req, res) => {
    const { title, description, priority, dueDate } = req.body;
    const task = await Task.findOne(owned(req));
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (title !== undefined) {
      if (!String(title).trim()) return res.status(400).json({ message: 'Title cannot be empty' });
      task.title = title;
    }
    if (description !== undefined) task.description = description;
    if (priority !== undefined) {
      if (!PRIORITIES.includes(priority)) {
        return res.status(400).json({ message: 'Priority must be low, medium or high' });
      }
      task.priority = priority;
    }
    if (dueDate !== undefined) {
      const due = parseDueDate(dueDate);
      if (due === false) return res.status(400).json({ message: 'Invalid due date' });
      task.dueDate = due;
    }
    await task.save();
    res.json({ task });
  })
);

// Mark complete or reopen.
router.patch(
  '/:id/toggle',
  wrap(async (req, res) => {
    const task = await Task.findOne(owned(req));
    if (!task) return res.status(404).json({ message: 'Task not found' });
    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date() : null;
    await task.save();
    res.json({ task });
  })
);

// Delete a task.
router.delete(
  '/:id',
  wrap(async (req, res) => {
    if (!(await Task.findOneAndDelete(owned(req)))) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  })
);

module.exports = router;
