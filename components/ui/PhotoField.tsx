'use client'
import { useRef, useState } from 'react'
import { toSquareJpeg } from '@/lib/image'
import { UploadIcon } from './Icons'

type Props = {
  value: string
  onChange: (photo: string) => void
}

export default function PhotoField({ value, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const pick = async (file: File | undefined) => {
    if (!file) return
    setError(null)
    try {
      onChange(await toSquareJpeg(file))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That image could not be used.')
    }
  }

  return (
    <div>
      <p className="field-label">Photo (optional)</p>
      <div className="flex items-center gap-4">
        <div
          className="flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-full"
          style={{ background: 'var(--bg-muted)', border: '1px solid var(--border)', color: 'var(--text-faint)' }}
        >
          {value ? (
            // The photo is a small data URL, so a plain img is correct here.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="Your profile photo" className="h-full w-full object-cover" />
          ) : (
            <UploadIcon size={20} />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => inputRef.current?.click()} className="btn btn-outline !py-1.5 text-xs">
            {value ? 'Change photo' : 'Upload photo'}
          </button>
          {value && (
            <button type="button" onClick={() => onChange('')} className="btn btn-ghost !py-1.5 text-xs">
              Remove
            </button>
          )}
        </div>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={e => pick(e.target.files?.[0])} />
      </div>
      <p className="mt-2 text-xs leading-relaxed" style={{ color: error ? 'var(--danger)' : 'var(--text-faint)' }}>
        {error ?? 'Shown on the Executive, Modern, Slate and Creative templates. Many employers in the US and UK prefer resumes without a photo, so leave it off for those.'}
      </p>
    </div>
  )
}
