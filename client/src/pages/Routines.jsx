// MapMyDay · client/src/pages/Routines.jsx
// The list of routines. The form is in components/routines/RoutineForm.jsx.
// Steps 3.4, 5.8, UI-10, UI-15 · Weeks 3, 5 · docs/FILE-STRUCTURE.md

import { useEffect, useState } from 'react';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import EmptyState from '../components/common/EmptyState';
import LoadError from '../components/common/LoadError';
import Spinner, { Blank } from '../components/common/Spinner';
import RoutineCard from '../components/routines/RoutineCard';
import RoutineForm from '../components/routines/RoutineForm';
import { useRoutines } from '../context/RoutineContext';
import { useToast } from '../context/ToastContext';

export default function Routines() {
  const { routines, isLoaded, error, fetchRoutines, toggleRoutine, deleteRoutine } = useRoutines();
  const { pushToast } = useToast();
  const [editing, setEditing] = useState(null); // null, 'new', or a routine
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchRoutines();
  }, [fetchRoutines]);

  const handleToggle = async (routine) => {
    try {
      const updated = await toggleRoutine(routine.id, !routine.is_active);
      pushToast(updated.is_active ? `${updated.name} is on` : `${updated.name} is off`, 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteRoutine(toDelete.id);
      pushToast('Routine deleted', 'success');
    } catch (err) {
      pushToast(err.message, 'error');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  let list;
  if (!isLoaded) {
    list = !error && (
      <Spinner label="Loading your routines…">
        <Blank rem={12} />
        <Blank rem={12} />
      </Spinner>
    );
  } else if (routines.length === 0) {
    list = (
      <EmptyState seed="routines" title="No routines yet" text="A routine is a set of steps that repeats, like a morning routine.">
        <Button variant="secondary" onClick={() => setEditing('new')}>
          New routine
        </Button>
      </EmptyState>
    );
  } else {
    list = (
      <ul className="task-list routine-list">
        {routines.map((routine) => (
          <RoutineCard
            key={routine.id}
            routine={routine}
            onToggle={() => handleToggle(routine)}
            onEdit={() => setEditing(routine)}
            onDelete={() => setToDelete(routine)}
          />
        ))}
      </ul>
    );
  }

  return (
    <section className="page">
      <div className="page-head">
        <div>
          <h1>Routines</h1>
          <p className="page-note">Steps that repeat on the days you choose.</p>
        </div>
        <Button onClick={() => setEditing('new')}>New routine</Button>
      </div>

      {error && <LoadError what="Your routines" error={error} isOld={isLoaded} onRetry={() => fetchRoutines({ isRetry: true })} />}
      {list}

      <RoutineForm editing={editing} onClose={() => setEditing(null)} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this routine?"
        message={toDelete ? `"${toDelete.name}" and its daily copies will be removed. This cannot be undone.` : ''}
        confirmLabel="Delete"
        busyLabel="Deleting…"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
