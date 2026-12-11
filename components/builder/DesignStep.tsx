'use client'
import { useState } from 'react'
import ResumeViewer from '@/components/resume/ResumeViewer'
import ColorSelect from '@/components/ui/ColorSelect'
import { SelectField } from '@/components/ui/Controls'
import FontSelect from '@/components/ui/FontSelect'
import { CheckIcon } from '@/components/ui/Icons'
import CanvasEditor from './canvas/CanvasEditor'
import CustomizePanel from './CustomizePanel'
import EditorLayout from './EditorLayout'
import { isResumeEmpty, SAMPLE_RESUME, TEXT_SIZE } from '@/lib/resumeData'
import {
  ACCENT_PRESETS,
  CATEGORY_FILTERS,
  filterTemplates,
  getTemplate,
  LAYOUT_FILTERS,
  SPACING,
  type CategoryFilter,
  type LayoutFilter,
  type TemplateMeta
} from '@/lib/templates'
import { PAGE_SIZES } from '@/lib/page'
import type { Design, PageSizeId, ResumeData, TemplateId } from '@/lib/types'

type Props = {
  resume: ResumeData
  onChange: (patch: Partial<ResumeData>) => void
}

type Tab = 'templates' | 'customize' | 'canvas'

const TABS: Array<{ id: Tab; label: string; short: string }> = [
  { id: 'templates', label: 'Templates', short: 'Templates' },
  { id: 'customize', label: 'Customize layout', short: 'Customize' },
  { id: 'canvas', label: 'Freeform canvas', short: 'Canvas' }
]

const LAYOUT_LABELS = { 'one-column': '1 column', 'two-column': '2 columns', flexible: 'Your layout' } as const

/** "Build your own" and the canvas have their own tabs, so the gallery shows only ready-made designs. */
const GALLERY_CATEGORIES = CATEGORY_FILTERS.filter(category => category !== 'Custom')

const TEXT_SIZE_OPTIONS = Array.from({ length: (TEXT_SIZE.max - TEXT_SIZE.min) / TEXT_SIZE.step + 1 }, (_, index) => {
  const size = TEXT_SIZE.min + index * TEXT_SIZE.step
  return { id: String(size), label: size === TEXT_SIZE.default ? `${size}% (default)` : `${size}%` }
})

function TabBar({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  return (
    <div className="flex w-full gap-1 rounded-xl p-1 sm:inline-flex sm:w-auto" style={{ background: 'var(--bg-muted)', border: '1px solid var(--border)' }} role="tablist" aria-label="Ways to design your resume">
      {TABS.map(item => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={tab === item.id}
          onClick={() => onChange(item.id)}
          className="flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:flex-none sm:px-4"
          style={tab === item.id ? { background: 'var(--bg-raised)', color: 'var(--text)', boxShadow: 'var(--shadow-sm)' } : { color: 'var(--text-muted)' }}
        >
          <span className="sm:hidden">{item.short}</span>
          <span className="hidden sm:inline">{item.label}</span>
        </button>
      ))}
    </div>
  )
}

/** A short, quiet summary of a template for its card: "ATS-friendly · 1 column". */
const templateFacts = (template: TemplateMeta) =>
  [template.categories.includes('ATS-optimized') ? 'ATS-friendly' : template.categories[0], LAYOUT_LABELS[template.layout]]
    .filter(Boolean)
    .join(' · ')

/**
 * Thumbnails render the real templates with your own content (or sample content while the
 * resume is still empty), so what you pick here is exactly what you will download.
 */
export default function DesignStep({ resume, onChange }: Props) {
  const [category, setCategory] = useState<CategoryFilter>('All')
  const [layout, setLayout] = useState<LayoutFilter>('any')
  const [tab, setTab] = useState<Tab>(resume.template === 'custom' ? 'customize' : resume.template === 'canvas' ? 'canvas' : 'templates')

  const empty = isResumeEmpty(resume)
  const visible = filterTemplates(category, layout).filter(template => template.layout !== 'flexible')
  const withTemplate = (template: TemplateId): ResumeData => {
    // Show a sample photo in photo templates until the user adds their own.
    const base = empty ? SAMPLE_RESUME : resume.photo ? resume : { ...resume, photo: SAMPLE_RESUME.photo }
    return { ...base, template, design: resume.design, custom: resume.custom }
  }

  if (tab === 'canvas') {
    return (
      <div className="space-y-6">
        <TabBar tab={tab} onChange={setTab} />
        <CanvasEditor resume={resume} onChange={onChange} />
      </div>
    )
  }

  if (tab === 'customize') {
    return (
      <div className="space-y-6">
        <TabBar tab={tab} onChange={setTab} />
        <EditorLayout resume={{ ...resume, template: 'custom' }}>
          <CustomizePanel resume={resume} onChange={onChange} />
        </EditorLayout>
      </div>
    )
  }

  // The custom and canvas designs are edited in their tabs; here the preview shows the chosen ready-made template.
  const selected = getTemplate(resume.template)

  return (
    <div className="space-y-6">
      <TabBar tab={tab} onChange={setTab} />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,23rem)]">
        <div className="min-w-0 space-y-8">
          <StyleCard resume={resume} onChange={design => onChange({ design })} />

          <section aria-labelledby="gallery-title">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h3 id="gallery-title" className="text-base font-semibold" style={{ color: 'var(--text)' }}>Templates</h3>
                <p className="text-xs" style={{ color: 'var(--text-faint)' }}>
                  {visible.length} {visible.length === 1 ? 'design' : 'designs'}, shown with {empty ? 'sample' : 'your'} content
                </p>
              </div>
              <div className="flex gap-2">
                <select className="input !w-auto !py-1.5 text-sm" value={category} onChange={e => setCategory(e.target.value as CategoryFilter)} aria-label="Filter by style">
                  {GALLERY_CATEGORIES.map(name => (
                    <option key={name} value={name}>{name === 'All' ? 'All styles' : name === 'ATS-optimized' ? 'ATS-friendly' : name}</option>
                  ))}
                </select>
                <select className="input !w-auto !py-1.5 text-sm" value={layout} onChange={e => setLayout(e.target.value as LayoutFilter)} aria-label="Filter by layout">
                  {LAYOUT_FILTERS.map(option => (
                    <option key={option.id} value={option.id}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {visible.length === 0 ? (
              <div className="surface-muted p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                No templates match those filters.{' '}
                <button
                  type="button"
                  className="font-medium underline"
                  style={{ color: 'var(--accent-text)' }}
                  onClick={() => {
                    setCategory('All')
                    setLayout('any')
                  }}
                >
                  Show all
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
                {visible.map(template => (
                  <TemplateCard key={template.id} template={template} selected={resume.template === template.id} resume={withTemplate(template.id)} onSelect={() => onChange({ template: template.id })} />
                ))}
              </div>
            )}

            <p className="mt-6 text-center text-xs" style={{ color: 'var(--text-faint)' }}>
              Want something of your own?{' '}
              <button type="button" className="font-medium underline" style={{ color: 'var(--accent-text)' }} onClick={() => setTab('customize')}>
                Customize the layout
              </button>{' '}
              or{' '}
              <button type="button" className="font-medium underline" style={{ color: 'var(--accent-text)' }} onClick={() => setTab('canvas')}>
                design freely on a canvas
              </button>
              .
            </p>
          </section>
        </div>

        <aside className="lg:sticky lg:top-20" aria-label="Live preview">
          <div className="surface p-4" style={{ boxShadow: 'var(--shadow-sm)' }}>
            <div className="mb-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{selected.title}</h3>
                <span className="text-xs" style={{ color: 'var(--text-faint)' }}>Live preview</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>{selected.description}</p>
            </div>
            <div className="overflow-hidden rounded-md" style={{ boxShadow: 'var(--shadow-md)' }}>
              <ResumeViewer resume={withTemplate(resume.template)} showPages />
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function TemplateCard({ template, selected, resume, onSelect }: { template: TemplateMeta; selected: boolean; resume: ResumeData; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`Use the ${template.title} template`}
      className="template-card group flex flex-col rounded-xl p-2 text-left"
      data-selected={selected}
    >
      {/* Only the top of the page is shown, so every card is the same height. */}
      <div className="relative w-full overflow-hidden rounded-lg bg-white" style={{ aspectRatio: '3 / 3.5', boxShadow: '0 0 0 1px rgba(0,0,0,0.06)' }}>
        <div className="pointer-events-none">
          <ResumeViewer resume={resume} />
        </div>
        {selected && (
          <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full text-white shadow" style={{ background: 'var(--accent)' }} aria-hidden>
            <CheckIcon size={14} />
          </span>
        )}
      </div>
      <div className="px-1.5 pb-1 pt-3">
        <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{template.title}</p>
        <p className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-faint)' }}>{templateFacts(template)}</p>
      </div>
    </button>
  )
}

function StyleCard({ resume, onChange }: { resume: ResumeData; onChange: (design: Design) => void }) {
  const { design } = resume
  const activeAccent = design.accent || getTemplate(resume.template).defaultAccent

  return (
    <section className="surface p-5" style={{ boxShadow: 'var(--shadow-sm)' }} aria-labelledby="style-title">
      <div className="mb-4">
        <h3 id="style-title" className="text-base font-semibold" style={{ color: 'var(--text)' }}>Style</h3>
        <p className="text-xs" style={{ color: 'var(--text-faint)' }}>Applies to every template, so you can compare them as you browse.</p>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="col-span-2">
          <FontSelect label="Font" value={design.font} onChange={font => onChange({ ...design, font })} />
        </div>
        <div className="col-span-2 sm:col-span-1">
        <ColorSelect
          label="Accent color"
          value={activeAccent}
          presets={ACCENT_PRESETS}
          isCustom={Boolean(design.accent)}
          onChange={accent => onChange({ ...design, accent })}
          onReset={() => onChange({ ...design, accent: '' })}
        />
        </div>
        <SelectField label="Text size" value={String(design.textSize)} options={TEXT_SIZE_OPTIONS} onChange={size => onChange({ ...design, textSize: Number(size) })} />
        <SelectField label="Spacing" value={design.spacing} options={SPACING.map(option => ({ id: option.id, label: option.label }))} onChange={spacing => onChange({ ...design, spacing })} />
        <div className="col-span-2 sm:col-span-1">
        <SelectField
          label="Paper size"
          value={design.pageSize}
          options={(Object.keys(PAGE_SIZES) as PageSizeId[]).map(id => ({ id, label: PAGE_SIZES[id].label }))}
          onChange={pageSize => onChange({ ...design, pageSize })}
        />
        </div>
      </div>
    </section>
  )
}
