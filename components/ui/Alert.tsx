type Tone = 'danger' | 'success' | 'warn'

const TONES: Record<Tone, { background: string; color: string }> = {
  danger: { background: 'var(--danger-soft)', color: 'var(--danger)' },
  success: { background: 'var(--success-soft)', color: 'var(--success)' },
  warn: { background: 'var(--warn-soft)', color: 'var(--warn-text)' }
}

export default function Alert({ tone, children, className = '' }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`rounded-lg px-4 py-3 text-sm ${className}`} style={TONES[tone]}>
      {children}
    </div>
  )
}
