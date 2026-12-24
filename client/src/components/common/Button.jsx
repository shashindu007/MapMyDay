// MapMyDay · client/src/components/common/Button.jsx
// A button that uses only theme variables.
// Steps 2.2, UI-03 · Week 2 · docs/FILE-STRUCTURE.md

// variant: 'primary' (the ONE main action of a page or panel), 'secondary' (other actions),
// 'quiet' (actions that should not call for attention: edit, delete, reopen) or
// 'danger' (only the last step of a delete, inside the confirm dialog).
// type is 'button' by default: inside a <form> a plain <button> would submit the form.
export default function Button({ variant = 'primary', type = 'button', className = '', ...props }) {
  return <button type={type} className={`btn btn-${variant} ${className}`.trim()} {...props} />;
}
