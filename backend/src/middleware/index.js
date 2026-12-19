const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Forwards async errors to the error handler.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Verifies the JWT and sets req.user.id; the user identity always comes from the token.
const auth = wrap(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Not authenticated' });
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    if (!(await User.exists({ _id: id }))) return res.status(401).json({ message: 'User no longer exists' });
    req.user = { id };
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
});

const notFound = (req, res) =>
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// Maps Mongoose/Mongo errors to clean JSON responses.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join(', ') });
  }
  if (err.name === 'CastError') return res.status(404).json({ message: 'Resource not found' });
  if (err.code === 11000) return res.status(409).json({ message: 'Email is already registered' });
  console.error(err);
  res.status(500).json({ message: 'Server error' });
};

module.exports = { wrap, auth, notFound, errorHandler };
