'use client'
import { ColorField, ControlGroup, RangeField, Segmented, SelectField, Toggle } from '@/components/ui/Controls'
import { applyPreset, CUSTOM_PRESETS, defaultCustom, LIMITS, normalizeCustom } from '@/lib/customLayout'
import { PAGE_SIZES } from '@/lib/page'
import ColorSelect from '@/components/ui/ColorSelect'
import FontSelect from '@/components/ui/FontSelect'
import { ACCENT_PRESETS, getTemplate } from '@/lib/templates'
import type { CustomLayout, PageSizeId, ResumeData } from '@/lib/types'
import SectionArranger from './SectionArranger'

type Props = {
  resume: ResumeData
  onChange: (patch: Partial<ResumeData>) => void
  /**
   * 'custom' edits the Build-your-own template. 'canvas' shows only the settings the freeform canvas
   * shares (paper, colors, typography, headings), because it positions everything itself.
   */
  mode?: 'custom' | 'canvas'
}

const ALIGN_OPTIONS = [
  { id: 'left', label: 'Left' },
  { id: 'center', label: 'Center' },
  { id: 'right', label: 'Right' }
] as const
const PAGE_SIZE_OPTIONS = (Object.keys(PAGE_SIZES) as PageSizeId[]).map(id => ({ id, label: PAGE_SIZES[id].label }))

/** Every control for the Custom template. Any change switches the resume to it. */
export default function CustomizePanel({ resume, onChange, mode = 'custom' }: Props) {
  const canvasMode = mode === 'canvas'
  const c = resume.custom
  const twoColumns = c.columns !== 'one'
  const accent = resume.design.accent || getTemplate('custom').defaultAccent

  const setLayout = (next: CustomLayout) => onChange({ template: mode, custom: normalizeCustom(next) })
  const set = (patch: Partial<CustomLayout>) => setLayout({ ...c, ...patch })
  const setAccent = (color: string) => onChange({ template: mode, design: { ...resume.design, accent: color } })

  return (
    <div className="space-y-3">
      {!canvasMode && (
        <div className="surface space-y-3 p-4">
          {resume.template !== 'custom' && (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Changes here switch your resume to your own layout. Your content stays the same.
            </p>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="custom-preset" className="field-label">Start from a preset</label>
              <select
                id="custom-preset"
                className="input"
                value=""
                onChange={e => {
                  const preset = CUSTOM_PRESETS.find(item => item.id === e.target.value)
                  if (preset) setLayout(applyPreset(preset))
                }}
              >
                <option value="" disabled>Choose a starting point…</option>
                {CUSTOM_PRESETS.map(preset => (
                  <option key={preset.id} value={preset.id}>{preset.label} · {preset.description}</option>
                ))}
              </select>
            </div>
            <ColorSelect label="Accent color" value={accent} presets={ACCENT_PRESETS} isCustom={Boolean(resume.design.accent)} onChange={setAccent} onReset={() => onChange({ design: { ...resume.design, accent: '' } })} />
          </div>
        </div>
      )}

      <ControlGroup title={canvasMode ? 'Paper size' : 'Page and columns'} defaultOpen={!canvasMode}>
        <Segmented
          label="Paper size"
          value={resume.design.pageSize}
          onChange={pageSize => onChange({ design: { ...resume.design, pageSize } })}
          options={PAGE_SIZE_OPTIONS}
        />
        {!canvasMode && (
          <>
        <Segmented
          label="Columns"
          value={c.columns}
          onChange={columns => set({ columns })}
          options={[
            { id: 'one', label: 'One column' },
            { id: 'left', label: 'Sidebar left' },
            { id: 'right', label: 'Sidebar right' }
          ]}
        />
        {twoColumns && (
          <>
            <RangeField label="Sidebar width" value={c.sidebarWidth} {...LIMITS.sidebarWidth} unit="%" onChange={sidebarWidth => set({ sidebarWidth })} />
            <RangeField label="Gap between columns" value={c.columnGap} {...LIMITS.columnGap} unit=" mm" onChange={columnGap => set({ columnGap })} />
            <Segmented
              label="Sidebar background"
              value={c.sidebarStyle}
              onChange={sidebarStyle => set({ sidebarStyle })}
              options={[
                { id: 'none', label: 'None' },
                { id: 'tint', label: 'Soft tint' },
                { id: 'solid', label: 'Solid color' }
              ]}
            />
          </>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <RangeField label="Side margins" value={c.margin} {...LIMITS.margin} unit=" mm" onChange={margin => set({ margin })} />
          <RangeField label="Top and bottom margins" value={c.marginY} {...LIMITS.marginY} unit=" mm" onChange={marginY => set({ marginY })} />
          <RangeField label="Space between sections" value={c.sectionGap} {...LIMITS.sectionGap} unit=" px" onChange={sectionGap => set({ sectionGap })} />
          <RangeField label="Space between entries" value={c.itemGap} {...LIMITS.itemGap} unit=" px" onChange={itemGap => set({ itemGap })} />
        </div>
          </>
        )}
      </ControlGroup>

      {!canvasMode && (
      <ControlGroup title="Header">
        <Segmented
          label="Style"
          value={c.header}
          onChange={header => set({ header })}
          options={[
            { id: 'stacked', label: 'Stacked' },
            { id: 'split', label: 'Split' },
            { id: 'band', label: 'Color band' }
          ]}
        />
        <Segmented label="Alignment" value={c.headerAlign} onChange={headerAlign => set({ headerAlign })} options={[...ALIGN_OPTIONS]} />
        <RangeField label="Name size" value={c.nameSize} {...LIMITS.nameSize} unit=" px" onChange={nameSize => set({ nameSize })} />
        <Segmented
          label="Name"
          value={c.nameCase}
          onChange={nameCase => set({ nameCase })}
          options={[
            { id: 'normal', label: 'Normal case' },
            { id: 'upper', label: 'UPPERCASE' }
          ]}
        />
        <Segmented
          label="Photo position"
          value={c.photoPosition}
          onChange={photoPosition => set({ photoPosition })}
          options={[
            { id: 'auto', label: 'Automatic' },
            { id: 'left', label: 'Left' },
            { id: 'right', label: 'Right' },
            { id: 'above', label: 'Above' },
            { id: 'hidden', label: 'Hidden' }
          ]}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <RangeField label="Photo size" value={c.photoSize} {...LIMITS.photoSize} unit=" px" onChange={photoSize => set({ photoSize })} />
          <Segmented
            label="Photo shape"
            value={c.photoShape}
            onChange={photoShape => set({ photoShape })}
            options={[
              { id: 'circle', label: 'Circle' },
              { id: 'rounded', label: 'Rounded' },
              { id: 'square', label: 'Square' }
            ]}
          />
        </div>
        <Toggle label="Icons beside contact details" checked={c.contactIcons} onChange={contactIcons => set({ contactIcons })} />
      </ControlGroup>
      )}

      <ControlGroup title="Colors" hint="Leave a color on Auto to follow the accent." defaultOpen={canvasMode}>
        {canvasMode && (
          <ColorSelect label="Accent color" value={accent} presets={ACCENT_PRESETS} isCustom={Boolean(resume.design.accent)} onChange={setAccent} onReset={() => onChange({ design: { ...resume.design, accent: '' } })} />
        )}
        <div className="space-y-3">
          {!canvasMode && c.header === 'band' && <ColorField label="Header band" value={c.bandColor} fallback={accent} onChange={bandColor => set({ bandColor })} />}
          {!canvasMode && twoColumns && c.sidebarStyle !== 'none' && <ColorField label="Sidebar" value={c.sidebarColor} fallback={accent} onChange={sidebarColor => set({ sidebarColor })} />}
          <ColorField label="Headings" value={c.headingColor} fallback={accent} onChange={headingColor => set({ headingColor })} />
          <ColorField label="Body text" value={c.textColor} fallback="#374151" onChange={textColor => set({ textColor })} />
        </div>
      </ControlGroup>

      <ControlGroup title="Typography">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FontSelect label="Heading font" value={c.headingFont} onChange={headingFont => set({ headingFont })} />
          <FontSelect label="Body font" value={c.bodyFont} onChange={bodyFont => set({ bodyFont })} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <RangeField label="Text size" value={c.bodySize} {...LIMITS.bodySize} unit=" px" onChange={bodySize => set({ bodySize })} />
          <RangeField label="Line spacing" value={c.lineHeight} {...LIMITS.lineHeight} onChange={lineHeight => set({ lineHeight })} />
        </div>
        <Segmented
          label="Text alignment"
          value={c.textAlign}
          onChange={textAlign => set({ textAlign })}
          options={[
            { id: 'left', label: 'Left aligned' },
            { id: 'justify', label: 'Justified' }
          ]}
        />
      </ControlGroup>

      <ControlGroup title="Headings and entries">
        <Segmented
          label="Heading style"
          value={c.headingStyle}
          onChange={headingStyle => set({ headingStyle })}
          options={[
            { id: 'underline', label: 'Underline' },
            { id: 'rule', label: 'Line' },
            { id: 'bar', label: 'Side bar' },
            { id: 'dots', label: 'Marker' },
            { id: 'plain', label: 'Plain' },
            { id: 'double', label: 'Double rule' },
            { id: 'light', label: 'Large light' }
          ]}
        />
        <Segmented label="Heading alignment" value={c.headingAlign} onChange={headingAlign => set({ headingAlign })} options={[...ALIGN_OPTIONS]} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <RangeField label="Heading size" value={c.headingSize} {...LIMITS.headingSize} unit=" px" onChange={headingSize => set({ headingSize })} />
          <Segmented
            label="Heading text"
            value={c.headingCase}
            onChange={headingCase => set({ headingCase })}
            options={[
              { id: 'upper', label: 'UPPERCASE' },
              { id: 'title', label: 'Title Case' }
            ]}
          />
        </div>
        <Segmented
          label="Dates"
          value={c.dateStyle}
          onChange={dateStyle => set({ dateStyle })}
          options={[
            { id: 'right', label: 'Right' },
            { id: 'left', label: 'Left column' },
            { id: 'below', label: 'Below' }
          ]}
        />
        <Segmented
          label="Bullets"
          value={c.bullet}
          onChange={bullet => set({ bullet })}
          options={[
            { id: 'disc', label: '•  Dot' },
            { id: 'dash', label: '–  Dash' },
            { id: 'arrow', label: '›  Arrow' },
            { id: 'none', label: 'None' }
          ]}
        />
        <Segmented
          label="Skills"
          value={c.skillsStyle}
          onChange={skillsStyle => set({ skillsStyle })}
          options={[
            { id: 'chips', label: 'Chips' },
            { id: 'list', label: 'List' },
            { id: 'columns', label: 'Columns' },
            { id: 'inline', label: 'Inline' },
            { id: 'bars', label: 'Level bars' }
          ]}
        />
      </ControlGroup>

      {!canvasMode && (
        <>
          <SectionArranger resume={resume} onChange={setLayout} />

          <button type="button" onClick={() => setLayout(defaultCustom())} className="btn btn-ghost w-full text-xs">
            Reset custom design
          </button>
        </>
      )}
    </div>
  )
}
