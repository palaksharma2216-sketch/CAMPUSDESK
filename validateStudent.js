// utils/validateStudent.js - Validates and cleans student input
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLL_REGEX = /^[A-Z0-9-]{3,20}$/; // checked after converting to uppercase

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

// Converts numbers and numeric strings (form values are strings). Returns NaN otherwise.
function toNumber(value) {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

function validateStudent(body = {}) {
  const errors = [];

  const rollNumber = cleanText(body.rollNumber).toUpperCase();
  const name = cleanText(body.name);
  const course = cleanText(body.course);
  const email = cleanText(body.email).toLowerCase();
  const semester = toNumber(body.semester);

  // Roll number
  if (!rollNumber) {
    errors.push('Roll number is required');
  } else if (!ROLL_REGEX.test(rollNumber)) {
    errors.push('Roll number must be 3 to 20 letters, numbers or hyphens');
  }

  // Name
  if (!name) {
    errors.push('Name is required');
  } else if (name.length < 2 || name.length > 80) {
    errors.push('Name must be 2 to 80 characters');
  }

  // Course
  if (!course) {
    errors.push('Course is required');
  } else if (course.length > 60) {
    errors.push('Course cannot exceed 60 characters');
  }

  // Semester
  if (Number.isNaN(semester)) {
    errors.push('Semester is required');
  } else if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
    errors.push('Semester must be a whole number from 1 to 8');
  }

  // Email
  if (!email) {
    errors.push('Email is required');
  } else if (!EMAIL_REGEX.test(email)) {
    errors.push('Please enter a valid email address');
  }

  return {
    errors,
    data: { rollNumber, name, course, semester, email },
  };
}

module.exports = { validateStudent };