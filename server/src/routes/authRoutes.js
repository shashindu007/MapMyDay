// MapMyDay · server/src/routes/authRoutes.js
// /api/auth routes with their limiters and validation rules.
// Steps 1.7, 1.9, 1.10, 4.7, 5.5 · Weeks 1, 4, 5 · docs/FILE-STRUCTURE.md

const express = require('express');
const { register, login } = require('../controllers/authController');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);

module.exports = router;
