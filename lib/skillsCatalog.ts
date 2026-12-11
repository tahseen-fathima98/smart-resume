/** Well-known skills. Used to detect skills in imported resumes and in job descriptions. */
export const SKILL_CATALOG = [
  // Languages
  'JavaScript', 'TypeScript', 'Python', 'Java', 'C++', 'C#', 'Go', 'Rust', 'Ruby', 'PHP', 'Swift', 'Kotlin', 'Scala', 'SQL', 'Bash',
  // Web
  'React', 'Angular', 'Vue', 'Svelte', 'Next.js', 'Node.js', 'Express', 'Django', 'Flask', 'Spring', 'Laravel', 'Rails', '.NET',
  'HTML', 'CSS', 'Tailwind', 'SASS', 'Redux', 'GraphQL', 'REST', 'REST APIs', 'WebSockets', 'Webpack', 'Vite',
  // Data and cloud
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'Elasticsearch', 'Kafka', 'Snowflake', 'Spark', 'Pandas', 'NumPy', 'Tableau', 'Power BI',
  'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'Ansible', 'Linux', 'Git', 'GitHub', 'CI/CD', 'Jenkins',
  'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'Data Analysis', 'Data Science',
  // Practices
  'Agile', 'Scrum', 'Kanban', 'TDD', 'Microservices', 'System Design', 'Unit Testing', 'Jest', 'Cypress', 'Selenium',
  // Design and business
  'Figma', 'Sketch', 'Photoshop', 'Illustrator', 'UX Research', 'Prototyping', 'Excel', 'Salesforce', 'Jira', 'SEO', 'Google Analytics',
  // Soft skills
  'Communication', 'Leadership', 'Project Management', 'Product Management', 'Stakeholder Management', 'Problem Solving',
  'Teamwork', 'Mentoring', 'Negotiation', 'Public Speaking', 'Time Management', 'Strategic Planning', 'Budgeting'
]

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Case-insensitive whole-term match that also works for names like "C++" and "Node.js". */
export function mentionsTerm(haystack: string, term: string): boolean {
  // Very short names ("Go", "C") are common words, so they must match case exactly.
  const flags = term.length <= 2 ? '' : 'i'
  return new RegExp(`(?<![\\w+#.])${escapeRegex(term)}(?![\\w+#])`, flags).test(haystack)
}

export function findCatalogSkills(text: string): string[] {
  return SKILL_CATALOG.filter(skill => mentionsTerm(text, skill))
}
