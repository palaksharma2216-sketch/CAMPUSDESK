// server.js - CampusDesk entry point
require('dotenv').config();

const path = require('path');
const express = require('express');

const { connectDatabase } = require('./config/db');
const studentRepository = require('./repositories/studentRepository');
const studentRoutes = require('./routes/studentRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

// ---------- Global middleware ----------
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- Routes ----------
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'CampusDesk API is running',
    storage: app.locals.storage,
  });
});

app.use('/api/students', studentRoutes);
app.use('/api', notFound);

// ---------- Error handling (must be last) ----------
app.use(errorHandler);

// ---------- Start ----------
async function start() {
  const storage = await connectDatabase(); // 'mongodb' or 'json'
  app.locals.storage = storage;

  await studentRepository.seedIfEmpty(); // adds fictional sample students on first run

  app.listen(PORT, () => {
    console.log(`CampusDesk running at http://localhost:${PORT}`);
    console.log(`Storage mode: ${storage === 'mongodb' ? 'MongoDB' : 'JSON file (data/students.json)'}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});