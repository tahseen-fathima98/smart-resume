export type Contact = {
  email: string
  phone: string
  location: string
  linkedin: string
  website: string
  /** Further links (GitHub, portfolio, Behance...). */
  links: string[]
}

export type Experience = {
  id: string
  role: string
  company: string
  date: string
  details: string
}

export type Education = {
  id: string
  degree: string
  school: string
  date: string
}

export type Skill = {
  id: string
  name: string
  /** 0 means unset; 1 to 5 is shown as a meter by templates that support it. */
  level: number
}

export type Project = {
  id: string
  name: string
  link: string
  details: string
}

export type Certification = {
  id: string
  name: string
  issuer: string
  date: string
}

export type Language = {
  id: string
  name: string
  level: string
}

export type TemplateId =
  | 'professional' | 'ats' | 'modern' | 'slate' | 'executive' | 'minimalist' | 'creative' | 'tech' | 'custom' | 'canvas' | 'structured' | 'airy'
  | 'elegant' | 'timeline' | 'clarity' | 'compact'
  | 'monograph' | 'ledger' | 'signal' | 'meridian' | 'atelier'
/** A font choice: a catalog id (see lib/fonts.ts) or one of the three short names older resumes were saved with. */
export type FontId = FontKey | 'sans' | 'serif' | 'humanist'
export type SpacingId = 'compact' | 'standard' | 'spacious'
export type PageSizeId = 'a4' | 'letter'

/** A user-defined section such as Awards, Volunteering or Publications. Each line of details is one bullet. */
export type ExtraSection = {
  id: string
  title: string
  details: string
}

export type SectionKey = 'summary' | 'experience' | 'projects' | 'education' | 'certifications' | 'skills' | 'languages' | 'contact' | `extra:${string}`

export type FontKey =
  | 'inter' | 'lato' | 'roboto' | 'opensans' | 'sourcesans' | 'ibmplexsans' | 'dmsans' | 'worksans' | 'nunito' | 'montserrat' | 'poppins' | 'raleway' | 'spacegrotesk'
  | 'merriweather' | 'lora' | 'ptserif' | 'sourceserif' | 'crimson' | 'garamond' | 'baskerville'
  | 'playfair'
  | 'mono'

/**
 * Everything the Custom template can be told. Every field is a closed set of options or a clamped
 * number (see lib/customLayout.ts), so a saved design can always be rendered.
 */
export type Align = 'left' | 'center' | 'right'

export type CustomLayout = {
  // Page structure
  columns: 'one' | 'left' | 'right'
  /** Sidebar (second column) width as a percentage of the page. */
  sidebarWidth: number
  sidebarStyle: 'none' | 'tint' | 'solid'
  /** Horizontal page margin, in mm. */
  margin: number
  /** Vertical page margin, in mm. */
  marginY: number
  /** Space between the two columns, in mm. */
  columnGap: number
  sectionGap: number
  /** Space between entries inside a section, in px. */
  itemGap: number

  // Header
  header: 'stacked' | 'split' | 'band'
  headerAlign: Align
  nameSize: number
  nameCase: 'normal' | 'upper'
  photoPosition: 'auto' | 'hidden' | 'left' | 'right' | 'above'
  photoSize: number
  photoShape: 'circle' | 'rounded' | 'square'
  contactIcons: boolean

  // Headings
  headingStyle: 'underline' | 'rule' | 'bar' | 'plain' | 'dots' | 'double' | 'light'
  headingCase: 'upper' | 'title'
  headingAlign: Align
  headingSize: number

  // Typography
  headingFont: FontKey
  bodyFont: FontKey
  bodySize: number
  lineHeight: number
  textAlign: 'left' | 'justify'

  // Entries
  dateStyle: 'right' | 'left' | 'below'
  bullet: 'disc' | 'dash' | 'arrow' | 'none'
  skillsStyle: 'chips' | 'list' | 'inline' | 'columns' | 'bars'

  // Colors. An empty string means "follow the accent color" (or the default text color).
  sidebarColor: string
  bandColor: string
  headingColor: string
  textColor: string

  /** Section titles the user has renamed, keyed by section. */
  titles: Partial<Record<SectionKey, string>>

  /** Sections shown in the main column, in order. */
  main: SectionKey[]
  /** Sections shown in the sidebar (two-column layouts only), in order. */
  sidebar: SectionKey[]
  /** Sections the user has turned off. */
  hidden: SectionKey[]
}

export type CanvasBlockType = 'name' | 'contact' | 'photo' | 'section' | 'text' | 'shape' | 'line'

/**
 * One element on the freeform canvas. Positions and sizes are in millimetres on the page, so the
 * layout is the same on screen and in print. A height of 0 means "as tall as the content".
 */
export type CanvasBlock = {
  id: string
  type: CanvasBlockType
  /** Which section a 'section' block shows. */
  section?: SectionKey
  x: number
  y: number
  w: number
  h: number
  /** Stacking order. Higher draws on top. */
  z: number
  align: Align
  /** Multiplies the font size of the block's content. */
  scale: number
  /** Text color (text blocks), fill (shapes) or stroke (lines). Empty means automatic. */
  color: string
  /** Background fill behind a block's content. Empty means none. */
  background: string
  /** Inner padding, in mm. */
  padding: number
  /** Corner radius, in px. */
  radius: number
  opacity: number
  /** The words of a 'text' block. */
  text: string
}

export type CanvasLayout = {
  /** How many pages tall the canvas is. */
  pages: number
  /** Page color. Empty means white. */
  background: string
  /** Snap blocks to a 1 mm grid, other blocks and the page margins while moving. */
  snap: boolean
  blocks: CanvasBlock[]
}

/** Visual choices layered on top of a template. Empty values mean "use the template default". */
export type Design = {
  accent: string
  font: FontId
  /** Scales type and spacing together, to fit more or less on a page. */
  spacing: SpacingId
  /** Fine-tunes the size of all text, in percent (85 to 120). 100 is the template's own size. */
  textSize: number
  pageSize: PageSizeId
  /** Show skill levels (1 to 5) as meters in templates that support them. */
  skillLevels: boolean
}

/** Everything the user enters. This is the single shape stored, shared and rendered. */
export type ResumeData = {
  name: string
  title: string
  summary: string
  contact: Contact
  /** Optional square profile photo as a small JPEG data URL. Only some templates show it. */
  photo: string
  experiences: Experience[]
  education: Education[]
  skills: Skill[]
  projects: Project[]
  certifications: Certification[]
  languages: Language[]
  extraSections: ExtraSection[]
  template: TemplateId
  design: Design
  /** Settings for the Custom template. Kept even when another template is selected. */
  custom: CustomLayout
  /** The freeform canvas design. Kept even when another template is selected. */
  canvas: CanvasLayout
}

export type ResumeRecord = {
  id: string
  data: ResumeData
  shareId: string | null
  createdAt: string
  updatedAt: string
}

/** What the file parser could recover from an uploaded resume. Template and design are never touched. */
export type ParsedResume = Omit<ResumeData, 'template' | 'design' | 'photo' | 'custom' | 'canvas'>

/** What the "My resumes" list needs to know about a resume, without its full content. */
export type ResumeSummary = {
  id: string
  name: string
  title: string
  template: TemplateId
  shareId: string | null
  updatedAt: string
}
