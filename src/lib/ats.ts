import { detectSkills, hasSkill } from "@/lib/career";

export type Check = { label: string; points: number; earned: number; tip: string };

/** A rule-based estimate of how readable and complete a CV is for screening software. */
export function atsReport(resume: string, fileName: string) {
  const words = resume.split(/\s+/).filter(Boolean).length;
  const skills = detectSkills(resume).length;
  const heading = (names: string) => new RegExp(`^\\s*(?:${names})\\b`, "im").test(resume);
  const results = (resume.match(/\d+(?:\.\d+)?\s*%|(?:₹|\$|Rs\.?)\s*\d|\b\d+\+?\s+(?:users|clients|customers|projects|members|hours)\b/gi) || []).length;
  const verbs = ["built", "developed", "designed", "led", "managed", "created", "improved", "reduced", "increased", "implemented", "delivered", "tested", "automated", "analysed", "analyzed", "launched", "organised", "organized"].filter(v => hasSkill(resume, v)).length;
  const share = (value: number, full: number, points: number) => Math.round(Math.min(1, value / full) * points);
  const check = (label: string, points: number, earned: number, tip: string): Check => ({ label, points, earned, tip });
  const yes = (label: string, points: number, ok: boolean, tip: string) => check(label, points, ok ? points : 0, tip);

  const checks = [
    yes("Email address", 8, /[\w.+-]+@[\w-]+\.[\w.]+/.test(resume), "Add your email address at the top."),
    yes("Phone number", 7, /(?:\+?\d[\s()-]?){10,13}/.test(resume), "Add your mobile number."),
    yes("Skills section", 10, heading("(?:technical |key |it )?skills"), "Add a heading called Skills."),
    yes("Experience or projects section", 12, heading("(?:work |professional )?experience|employment|internships?|projects?"), "Add a heading called Experience or Projects."),
    yes("Education section", 8, heading("education|academic"), "Add a heading called Education."),
    yes("Summary or objective", 5, heading("(?:professional |profile |career )?(?:summary|objective|profile)"), "Add a short Summary at the top."),
    check("Recognised skills", 20, share(skills, 8, 20), `${skills} recognised. Name the tools and skills you really have (aim for 8 or more).`),
    check("Results with numbers", 12, share(results, 3, 12), "Show impact with real numbers, such as time saved or users served."),
    check("Action verbs", 8, share(verbs, 4, 8), "Start points with verbs such as Built, Led or Improved."),
    check("Length", 7, words >= 250 && words <= 900 ? 7 : words >= 150 && words <= 1200 ? 4 : 0, `${words} words. About 250 to 900 works well.`),
    yes("File type", 3, /\.(pdf|docx)$/i.test(fileName), "Upload a PDF or DOCX file.")
  ];
  return { score: checks.reduce((n, c) => n + c.earned, 0), checks };
}

/** Which skills named in a job advert appear in the CV. */
export function keywordMatch(resume: string, job: string) {
  const wanted = detectSkills(job);
  const found = wanted.filter(s => hasSkill(resume, s));
  return { found, missing: wanted.filter(s => !found.includes(s)), percent: wanted.length ? Math.round(found.length / wanted.length * 100) : null };
}
