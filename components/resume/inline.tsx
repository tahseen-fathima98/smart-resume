/**
 * Light inline formatting for resume text: wrap words in **double asterisks** to make them bold.
 * Anything else is rendered exactly as typed, so nothing the user writes is ever interpreted as HTML.
 */
export function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  if (parts.length === 1) return <>{text}</>
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('**') && part.endsWith('**') && part.length > 4 ? <strong key={index}>{part.slice(2, -2)}</strong> : <span key={index}>{part}</span>
      )}
    </>
  )
}
