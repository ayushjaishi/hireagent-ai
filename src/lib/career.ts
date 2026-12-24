import { z } from "zod";

const text = z.string().max(3000).default("");
const rows = z.array(z.record(z.string().max(3000))).max(40).default([]);

export const careerSchema = z.object({
  headline: text, keySkills: z.array(z.string().max(60)).max(60).default([]), summary: text,
  employment: rows, education: rows, itSkills: rows, projects: rows, accomplishments: rows, languages: rows,
  career: z.record(z.string().max(500)).default({}),
  personal: z.record(z.string().max(1000)).default({})
});
export type Career = z.infer<typeof careerSchema>;
export const emptyCareer: Career = careerSchema.parse({});

/** Profile strength: each section is worth a share of 100%. */
export function completion(c: Career, hasResume: boolean) {
  const parts: [string, number, boolean][] = [
    ["Resume", 15, hasResume],
    ["Resume headline", 8, !!c.headline.trim()],
    ["Key skills", 10, c.keySkills.length >= 3],
    ["Employment", 12, c.employment.length > 0],
    ["Education", 10, c.education.length > 0],
    ["IT skills", 6, c.itSkills.length > 0],
    ["Projects", 8, c.projects.length > 0],
    ["Profile summary", 8, c.summary.trim().length >= 50],
    ["Accomplishments", 4, c.accomplishments.length > 0],
    ["Career profile", 8, !!(c.career.role && c.career.locations)],
    ["Personal details", 7, !!(c.personal.phone && c.personal.city)],
    ["Languages", 4, c.languages.length > 0]
  ];
  return {
    percent: parts.reduce((n, [, weight, done]) => n + (done ? weight : 0), 0),
    missing: parts.filter(p => !p[2]).map(([name, weight]) => ({ name, weight }))
  };
}

const knownSkills = ["JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "PHP", "Golang", "Kotlin", "Swift", "HTML", "CSS", "React", "React Native", "Angular", "Vue", "Next.js", "Node.js", "Express", "Django", "Flask", "Spring Boot", ".NET", "Laravel", "Flutter", "Android", "SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis", "Oracle", "AWS", "Azure", "Google Cloud", "Docker", "Kubernetes", "Jenkins", "Git", "Linux", "REST API", "GraphQL", "Microservices", "Machine Learning", "Deep Learning", "Data Analysis", "Power BI", "Tableau", "Excel", "Selenium", "Manual Testing", "Automation Testing", "DevOps", "Networking", "Cyber Security", "Figma", "UI/UX", "Photoshop", "SEO", "Digital Marketing", "Content Writing", "Sales", "Business Development", "Customer Service", "Recruitment", "Human Resources", "Accounting", "Tally", "GST", "Financial Analysis", "AutoCAD", "SolidWorks", "SAP", "Salesforce", "Project Management", "Agile", "Scrum"];

export function hasSkill(haystack: string, skill: string) {
  const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^A-Za-z0-9+#])${escaped}($|[^A-Za-z0-9+#])`, "i").test(haystack);
}

/** Finds well-known skills written in the CV. No AI needed. */
export const detectSkills = (resume: string) => knownSkills.filter(s => hasSkill(resume, s));

/** Reads "3-5 years" or "2+ yrs" from job text. Null when the advert does not say. */
export function experienceRange(value: string): [number, number] | null {
  const range = value.match(/(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/i);
  if (range) return [Number(range[1]), Number(range[2])];
  const single = value.match(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)(?:\s+of)?[\s\w]{0,20}?experience|experience\s*(?:of|:)?\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)|(\d{1,2})\s*\+\s*(?:years?|yrs?)/i);
  if (single) { const n = Number(single[1] ?? single[2] ?? single[3]); return [n, 40]; }
  return /\bfreshers?\b/i.test(value) ? [0, 1] : null;
}
