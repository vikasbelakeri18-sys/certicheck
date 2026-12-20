import './FormField.css'

/*
 * Reusable labelled input with a leading icon, an optional trailing action
 * (e.g. a password visibility toggle) and an accessible error message.
 *
 * Props: id, label, icon (component), error, action (node), and any <input> prop.
 */
export default function FormField({ id, label, icon: Icon, error, action, ...inputProps }) {
  const errorId = `${id}-error`

  return (
    <div className={`field ${error ? 'field--invalid' : ''}`}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>

      <div className="field-control">
        {Icon && (
          <span className="field-icon">
            <Icon size={18} />
          </span>
        )}
        <input
          id={id}
          className="field-input"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? errorId : undefined}
          {...inputProps}
        />
        {action}
      </div>

      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
