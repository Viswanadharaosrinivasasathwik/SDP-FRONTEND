import { STORAGE_KEYS } from '../config/apiConfig';

const COMMON_SKILL_KEYWORDS = [
  'React',
  'TypeScript',
  'JavaScript',
  'Java',
  'Spring Boot',
  'Microservices',
  'Python',
  'Node.js',
  'PostgreSQL',
  'SQL',
  'Docker',
  'Kubernetes',
  'AWS',
  'Azure',
  'GCP',
  'Tailwind CSS',
  'REST API',
  'GraphQL',
  'Git',
  'CI/CD',
  'Product Management',
  'Figma',
  'Data Analysis',
  'Machine Learning',
  'DevOps',
  'Go',
  'C#',
  '.NET',
];

export function stripHtml(html) {
  if (!html) return '';
  return String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getJobMeta(jobId) {
  if (!jobId) return {};
  try {
    const raw = localStorage.getItem(`${STORAGE_KEYS.JOB_META_PREFIX}${jobId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveJobMeta(jobId, meta) {
  if (!jobId) return;
  try {
    const existing = getJobMeta(jobId);
    localStorage.setItem(
      `${STORAGE_KEYS.JOB_META_PREFIX}${jobId}`,
      JSON.stringify({ ...existing, ...meta })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function inferIndustry(job) {
  if (job?.industry) return job.industry;
  const text = `${job?.jobTitle || ''} ${job?.jobDescription || ''}`.toLowerCase();
  if (/(fintech|bank|payment|finance|trading|crypto)/.test(text)) return 'FinTech & Finance';
  if (/(health|med|biotech|clinic|patient)/.test(text)) return 'HealthTech';
  if (/(ai|machine learning|data|analytics|llm|ml)/.test(text)) return 'AI & Data';
  if (/(cloud|devops|platform|security|cyber|infra)/.test(text)) return 'Cloud & Security';
  if (/(commerce|retail|shop|marketplace|supply)/.test(text)) return 'E-Commerce';
  if (/(design|ui|ux|product|creative|brand)/.test(text)) return 'Design & Product';
  return 'Enterprise Software';
}

export function inferSkillsFromJob(job) {
  if (Array.isArray(job?.skills) && job.skills.length > 0) {
    return job.skills;
  }
  const haystack = `${job?.jobTitle || ''} ${stripHtml(job?.jobDescription || '')}`.toLowerCase();
  const matched = COMMON_SKILL_KEYWORDS.filter((skill) =>
    haystack.includes(skill.toLowerCase())
  );
  if (matched.length > 0) return matched.slice(0, 6);
  return ['Problem Solving', 'Team Collaboration', 'Agile'];
}

export function normalizeWorkMode(job) {
  const rawType = `${job?.jobType || ''} ${job?.jobGeo || ''} ${job?.workMode || ''}`.toLowerCase();
  if (rawType.includes('remote') || rawType.includes('anywhere') || rawType.includes('worldwide')) {
    return 'Remote';
  }
  if (rawType.includes('hybrid')) return 'Hybrid';
  if (rawType.includes('contract') || rawType.includes('freelance')) return 'Contract';
  if (rawType.includes('part')) return 'Part-time';
  return 'Full-time';
}

export function normalizeExperienceLevel(job) {
  const raw = `${job?.jobLevel || ''} ${job?.jobTitle || ''}`.toLowerCase();
  if (/(principal|staff|director|vp|head|lead|architect)/.test(raw)) return 'Lead / Principal';
  if (/(senior|sr\.|iii)/.test(raw)) return 'Senior';
  if (/(mid|intermediate|ii)/.test(raw)) return 'Mid-Level';
  if (/(junior|jr\.|entry|associate|intern|graduate)/.test(raw)) return 'Entry Level';
  return 'Mid-Level';
}

export function normalizeSalary(job, meta = {}) {
  if (meta.salaryMin || meta.salaryMax) {
    const min = Number(meta.salaryMin) || 80;
    const max = Number(meta.salaryMax) || min + 30;
    return {
      min,
      max,
      label: `$${min}k – $${max}k`,
    };
  }
  // Deterministic corporate salary estimate derived from level + id when backend omits salary
  const level = normalizeExperienceLevel(job);
  const seed = Number(job?.id || 1) % 4;
  let base = 95;
  if (level === 'Entry Level') base = 65;
  else if (level === 'Mid-Level') base = 100;
  else if (level === 'Senior') base = 135;
  else if (level === 'Lead / Principal') base = 170;

  const min = base + seed * 5;
  const max = min + 35;
  return {
    min,
    max,
    label: `$${min}k – $${max}k`,
  };
}

export function enrichJob(job) {
  if (!job) return null;
  const meta = getJobMeta(job.id);
  const workMode = meta.workMode || normalizeWorkMode(job);
  const experienceLevel = meta.experienceLevel || normalizeExperienceLevel(job);
  const industry = meta.industry || inferIndustry(job);
  const salary = normalizeSalary(job, meta);
  const skills =
    Array.isArray(meta.skills) && meta.skills.length > 0
      ? meta.skills
      : inferSkillsFromJob(job);
  const plainDescription = stripHtml(job.jobDescription);
  const postedDate = meta.postedDate || new Date(Date.now() - ((Number(job.id || 1) * 86400000) % (14 * 86400000))).toISOString();

  return {
    ...job,
    workMode,
    experienceLevel,
    industry,
    salaryMin: salary.min,
    salaryMax: salary.max,
    salaryLabel: salary.label,
    skills,
    plainDescription,
    postedDate,
    companyWebsite: meta.companyWebsite || '',
    department: meta.department || industry,
  };
}

export function computeSkillMatch(jobSkills = [], candidateSkillsStr = '') {
  if (!candidateSkillsStr || !jobSkills.length) return null;
  const candidateSkills = candidateSkillsStr
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!candidateSkills.length) return null;

  const matches = jobSkills.filter((skill) =>
    candidateSkills.some(
      (cs) => cs.includes(skill.toLowerCase()) || skill.toLowerCase().includes(cs)
    )
  );
  return Math.round((matches.length / jobSkills.length) * 100);
}

export function formatRelativeDate(dateInput) {
  if (!dateInput) return 'Recently';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 30) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
