import { useId } from 'react'

type CommonProps = { label: string; hint?: string; className?: string }

export function TextField({
  label,
  hint,
  className = '',
  ...props
}: CommonProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'className'>) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">{label}</label>
      <input id={id} className="input" {...props} />
      {hint && <p className="mt-1 text-xs" style={{ color: 'var(--text-faint)' }}>{hint}</p>}
    </div>
  )
}

export function TextArea({
  label,
  hint,
  className = '',
  ...props
}: CommonProps & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">{label}</label>
      <textarea id={id} className="textarea" {...props} />
      {hint && <p className="mt-1 text-xs" style={{ color: 'var(--text-faint)' }}>{hint}</p>}
    </div>
  )
}
