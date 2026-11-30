import { useId, type InputHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export function Input({ label, hint, error, id, className = '', ...props }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;

  return (
    <div className="ds-field">
      <label className="ds-label" htmlFor={inputId}>{label}</label>
      <input
        {...props}
        id={inputId}
        className={`ds-input${error ? ' is-invalid' : ''} ${className}`.trim()}
        aria-invalid={Boolean(error)}
        aria-describedby={error || hint ? messageId : undefined}
      />
      {(error || hint) && (
        <span className={`ds-field-message${error ? ' is-error' : ''}`} id={messageId}>
          {error ?? hint}
        </span>
      )}
    </div>
  );
}
