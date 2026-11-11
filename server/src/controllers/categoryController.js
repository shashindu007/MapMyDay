// MapMyDay · server/src/controllers/categoryController.js
// Category CRUD. The owner is always part of the query. Refuse deleting a spend category that has expenses.
// Steps 2.6, 5.2 · Weeks 2, 5 · docs/FILE-STRUCTURE.md

const Category = require('../models/Category');
const AppError = require('../utils/AppError');

const NOT_FOUND = 'Category not found';
const DUPLICATE = 'A category with this name already exists';

const duplicateError = () => new AppError(400, DUPLICATE, [{ field: 'name', message: DUPLICATE }]);

// MongoDB answers code 11000 when a write breaks a unique index.
const isDuplicateKey = (err) => err.code === 11000;

// The rules in categoryRoutes.js have already checked and cleaned req.query, req.params and req.body.

const listCategories = async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.kind) filter.kind = req.query.kind;

  const categories = await Category.find(filter).sort({ kind: 1, name: 1 });
  res.json({ success: true, data: { categories } });
};

// The id AND the owner go in one query. Someone else's category is simply "not found",
// so nobody can learn which ids exist.
const getCategory = async (req, res) => {
  const category = await Category.findOne({ _id: req.params.id, user: req.user.id });
  if (!category) throw new AppError(404, NOT_FOUND);
  res.json({ success: true, data: { category } });
};

const createCategory = async (req, res) => {
  const { name, color, icon, kind = 'task' } = req.body;

  // The polite check: a clear answer in the normal case.
  if (await Category.exists({ user: req.user.id, kind, name })) throw duplicateError();

  try {
    // The owner comes from the token, never from the body.
    const category = await Category.create({ user: req.user.id, name, color, icon, kind });
    res.status(201).json({ success: true, data: { category } });
  } catch (err) {
    // The guarantee: two requests at the same moment both passed the check above, and the index stopped one.
    if (isDuplicateKey(err)) throw duplicateError();
    throw err;
  }
};

// Allow-list: only these can change. kind is not here, so it can never change after create.
const UPDATE_FIELDS = ['name', 'color', 'icon'];

const updateCategory = async (req, res) => {
  const body = req.body ?? {};
  const updates = Object.fromEntries(UPDATE_FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
  if (Object.keys(updates).length === 0) throw new AppError(400, 'Nothing to update');

  try {
    // runValidators: the schema rules also apply to updates, not only to create().
    const category = await Category.findOneAndUpdate(
      { _id: req.params.id, user: req.user.id },
      { $set: updates },
      { returnDocument: 'after', runValidators: true },
    );
    if (!category) throw new AppError(404, NOT_FOUND);
    res.json({ success: true, data: { category } });
  } catch (err) {
    // The new name is already used by another category of the same kind.
    if (isDuplicateKey(err)) throw duplicateError();
    throw err;
  }
};

const deleteCategory = async (req, res) => {
  const category = await Category.findOneAndDelete({ _id: req.params.id, user: req.user.id });
  if (!category) throw new AppError(404, NOT_FOUND);
  res.json({ success: true, message: 'Category deleted' });
};

module.exports = { listCategories, getCategory, createCategory, updateCategory, deleteCategory };
