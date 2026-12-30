// MapMyDay · client/src/components/settings/PhotoField.jsx
// The profile photo: shown, changed (made small in the browser first) and removed.
// Step 5.5, UI-15 · docs/FILE-STRUCTURE.md

import { useEffect, useId, useState } from 'react';
import * as authApi from '../../api/auth';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatKb, shrinkPhoto } from '../../utils/image';
import Button from '../common/Button';

// The photo is NOT in `user` (too big to carry on every request): it is asked for once, here.
export default function PhotoField() {
  const { user, savePhoto, removePhoto } = useAuth();
  const { pushToast } = useToast();
  const inputId = useId();
  const [photo, setPhoto] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Only when there is a photo to fetch (user.photo_updated_at is set). Once, when the page opens.
  useEffect(() => {
    if (!user.photo_updated_at) return undefined;
    let active = true;
    authApi
      .getPhoto()
      .then((data) => active && setPhoto(data.profile_image))
      .catch(() => {}); // no picture is not worth an error: the initials show instead
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once: after a save we already have the picture
  }, []);

  const choose = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so choosing the same file again still counts as a change
    if (!file) return;
    setBusy(true);
    setError('');
    setNote('');
    try {
      // A 5 MB phone photo becomes a 256 px JPEG of a few KB, here in the browser. Only that is sent.
      const small = await shrinkPhoto(file);
      await savePhoto(small.dataUrl);
      setPhoto(small.dataUrl);
      setNote(`Saved as ${small.width} × ${small.height} px, ${formatKb(small.chars)} (the photo you chose was ${formatKb(file.size)}).`);
      pushToast('Photo saved', 'success');
    } catch (err) {
      setError(err.fields?.profile_image || err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await removePhoto();
      setPhoto('');
      setNote('');
      pushToast('Photo removed', 'success');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="settings-photo-row">
      {photo ? (
        <img className="settings-photo" src={photo} alt="Your profile photo" width={96} height={96} />
      ) : (
        <div className="settings-photo settings-photo-empty" role="img" aria-label="No profile photo yet">
          {initials}
        </div>
      )}
      <div className="settings-photo-actions">
        {/* The real file input is hidden but still focusable; the label looks like a button and
            opens it. The focus ring is drawn on the label (App.css), so a keyboard user sees it. */}
        <input id={inputId} className="visually-hidden settings-photo-input" type="file" accept="image/*" disabled={busy} onChange={choose} />
        <label htmlFor={inputId} className={`btn btn-secondary${busy ? ' is-busy' : ''}`}>
          {busy ? 'Working…' : photo ? 'Change photo' : 'Choose a photo'}
        </label>
        {photo && (
          <Button variant="secondary" onClick={remove} disabled={busy}>
            Remove photo
          </Button>
        )}
        <p className="settings-hint" aria-live="polite">
          {note || 'Any photo works: it is made small (256 px) on this device before it is sent.'}
        </p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
