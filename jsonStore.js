// repositories/jsonStore.js - JSON file storage (used when MongoDB is not configured)
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'students.json');

async function readAll() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    return raw.trim() ? JSON.parse(raw) : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function writeAll(students) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(students, null, 2));
}

// 24 hex characters, the same format as MongoDB ObjectIds
function newId() {
  return crypto.randomBytes(12).toString('hex');
}

// Search by name or roll number, and filter by course and semester
async function findAll(filters = {}) {
  let students = await readAll();

  if (filters.search) {
    const term = filters.search.toLowerCase();
    students = students.filter(
      (s) => s.name.toLowerCase().includes(term) || s.rollNumber.toLowerCase().includes(term)
    );
  }
  if (filters.course) {
    const course = filters.course.toLowerCase();
    students = students.filter((s) => s.course.toLowerCase() === course);
  }
  if (filters.semester) {
    students = students.filter((s) => s.semester === filters.semester);
  }

  return students.sort((a, b) => a.name.localeCompare(b.name));
}

async function findById(id) {
  const students = await readAll();
  return students.find((s) => s._id === id) || null;
}

async function findByRollNumber(rollNumber, excludeId) {
  const students = await readAll();
  return students.find((s) => s.rollNumber === rollNumber && s._id !== excludeId) || null;
}

async function create(data) {
  const students = await readAll();
  const now = new Date().toISOString();
  const student = { _id: newId(), ...data, createdAt: now, updatedAt: now };
  students.push(student);
  await writeAll(students);
  return student;
}

async function update(id, data) {
  const students = await readAll();
  const index = students.findIndex((s) => s._id === id);
  if (index === -1) return null;

  students[index] = { ...students[index], ...data, updatedAt: new Date().toISOString() };
  await writeAll(students);
  return students[index];
}

async function remove(id) {
  const students = await readAll();
  const index = students.findIndex((s) => s._id === id);
  if (index === -1) return false;

  students.splice(index, 1);
  await writeAll(students);
  return true;
}

// Same summary shape as the MongoDB aggregation
async function stats() {
  const students = await readAll();
  const courseCounts = new Map();
  const semesterCounts = new Map();

  for (const s of students) {
    courseCounts.set(s.course, (courseCounts.get(s.course) || 0) + 1);
    semesterCounts.set(s.semester, (semesterCounts.get(s.semester) || 0) + 1);
  }

  return {
    total: students.length,
    courses: [...courseCounts.entries()]
      .map(([course, count]) => ({ course, count }))
      .sort((a, b) => a.course.localeCompare(b.course)),
    semesters: [...semesterCounts.entries()]
      .map(([semester, count]) => ({ semester, count }))
      .sort((a, b) => a.semester - b.semester),
  };
}

// Creates the sample data file only on the first run (when the file does not exist)
async function seedIfMissing(sampleData) {
  try {
    await fs.access(DATA_FILE);
  } catch {
    const now = new Date().toISOString();
    await writeAll(sampleData.map((s) => ({ _id: newId(), ...s, createdAt: now, updatedAt: now })));
    console.log('Sample students created in data/students.json');
  }
}

module.exports = {
  findAll,
  findById,
  findByRollNumber,
  create,
  update,
  remove,
  stats,
  seedIfMissing,
};