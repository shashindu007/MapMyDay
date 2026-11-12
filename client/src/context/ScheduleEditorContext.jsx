// MapMyDay · client/src/context/ScheduleEditorContext.jsx
// openEditor(date) from any page.
// Step 3.3 · Week 3 · docs/FILE-STRUCTURE.md

import { createContext, useContext, useMemo, useState } from 'react';

const ScheduleEditorContext = createContext(null);

// Holds only ONE thing: which date the editor is open for (null means closed).
// The "New task" button in the top bar, the Dashboard and the Today page all call openEditor(date);
// the editor itself lives once, in the app shell, and watches this value.
export function ScheduleEditorProvider({ children }) {
  const [editingDate, setEditingDate] = useState(null);

  const value = useMemo(
    () => ({
      editingDate,
      openEditor: (date) => setEditingDate(date),
      closeEditor: () => setEditingDate(null),
    }),
    [editingDate],
  );
  return <ScheduleEditorContext.Provider value={value}>{children}</ScheduleEditorContext.Provider>;
}

export const useScheduleEditor = () => {
  const value = useContext(ScheduleEditorContext);
  if (!value) throw new Error('useScheduleEditor must be used inside <ScheduleEditorProvider>');
  return value;
};
