// MapMyDay · server/src/utils/status.js
// Translate statuses between slots ('missed') and routine items ('skipped').
// Step 3.6 · Week 3 · docs/FILE-STRUCTURE.md

// The two collections use different words for "did not happen":
//   a schedule slot is 'missed' (it can also be 'cancelled'),
//   a routine item is 'skipped'.
// These two functions are the ONLY place that translation lives. Everything that keeps a
// slot and its routine item in step (Step 3.6) goes through them, so the words can never drift.

// The item said something; what should its slot say?
const slotStatusForItem = (itemStatus) => (itemStatus === 'skipped' ? 'missed' : itemStatus);

// The slot said something; what should its item say?
const itemStatusForSlot = (slotStatus) =>
  slotStatus === 'missed' || slotStatus === 'cancelled' ? 'skipped' : slotStatus;

module.exports = { slotStatusForItem, itemStatusForSlot };
