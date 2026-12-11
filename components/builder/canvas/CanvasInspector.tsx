'use client'
import { ColorField, NumberField, RangeField, Segmented, SelectField } from '@/components/ui/Controls'
import { TextArea } from '@/components/ui/Field'
import { BLOCK_LABELS, BLOCK_LIMITS, isContentBlock } from '@/lib/canvas'
import { defaultSectionLabel, MAX_TITLE_LENGTH, sectionTitle } from '@/lib/customLayout'
import type { CanvasBlock, ResumeData, SectionKey } from '@/lib/types'

type Props = {
  block: CanvasBlock
  resume: ResumeData
  /** Height of the block as currently drawn, for blocks that size themselves. */
  measuredHeight: number
  /** Sections that could be shown by this block (its own plus any not yet on the page). */
  sectionChoices: SectionKey[]
  onChange: (patch: Partial<CanvasBlock>) => void
  onRenameSection: (key: SectionKey, title: string) => void
}

const ALIGN = [
  { id: 'left', label: 'Left' },
  { id: 'center', label: 'Center' },
  { id: 'right', label: 'Right' }
] as const

/** Everything about the selected block: exact position and size, text, colors and shape. */
export default function CanvasInspector({ block, resume, measuredHeight, sectionChoices, onChange, onRenameSection }: Props) {
  const content = isContentBlock(block)
  const isShape = block.type === 'shape'
  const isLine = block.type === 'line'
  const isPhoto = block.type === 'photo'
  const autoHeight = block.h === 0
  const canAutoHeight = content && !isPhoto

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
          {block.type === 'section' && block.section ? sectionTitle(resume, block.section) : BLOCK_LABELS[block.type]}
        </h3>
        <p className="text-xs" style={{ color: 'var(--text-faint)' }}>{BLOCK_LABELS[block.type]}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <NumberField label="X" value={block.x} {...BLOCK_LIMITS.x} onChange={x => onChange({ x })} />
        <NumberField label="Y" value={block.y} {...BLOCK_LIMITS.y} onChange={y => onChange({ y })} />
        <NumberField label="Width" value={block.w} {...BLOCK_LIMITS.w} onChange={w => onChange({ w })} />
        <NumberField
          label={isLine ? 'Thickness' : autoHeight ? 'Height (auto)' : 'Height'}
          value={autoHeight ? measuredHeight : block.h}
          min={BLOCK_LIMITS.h.min}
          max={BLOCK_LIMITS.h.max}
          step={isLine ? 0.1 : 0.5}
          disabled={autoHeight}
          onChange={h => onChange({ h })}
        />
      </div>

      {canAutoHeight && (
        <label className="flex cursor-pointer items-center justify-between text-sm" style={{ color: 'var(--text)' }}>
          Height follows the content
          <input type="checkbox" checked={autoHeight} onChange={e => onChange({ h: e.target.checked ? 0 : Math.max(10, measuredHeight) })} />
        </label>
      )}

      {block.type === 'section' && block.section && (
        <div className="space-y-3">
          <SelectField
            label="Shows"
            value={block.section}
            options={sectionChoices.map(key => ({ id: key, label: defaultSectionLabel(key, resume.extraSections) }))}
            onChange={section => onChange({ section })}
          />
          <div>
            <label className="field-label" htmlFor="section-title">Title on the resume</label>
            <input
              id="section-title"
              className="input text-sm"
              maxLength={MAX_TITLE_LENGTH}
              placeholder={defaultSectionLabel(block.section, resume.extraSections)}
              value={resume.custom.titles[block.section] ?? ''}
              onChange={e => onRenameSection(block.section as SectionKey, e.target.value)}
            />
          </div>
        </div>
      )}

      {block.type === 'text' && (
        <TextArea label="Text" rows={4} value={block.text} onChange={e => onChange({ text: e.target.value })} />
      )}

      {content && !isPhoto && (
        <>
          <Segmented label="Text alignment" value={block.align} onChange={align => onChange({ align })} options={[...ALIGN]} />
          <RangeField label="Text size" value={block.scale} {...BLOCK_LIMITS.scale} step={0.05} unit="×" onChange={scale => onChange({ scale })} />
        </>
      )}

      <div className="space-y-3">
        {isShape && <ColorField label="Fill" value={block.background} fallback="#e2e8f0" onChange={background => onChange({ background })} />}
        {isLine && <ColorField label="Color" value={block.color} fallback="#2563eb" onChange={color => onChange({ color })} />}
        {content && !isPhoto && (
          <>
            <ColorField label="Text color" value={block.color} fallback="#374151" onChange={color => onChange({ color })} />
            <ColorField label="Background" value={block.background} fallback="#ffffff" onChange={background => onChange({ background })} />
          </>
        )}
      </div>

      {(content || isShape) && (
        <div className="grid grid-cols-2 gap-3">
          {content && !isPhoto && <NumberField label="Padding" value={block.padding} {...BLOCK_LIMITS.padding} onChange={padding => onChange({ padding })} />}
          <NumberField label="Corner radius" unit="px" step={1} value={block.radius} {...BLOCK_LIMITS.radius} onChange={radius => onChange({ radius })} />
        </div>
      )}

      <RangeField label="Opacity" value={block.opacity} {...BLOCK_LIMITS.opacity} step={0.05} onChange={opacity => onChange({ opacity })} />
    </div>
  )
}
