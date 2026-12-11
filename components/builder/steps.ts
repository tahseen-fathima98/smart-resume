export type StepId = 'upload' | 'design' | 'profile' | 'experience' | 'education' | 'skills' | 'ats' | 'review'

export type Step = { id: StepId; title: string; description: string }

export const STEPS: Step[] = [
  { id: 'upload', title: 'Import', description: 'Upload an existing resume to start from, or begin from scratch.' },
  { id: 'design', title: 'Design', description: 'Pick a template, then make it yours with a color and font.' },
  { id: 'profile', title: 'Profile', description: 'Your name, headline, summary and contact details.' },
  { id: 'experience', title: 'Experience', description: 'Your work history, newest first. One achievement per line.' },
  { id: 'education', title: 'Education', description: 'Degrees, schools and relevant training.' },
  { id: 'skills', title: 'Skills & more', description: 'Skills, projects, certifications and languages.' },
  { id: 'ats', title: 'ATS check', description: 'Check your resume against what applicant tracking systems and recruiters look for.' },
  { id: 'review', title: 'Download', description: 'Review the final result, then download or share it.' }
]
