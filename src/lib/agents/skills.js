// Pulls recognizable skills out of a job description, so new jobs can be matched like the sample ones.
const SKILLS = [
  'SQL', 'Excel', 'Tableau', 'Power BI', 'Python', 'R', 'Java', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'C#', 'C++', 'Go',
  'AWS', 'Azure', 'GCP', 'Cloud', 'Docker', 'Kubernetes', 'Git', 'APIs', 'Linux', 'Salesforce', 'HubSpot', 'SAP', 'Jira',
  'Figma', 'Canva', 'Adobe', 'Photoshop', 'Illustrator', 'Google Ads', 'Google Analytics', 'SEO', 'Social media', 'Content',
  'Email', 'Copywriting', 'Writing', 'Editing', 'Research', 'Surveys', 'Interviews', 'Statistics', 'Machine learning',
  'Modeling', 'Forecasting', 'Reporting', 'Accounting', 'Budgeting', 'QuickBooks', 'Customer service', 'Sales',
  'Project management', 'Agile', 'Scrum', 'Requirements', 'Process mapping', 'Help desk', 'Active Directory', 'Networking',
  'Tutoring', 'Teaching', 'Spanish', 'French', 'German', 'Mandarin', 'Communication', 'Presentation', 'Leadership', 'CAD', 'AutoCAD',
  'Lab', 'Data entry', 'Logistics', 'Supply chain', 'Inventory', 'Recruiting', 'HR', 'Payroll', 'Marketing', 'Public relations',
]
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const PATTERNS = SKILLS.map((s) => [s, new RegExp(`(^|[^a-z0-9+#])${esc(s.toLowerCase())}([^a-z0-9+#]|$)`, 'i')])

export function extractSkills(text, max = 6) {
  const t = String(text || '')
  return PATTERNS.filter(([, re]) => re.test(t)).map(([s]) => s).slice(0, max)
}
