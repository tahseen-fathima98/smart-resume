import { toBullets } from '@/lib/resumeData'

/**
 * Numbers that show impact: "40%", "2M+", "$1.2M", "~40%", "3x", "30+", "12". Years ("2024") and version numbers
 * ("OAuth 2.0", "HTML5") are left alone, so only real results are picked out.
 */
const METRIC = /(?<![\w.])(?:~|\$|€|£|₹)?\d[\d,]*(?:\.\d+)?(?:\s?(?:%|x|k|K|M|B|bn)(?![\w])|\+)?\+?/g

function isMetric(token: string): boolean {
  if (/^(?:19|20)\d{2}$/.test(token)) return false // a year
  if (/^\d+\.\d+$/.test(token)) return false // a version number
  return true
}

function highlight(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(METRIC)) {
    const token = match[0]
    const start = match.index ?? 0
    if (!isMetric(token)) continue
    if (start > last) out.push(text.slice(last, start))
    out.push(
      <strong key={`${keyPrefix}-${start}`} className="font-semibold text-[color:var(--r-strong)]">
        {token}
      </strong>
    )
    last = start + token.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Text with **bold** support (like everywhere else) and impact numbers drawn in the accent color. */
export function ImpactText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
          <strong key={index} className="font-semibold text-gray-900">{part.slice(2, -2)}</strong>
        ) : (
          <span key={index}>{highlight(part, String(index))}</span>
        )
      )}
    </>
  )
}

/** A paragraph for one line, otherwise a list with small accent markers; impact numbers are highlighted. */
export function ImpactDetails({ text, className = '' }: { text: string; className?: string }) {
  const lines = toBullets(text)
  if (lines.length === 0) return null
  if (lines.length === 1) return <p className={className}><ImpactText text={lines[0]} /></p>
  return (
    <ul className={`space-y-1 ${className}`}>
      {lines.map((line, index) => (
        <li key={index} className="relative pl-4">
          <span className="absolute left-0 top-[0.62em] h-[5px] w-[5px] rotate-45 bg-[var(--r-accent)]" aria-hidden />
          <ImpactText text={line} />
        </li>
      ))}
    </ul>
  )
}
