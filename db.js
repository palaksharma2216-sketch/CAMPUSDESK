// config/db.js - Connects to MongoDB when configured, otherwise uses JSON storage
const mongoose = require('mongoose');

async function connectDatabase() {
  const uri = (process.env.MONGODB_URI || '').trim();

  // Empty or still containing placeholder text: use the JSON fallback
  if (!uri || uri.includes('<username>') || uri.includes('<password>')) {
    console.log('MONGODB_URI is not set. Using JSON file storage.');
    return 'json';
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log('Connected to MongoDB.');
    return 'mongodb';
  } catch (err) {
    console.warn(`MongoDB connection failed (${err.message}). Using JSON file storage instead.`);
    return 'json';
  }
}

module.exports = { connectDatabase };