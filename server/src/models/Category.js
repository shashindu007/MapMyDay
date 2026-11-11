// MapMyDay · server/src/models/Category.js
// Category schema with kind 'task' or 'spend'. Unique index { user, kind, name }.
// Step 2.6 · Week 2 · docs/FILE-STRUCTURE.md

const mongoose = require('mongoose');

const KINDS = ['task', 'spend'];
const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

const categorySchema = new mongoose.Schema(
  {
    // The owner. Every query in the controller includes it.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
    color: { type: String, default: '#3B82F6', match: [HEX_COLOR, 'Colour must look like #3B82F6'] },
    icon: { type: String, trim: true, maxlength: 50, default: '' },
    // immutable: Mongoose drops any try to change it after the category is created.
    kind: { type: String, enum: KINDS, default: 'task', immutable: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

// The database itself refuses a second category with the same owner, kind and name.
// Two requests at the same moment can both pass a check in code. They cannot both pass this.
categorySchema.index({ user: 1, kind: 1, name: 1 }, { unique: true });

const Category = mongoose.model('Category', categorySchema);

module.exports = Category;
module.exports.KINDS = KINDS;
module.exports.HEX_COLOR = HEX_COLOR;
