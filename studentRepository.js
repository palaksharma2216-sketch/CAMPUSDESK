// repositories/jsonStore.js - JSON file storage (used when MongoDB is not configured)
// repositories/studentRepository.js - Uses MongoDB when connected, otherwise the JSON file
const mongoose = require('mongoose');
const Student = require('../models/Student');
const jsonStore = require('./jsonStore');
const { sampleStudents } = require('../utils/sampleStudents');

// MongoDB is used only when its connection is open (readyState 1)
const usingMongo = () => mongoose.connection.readyState === 1;

// Removes Mongoose's internal __v field
const clean = (doc) => {
  if (!doc) return null;
  const { __v, ...rest } = doc;
  return rest;
};

// Escapes special characters so user search text is treated as plain text
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findAll(filters = {}) {
  if (usingMongo()) {
    const query = {};

    if (filters.search) {
      const pattern = new RegExp(escapeRegex(filters.search), 'i');
      query.$or = [{ name: pattern }, { rollNumber: pattern }];
    }
    if (filters.course) {
      query.course = new RegExp(`^${escapeRegex(filters.course)}$`, 'i');
    }
    if (filters.semester) {
      query.semester = filters.semester;
    }

    const docs = await Student.find(query).sort({ name: 1 }).lean();
    return docs.map(clean);
  }
  return jsonStore.findAll(filters);
}

async function findById(id) {
  if (usingMongo()) {
    return clean(await Student.findById(id).lean());
  }
  return jsonStore.findById(id);
}

async function findByRollNumber(rollNumber, excludeId) {
  if (usingMongo()) {
    const query = { rollNumber };
    if (excludeId) query._id = { $ne: excludeId };
    return clean(await Student.findOne(query).lean());
  }
  return jsonStore.findByRollNumber(rollNumber, excludeId);
}

async function create(data) {
  if (usingMongo()) {
    const doc = await Student.create(data);
    return clean(doc.toObject());
  }
  return jsonStore.create(data);
}

async function update(id, data) {
  if (usingMongo()) {
    const doc = await Student.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
    return clean(doc);
  }
  return jsonStore.update(id, data);
}

async function remove(id) {
  if (usingMongo()) {
    const doc = await Student.findByIdAndDelete(id);
    return Boolean(doc);
  }
  return jsonStore.remove(id);
}

// Summary statistics: MongoDB aggregation pipeline with $facet
async function stats() {
  if (usingMongo()) {
    const [result] = await Student.aggregate([
      {
        $facet: {
          total: [{ $count: 'count' }],
          courses: [
            { $group: { _id: '$course', count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ],
          semesters: [
            { $group: { _id: '$semester', count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
          ],
        },
      },
    ]);

    return {
      total: result.total[0]?.count || 0,
      courses: result.courses.map((c) => ({ course: c._id, count: c.count })),
      semesters: result.semesters.map((s) => ({ semester: s._id, count: s.count })),
    };
  }
  return jsonStore.stats();
}

// Adds fictional sample students on first run
async function seedIfEmpty() {
  if (usingMongo()) {
    const count = await Student.countDocuments();
    if (count === 0) {
      await Student.insertMany(sampleStudents);
      console.log('Sample students added to MongoDB.');
    }
  } else {
    await jsonStore.seedIfMissing(sampleStudents);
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
  seedIfEmpty,
};