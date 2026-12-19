require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { notFound, errorHandler } = require('./middleware');

// Defaults let the app run with no .env on a machine with local MongoDB; override via .env.
const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/todo_app';
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'dev-only-secret-set-JWT_SECRET-in-env';
  console.warn('Using the default dev JWT secret. Set JWT_SECRET in backend/.env for real use.');
}

const app = express();

// Allow any localhost frontend port, plus origins listed in CLIENT_URL.
const extraOrigins = (process.env.CLIENT_URL || '').split(',').filter(Boolean);
app.use(
  cors({
    origin: (origin, cb) =>
      cb(null, !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) || extraOrigins.includes(origin)),
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/tasks', require('./routes/tasks'));
app.use(notFound);
app.use(errorHandler);

// Connect to MongoDB, then start listening.
mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error(`Could not connect to MongoDB at ${MONGO_URI}\n${err.message}`);
    console.error('Start MongoDB (or set MONGO_URI in backend/.env) and try again.');
    process.exit(1);
  });
