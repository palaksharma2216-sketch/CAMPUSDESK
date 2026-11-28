// controllers/studentController.js - Business logic for each endpoint
const repo = require('../repositories/studentRepository');
const { validateStudent } = require('../utils/validateStudent');

// A valid ID is 24 hexadecimal characters (MongoDB ObjectId format)
const ID_REGEX = /^[a-fA-F0-9]{24}$/;

// Reads search, course and semester from the query string
function parseFilters(query) {
  const filters = {
    search: typeof query.search === 'string' ? query.search.trim() : '',
    course: typeof query.course === 'string' ? query.course.trim() : '',
  };

  if (query.semester !== undefined && query.semester !== '') {
    const semester = Number(query.semester);
    if (!Number.isInteger(semester) || semester < 1 || semester > 8) {
      return { error: 'Semester filter must be a whole number from 1 to 8' };
    }
    filters.semester = semester;
  }

  return { filters };
}

// ---------- GET /api/students ----------
exports.getStudents = async (req, res, next) => {
  try {
    const { filters, error } = parseFilters(req.query);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const students = await repo.findAll(filters);
    res.status(200).json({ success: true, count: students.length, data: students });
  } catch (err) {
    next(err);
  }
};

// ---------- GET /api/students/stats/summary ----------
exports.getSummary = async (req, res, next) => {
  try {
    const summary = await repo.stats();
    res.status(200).json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
};

// ---------- GET /api/students/:id ----------
exports.getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!ID_REGEX.test(id)) {
      return res.status(400).json({ success: false, message: 'Invalid student ID format' });
    }

    const student = await repo.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.status(200).json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
};

// ---------- POST /api/students ----------
exports.createStudent = async (req, res, next) => {
  try {
    const { errors, data } = validateStudent(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }

    if (await repo.findByRollNumber(data.rollNumber)) {
      return res.status(409).json({
        success: false,
        message: `Roll number "${data.rollNumber}" already exists`,
      });
    }

    const student = await repo.create(data);
    res.status(201).json({ success: true, message: 'Student registered successfully', data: student });
  } catch (err) {
    next(err);
  }
};

// ---------- PUT /api/students/:id ----------
exports.updateStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!ID_REGEX.test(id)) {
      return res.status(400).json({ success: false, message: 'Invalid student ID format' });
    }

    const { errors, data } = validateStudent(req.body);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }

    const existing = await repo.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    // The roll number may stay the same for this student, but not belong to someone else
    if (await repo.findByRollNumber(data.rollNumber, id)) {
      return res.status(409).json({
        success: false,
        message: `Roll number "${data.rollNumber}" already exists`,
      });
    }

    const updated = await repo.update(id, data);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.status(200).json({ success: true, message: 'Student updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
};

// ---------- DELETE /api/students/:id ----------
exports.deleteStudent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!ID_REGEX.test(id)) {
      return res.status(400).json({ success: false, message: 'Invalid student ID format' });
    }

    const deleted = await repo.remove(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Student not found' });
    }

    res.status(200).json({ success: true, message: 'Student deleted successfully' });
  } catch (err) {
    next(err);
  }
};