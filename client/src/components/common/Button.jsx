// MapMyDay · client/src/components/common/Button.jsx
// A button that uses only theme variables.
// Step 2.2 · Week 2 · docs/FILE-STRUCTURE.md

// variant: 'primary' (the main action), 'secondary' (everything else) or 'danger' (delete).
// type is 'button' by default: inside a <form> a plain <button> would submit the form.
export default function Button({ variant = 'primary', type = 'button', className = '', ...props }) {
  return <button type={type} className={`btn btn-${variant} ${className}`.trim()} {...props} />;
}
