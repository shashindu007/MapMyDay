// MapMyDay · server/src/routes/categoryRoutes.js
// /api/categories routes.
// Step 2.6 · Week 2 · docs/FILE-STRUCTURE.md

const express = require('express');
const { body, param, query } = require('express-validator');
const {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { KINDS } = require('../models/Category');
const { HEX_COLOR, COLOR_MESSAGE } = require('../utils/colors');

// optional: the field may be left out, as in an update. If it is sent, it is still checked.
const field = (name, optional) => (optional ? body(name).optional() : body(name));

// isString() first: an object like { "$gt": "" } must never reach a database query.
const nameRule = (optional = false) =>
  field('name', optional)
    .isString().withMessage('Name is required').bail()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('Name must be 1 to 100 characters');

const colorRule = () =>
  body('color')
    .optional()
    .isString().withMessage('Colour must be text').bail()
    .trim()
    .matches(HEX_COLOR).withMessage(COLOR_MESSAGE);

const iconRule = () =>
  body('icon')
    .optional()
    .isString().withMessage('Icon must be text').bail()
    .trim()
    .isLength({ max: 50 }).withMessage('Icon must be at most 50 characters');

const kindMessage = `Kind must be ${KINDS.join(' or ')}`;

// A MongoDB id is 24 letters and digits. Anything else cannot be a real id.
const idRule = () => param('id').isMongoId().withMessage('Invalid id');

const listRules = [query('kind').optional().isString().withMessage(kindMessage).bail().isIn(KINDS).withMessage(kindMessage), validate];
const createRules = [
  nameRule(),
  colorRule(),
  iconRule(),
  body('kind').optional().isString().withMessage(kindMessage).bail().isIn(KINDS).withMessage(kindMessage),
  validate,
];
// No kind rule here: the controller ignores kind on an update, so it can never change.
const updateRules = [idRule(), nameRule(true), colorRule(), iconRule(), validate];
const idRules = [idRule(), validate];

const router = express.Router();

// Every category route needs a logged-in user.
router.use(requireAuth);

router.get('/', listRules, listCategories);
router.post('/', createRules, createCategory);
router.get('/:id', idRules, getCategory);
router.put('/:id', updateRules, updateCategory);
router.delete('/:id', idRules, deleteCategory);

module.exports = router;
