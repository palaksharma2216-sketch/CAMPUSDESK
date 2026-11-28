// routes/studentRoutes.js - Maps URLs to controller functions
// routes/studentRoutes.js - Maps URLs to controller functions
const express = require('express');
const controller = require('../controllers/studentController');

const router = express.Router();

// GET  /api/students          -> list students (supports ?search=&course=&semester=)
// POST /api/students          -> register a student
router.route('/')
  .get(controller.getStudents)
  .post(controller.createStudent);

// GET /api/students/stats/summary -> dashboard statistics (defined BEFORE /:id)
router.get('/stats/summary', controller.getSummary);

// GET    /api/students/:id -> get one student
// PUT    /api/students/:id -> update a student
// DELETE /api/students/:id -> delete a student
router.route('/:id')
  .get(controller.getStudentById)
  .put(controller.updateStudent)
  .delete(controller.deleteStudent);

module.exports = router;