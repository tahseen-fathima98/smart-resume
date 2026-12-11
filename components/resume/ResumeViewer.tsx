'use client'
import { useLayoutEffect, useRef, useState } from 'react'
import { PAGE_SIZES, pageMetrics } from '@/lib/page'
import type { ResumeData } from '@/lib/types'
import ResumeDocument from './ResumeDocument'

type Props = {
  resume: ResumeData
  /** Show page-break guides and a "n pages" label under the preview. */
  showPages?: boolean
  className?: string
}

/** Shrinks the fixed-width resume to fit its container without changing its layout. */
export default function ResumeViewer({ resume, showPages = false, className = '' }: Props) {
  const { widthPx: PAGE_WIDTH_PX, heightPx: PAGE_HEIGHT_PX } = pageMetrics(resume.design.pageSize)
  const frameRef = useRef<HTMLDivElement>(null)
  const pageRef = useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(1)
  const [height, setHeight] = useState(PAGE_HEIGHT_PX)

  useLayoutEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    const measure = () => setScale(Math.min(1, frame.clientWidth / PAGE_WIDTH_PX))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(frame)
    return () => observer.disconnect()
  }, [PAGE_WIDTH_PX])

  useLayoutEffect(() => {
    const page = pageRef.current
    if (!page) return
    const measure = () => setHeight(page.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(page)
    return () => observer.disconnect()
  }, [])

  const pages = Math.max(1, Math.round(height / PAGE_HEIGHT_PX))

  return (
    <div className={className}>
      <div ref={frameRef} className="w-full">
        <div className="resume-sheet relative mx-auto" style={{ width: PAGE_WIDTH_PX * scale, height: height * scale }}>
          <div style={{ width: PAGE_WIDTH_PX, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
            <ResumeDocument ref={pageRef} resume={resume} />
          </div>

          {showPages &&
            Array.from({ length: pages - 1 }, (_, i) => (
              <div
                key={i}
                className="pointer-events-none absolute left-0 right-0 border-t border-dashed"
                style={{ top: (i + 1) * PAGE_HEIGHT_PX * scale, borderColor: 'rgba(100, 116, 139, 0.55)' }}
              >
                <span className="absolute right-2 top-1 rounded bg-slate-600/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Page {i + 2}
                </span>
              </div>
            ))}
        </div>
      </div>

      {showPages && (
        <p className="mt-3 text-center text-xs" style={{ color: 'var(--text-faint)' }}>
          {pages === 1 ? '1 page' : `${pages} pages`} · {PAGE_SIZES[resume.design.pageSize].label}
        </p>
      )}
    </div>
  )
}
