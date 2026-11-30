// MapMyDay · server/src/controllers/categoryController.js
// Category CRUD. The owner is always part of the query. Refuse deleting a spend category that has expenses.
// Steps 2.6, 5.2, 5.6 · Weeks 2, 5 · docs/FILE-STRUCTURE.md

const Category = require('../models/Category');
const Expense = require('../models/Expense');
const Budget = require('../models/Budget');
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

// The list has no pages (every form needs all categories at once), so it must stay short:
// the limit is on how many can be MADE (Step 5.6, guide Part 7: "Lists have a maximum page size").
const MAX_PER_KIND = 100;

const createCategory = async (req, res) => {
  const { name, color, icon, kind = 'task' } = req.body;

  if ((await Category.countDocuments({ user: req.user.id, kind })) >= MAX_PER_KIND) {
    throw new AppError(400, `You can have at most ${MAX_PER_KIND} ${kind === 'spend' ? 'spending' : 'task'} categories`);
  }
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

const IN_USE = 'This category still has expenses. Move or delete them first.';

const deleteCategory = async (req, res) => {
  const owned = { _id: req.params.id, user: req.user.id };
  const category = await Category.findOne(owned);
  if (!category) throw new AppError(404, NOT_FOUND);

  if (category.kind === 'spend') {
    // Expenses point at their category by id. Deleting it would leave money with no category,
    // so the delete is refused. 409 Conflict: the request is fine, but the data is in the way.
    if (await Expense.exists({ user: req.user.id, category: category._id })) throw new AppError(409, IN_USE);
    // A budget without expenses means nothing without its category: it goes too.
    await Budget.deleteMany({ user: req.user.id, category: category._id });
  }

  // A task category is only a name copied into each task (Task.category), so deleting it changes no task.
  await Category.deleteOne(owned);
  res.json({ success: true, message: 'Category deleted' });
};

module.exports = { listCategories, getCategory, createCategory, updateCategory, deleteCategory };
