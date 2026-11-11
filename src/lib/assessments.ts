export interface AssessmentMetadata {
  id: string;
  title: string;
  category: string;
  duration: string;
  durationMinutes: number;
  questions: number;
  passingScore: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced" | "Expert";
  skillSlug: string;
  skillName: string;
}

export const BASE_ASSESSMENTS: AssessmentMetadata[] = [
  {
    id: "nextjs-enterprise",
    title: "Next.js & React Full Stack Architecture",
    category: "Web Development",
    duration: "35 mins",
    durationMinutes: 35,
    questions: 30,
    passingScore: 70,
    difficulty: "Advanced",
    skillSlug: "nextjs",
    skillName: "Next.js & React Enterprise Engineering",
  },
  {
    id: "typescript-core",
    title: "TypeScript Systems & Advanced Typings",
    category: "Web Development",
    duration: "30 mins",
    durationMinutes: 30,
    questions: 30,
    passingScore: 70,
    difficulty: "Advanced",
    skillSlug: "typescript",
    skillName: "TypeScript & Systems Architecture",
  },
  {
    id: "uiux-design-systems",
    title: "Enterprise UI/UX & Design Systems",
    category: "Design",
    duration: "40 mins",
    durationMinutes: 40,
    questions: 30,
    passingScore: 75,
    difficulty: "Expert",
    skillSlug: "ui-ux",
    skillName: "Enterprise UI/UX & Design Systems",
  },
  {
    id: "python-data-backend",
    title: "Python Data Pipelines & Backend APIs",
    category: "Data & Backend",
    duration: "35 mins",
    durationMinutes: 35,
    questions: 30,
    passingScore: 70,
    difficulty: "Intermediate",
    skillSlug: "python",
    skillName: "Python Data Pipelines & Backend APIs",
  },
  {
    id: "postgres-query-tuning",
    title: "PostgreSQL Schema Design & Query Tuning",
    category: "Database & Cloud",
    duration: "35 mins",
    durationMinutes: 35,
    questions: 30,
    passingScore: 75,
    difficulty: "Advanced",
    skillSlug: "postgresql",
    skillName: "PostgreSQL Schema Design & Query Tuning",
  },
];

export const QUESTION_KEYS: Record<string, Record<number, string>> = {
  "nextjs-enterprise": {
    1: "B",
    2: "C",
    3: "B",
    4: "B",
    5: "B",
  },
  "typescript-core": {
    1: "B",
    2: "C",
    3: "B",
    4: "B",
    5: "B",
  },
  "uiux-design-systems": {
    1: "B",
    2: "C",
    3: "B",
    4: "B",
    5: "B",
  },
  "python-data-backend": {
    1: "B",
    2: "C",
    3: "B",
    4: "B",
    5: "B",
  },
  "postgres-query-tuning": {
    1: "B",
    2: "C",
    3: "B",
    4: "B",
    5: "B",
  },
};

