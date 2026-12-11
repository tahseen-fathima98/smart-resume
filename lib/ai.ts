/** Types and limits shared by the AI API route and the browser. Nothing here touches secrets. */

export const AI_TASKS = ['improve', 'impact', 'grammar', 'shorten', 'from-notes', 'summary', 'tailor-summary', 'feedback'] as const
export type AiTask = (typeof AI_TASKS)[number]

/** What kind of text is being edited: a list of achievements (one per line) or a paragraph. */
export type AiTextKind = 'achievements' | 'paragraph'

export type AiContext = {
  /** The person's headline, such as "Senior Product Designer". */
  title?: string
  /** For a single job: its role and company. */
  role?: string
  company?: string
  skills?: string[]
  /** Short summaries of the person's jobs, used to write or tailor a summary. */
  experiences?: Array<{ role: string; company: string; date: string; details: string }>
  /** The person's current summary, when tailoring it. */
  summary?: string
  jobDescription?: string
}

export type AiRequest = {
  task: AiTask
  /** The text to work on (or the rough notes, for 'from-notes'). */
  text?: string
  kind?: AiTextKind
  context?: AiContext
}

export type AiResponse = {
  text: string
  /** Short remarks for the user: which placeholders to fill in, what is missing from the resume. */
  notes: string[]
}

export type AiStatus = { available: boolean }

export const AI_LIMITS = {
  text: 3000,
  jobDescription: 6000,
  skills: 40,
  experiences: 6,
  experienceDetails: 600,
  /** Requests allowed per browser session in the window below. */
  perWindow: 20,
  windowMinutes: 10
} as const

/** One-line explanations shown as tooltips, so people know what each button will do before using it. */
export const AI_TASK_HINTS: Record<AiTask, string> = {
  improve: 'Clearer, tighter wording with stronger verbs. Keeps every fact.',
  impact: 'Leads with results and marks where a number would help. Never invents figures.',
  grammar: 'Fixes spelling, grammar and punctuation only.',
  shorten: 'Cuts filler and repetition.',
  'from-notes': 'Turns rough notes into bullet points.',
  summary: 'Drafts a summary from your title, skills and jobs.',
  'tailor-summary': 'Rewrites your summary for the job description and lists what is missing.',
  feedback: 'Honest tips on what to improve. Your text is not changed.'
}

export const AI_TASK_LABELS: Record<AiTask, string> = {
  improve: 'Improve wording',
  impact: 'Show more impact',
  grammar: 'Fix grammar',
  shorten: 'Make shorter',
  'from-notes': 'Write from my notes',
  summary: 'Write a summary',
  'tailor-summary': 'Tailor my summary to this job',
  feedback: 'Get feedback'
}

/**
 * Placeholders the AI leaves where a number would help but the user gave none. They must be
 * replaced with real figures before the resume is sent anywhere.
 */
export const PLACEHOLDER_PATTERN = /\[(number|%|amount|timeframe|team size|metric)\]/i
export const hasPlaceholder = (text: string) => PLACEHOLDER_PATTERN.test(text)
