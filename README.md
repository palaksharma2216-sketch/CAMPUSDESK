# CampusDesk: Student Management Dashboard

A database-driven Student Management System built with Node.js, Express.js, MongoDB and Mongoose. It runs with MongoDB when `MONGODB_URI` is set, and with a local JSON file when it is not.

**Developed by Palak Sharma**

## Features
- Student schema with roll number (unique), name, course, semester and email
- Validation for required fields, semester range (1 to 8) and email format
- Full CRUD REST API
- Search by name or roll number
- Filters by course and semester
- Dashboard with total students, course-wise counts and a distribution chart
- Summary statistics computed with a MongoDB aggregation (`$facet`)
- Duplicate roll number detection (HTTP 409)
- Fictional sample students created on first run
- Responsive dashboard with a sidebar

## Technologies
Node.js, Express.js, MongoDB, Mongoose, HTML, CSS, JavaScript, Postman.

## Folder Structure