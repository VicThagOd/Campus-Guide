// src/app/lib/jambGenerator.ts
// Offline-first Dynamic JAMB Exam Assembly Engine with Faculty Mapping, Directive Extraction & Async Chunking

import taxonomyData from '../../data/jamb/aloc_taxonomy.json';

export interface JambQuestion {
  id: string;
  subject: string;
  subjectSlug: string;
  year: number;
  question: string;
  options: { A: string; B: string; C: string; D: string };
  correctAnswer: string;
  section: string | null;
  imageUrl: string | null;
  hasPassage: boolean;
  category: string | null;
  topic: string | null;
  difficulty: number | null;
  directive?: string | null;
  solution?: string | null;
}

export interface JambSubjectMeta {
  slug: string;
  name: string;
  count: number;
}

export interface JambExamConfig {
  facultyCourse: string;
  subjects: JambSubjectMeta[];
  totalQuestions: number;
  durationMinutes: number;
  isOfficialMock: boolean;
}

export interface JambActiveExam {
  id: string;
  course: string;
  config: JambExamConfig;
  questions: JambQuestion[];
  subjectOffsets: Record<string, { start: number; end: number; count: number }>;
}

export const SUBJECT_DISPLAY_NAMES: Record<string, string> = {
  english: 'Use of English',
  mathematics: 'Mathematics',
  biology: 'Biology',
  chemistry: 'Chemistry',
  physics: 'Physics',
  economics: 'Economics',
  government: 'Government',
  commerce: 'Commerce',
  accounting: 'Financial Accounting',
  englishlit: 'Literature in English',
  crk: 'CRK',
  geography: 'Geography',
  agric: 'Agricultural Science',
};

export const AVAILABLE_SUBJECT_SLUGS: string[] = [
  'english',
  'mathematics',
  'physics',
  'chemistry',
  'biology',
  'economics',
  'government',
  'commerce',
  'accounting',
  'crk',
  'geography',
  'englishlit',
];

export const SUBJECT_AVAILABLE_YEARS: Record<string, number[]> = {
  accounting: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004, 2003, 2002, 2001, 2000],
  biology: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004, 2003],
  chemistry: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004, 2003, 2002, 2001],
  commerce: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005],
  crk: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005],
  economics: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004, 2003, 2002, 2001],
  english: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004, 2003, 2002, 2001, 2000],
  englishlit: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013],
  geography: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017],
  government: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004, 2003, 2002, 2001],
  mathematics: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004, 2003, 2002, 2001, 2000],
  physics: [2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015, 2014, 2013, 2012, 2011, 2010, 2009, 2008, 2007, 2006, 2005, 2004],
};

// Filter out obsolete prescribed JAMB literature novels that lack complete passage context
const OBSOLETE_NOVEL_REGEX = /\b(forcados|forcados high|last days at forcados|in dependence|sweet sixteen|the life changer|potter's wheel)\b/i;

// Filter out questions referencing external maps, diagrams, figures, slopes, or charts that lack an image
const MISSING_VISUAL_CONTEXT_REGEX = /\b(the\s+(?:above|below|given|attached)\s+(?:map|diagram|figure|chart|graph|sketch|circuit|illustration|table|contours?|slope|profile|drawing)|(?:map|diagram|figure|chart|graph|sketch|circuit|illustration|table|slope|profile|drawing)\s+(?:above|below|shown|attached|marked)|in\s+the\s+(?:map|diagram|figure|chart|sketch|graph|table|drawing)\b|marked\s+[A-Z](?:\s*[-–]\s*[A-Z])?\b|labelled\s+[A-Z0-9]+\b|shaded\s+(?:region|portion|part|area|on\s+the\s+map)|covered\s+by\s+the\s+map|contours?\s+are\s+in\s+meters?\s+shows|from\s+the\s+(?:graph|diagram|chart|map|table|figure|drawing)\b)\b/i;

const MISSING_VISUAL_SOLUTION_REGEX = /(figure is not attached|diagram is not attached|diagram is not provided|not attached here|original diagram|attached drawing|missing diagram|missing figure|figure not shown|diagram not shown)/i;

export function cleanDirective(raw: string): string {
  let s = raw
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .trim();

  s = s.replace(/^(LEXIS,?\s*STRUCTURE\s*(AND|&)\s*ORAL\s*FORMS|SECTION\s*[A-Z0-9]+|PART\s*[0-9IVX]+)[\s:.-]*/i, '');
  s = s.replace(/^\(?\s*questions?\s*\d+\s*(?:to|-)\s*\d+\s*carry\s*\d+\s*marks?\s*(?:each)?\s*\)?[\s:.-]*/i, '');
  s = s.replace(/^in\s+(?:each\s+of\s+)?(?:the\s+)?questions?\s*\d+\s*(to|-)\s*\d+[,:\s-]*/i, '');
  s = s.replace(/^from\s+(?:the\s+)?questions?\s*\d+\s*(to|-)\s*\d+[,:\s-]*/i, '');
  s = s.replace(/^from\s+the\s+words\s+lettered\s+[A-D]\s*(to|-)\s*[A-D][,:\s-]*/i, '');
  s = s.replace(/\s*from\s+the\s+lists?\s+provided\.?$/i, '.');

  s = s.trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function isTruePassage(section: string | null): boolean {
  if (!section) return false;
  if (section.includes('<math') || section.includes('xmlns=')) return false;

  const text = section
    .replace(/<[^>]+>/g, '')
    .replace(/^(LEXIS,?\s*STRUCTURE\s*(AND|&)\s*ORAL\s*FORMS|SECTION\s*[A-Z0-9]+|PART\s*[0-9IVX]+)[\s:.-]*/i, '')
    .trim();

  if (
    text.length < 150 ||
    /^(in\s+(each\s+of\s+)?questions?|from\s+questions?|choose\s+the\s+option|select\s+the\s+option)/i.test(text)
  ) {
    return false;
  }

  return text.length >= 250;
}

export function cleanPassageText(raw: string): string {
  return raw
    .replace(/\.{2,}\s*(\d+)\s*\.{2,}\s*\[[^\]]*\]/g, ' ___ ($1) ___ ')
    .replace(/\[A\.\s+[^\]]+\]/gi, '')
    .trim();
}

export function cleanQuestionStem(raw: string): string {
  let s = raw
    .replace(/\bgab\b/gi, 'gap')
    .replace(/in\s+question\s+(?:number\s+)?(\d+)\s+above,?\s*/i, (_, num) => `For gap ${num}, `)
    .replace(/from\s+the\s+(?:words\s+)?lettered\s+[A-D]\s*(?:to|-)\s*[A-D]\s*/i, '')
    .replace(/choose\s+the\s+best\s+option\s+that\s+best\s+/i, 'choose the option that best ')
    .trim();
  if (!s) return raw;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function extractDirective(q: JambQuestion): string | null {
  if (isTruePassage(q.section)) {
    return null;
  }

  if (q.section && typeof q.section === 'string') {
    const cleaned = cleanDirective(q.section);
    if (
      cleaned.toLowerCase().includes('meaning') ||
      cleaned.toLowerCase().includes('opposite') ||
      cleaned.toLowerCase().includes('nearest') ||
      cleaned.toLowerCase().includes('completes') ||
      cleaned.toLowerCase().includes('explains') ||
      cleaned.toLowerCase().includes('appropriate') ||
      cleaned.toLowerCase().includes('stress') ||
      cleaned.toLowerCase().includes('vowel') ||
      cleaned.toLowerCase().includes('consonant') ||
      cleaned.toLowerCase().includes('select') ||
      cleaned.toLowerCase().includes('choose')
    ) {
      return cleaned;
    }
  }

  if (/nearest in meaning/i.test(q.question)) return 'Choose the option nearest in meaning to the word or phrase in italics.';
  if (/opposite in meaning/i.test(q.question)) return 'Choose the option opposite in meaning to the word or phrase in italics.';
  if (/emphatic stress/i.test(q.question)) return 'Choose the option to which the given sentence is the appropriate answer.';

  return null;
}

function curateQuestionBank(items: JambQuestion[]): JambQuestion[] {
  const seenStems = new Set<string>();
  return items
    .filter((q) => {
      const normStem = (q.question || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
      if (!normStem || seenStems.has(normStem)) {
        return false;
      }
      seenStems.add(normStem);

      if (OBSOLETE_NOVEL_REGEX.test(q.question)) {
        if (!q.hasPassage && (!q.section || q.section.length < 150)) {
          return false;
        }
      }
      if (
        /register passage|passage above|passage below|gap marked|\bgap\s*\(?\d+\)?|following passage|read the passage/i.test(
          q.question || ''
        ) &&
        !isTruePassage(q.section)
      ) {
        return false;
      }
      if (MISSING_VISUAL_CONTEXT_REGEX.test(q.question) || (q.solution && MISSING_VISUAL_SOLUTION_REGEX.test(q.solution))) {
        const hasImage = Boolean(q.imageUrl && q.imageUrl.trim().length > 0);
        const hasInlineTableOrSvg = Boolean(q.section && /<(table|svg|img)\b/i.test(q.section));
        if (!hasImage && !hasInlineTableOrSvg) {
          return false;
        }
      }
      return true;
    })
    .map((q) => {
      const isPassage = isTruePassage(q.section);
      const directive = isPassage ? null : extractDirective(q);
      return {
        ...q,
        question: cleanQuestionStem(q.question),
        directive,
        hasPassage: isPassage,
        section: isPassage && q.section ? cleanPassageText(q.section) : null,
      };
    });
}

// Dynamic code-split loaders for JAMB subjects
// Prevents downloading 5.7MB of JSON on initial page load
const SUBJECT_CHUNK_LOADERS: Record<string, () => Promise<{ default: any }>> = {
  english: () => import('../../data/jamb/english.json'),
  mathematics: () => import('../../data/jamb/mathematics.json'),
  biology: () => import('../../data/jamb/biology.json'),
  chemistry: () => import('../../data/jamb/chemistry.json'),
  physics: () => import('../../data/jamb/physics.json'),
  economics: () => import('../../data/jamb/economics.json'),
  government: () => import('../../data/jamb/government.json'),
  commerce: () => import('../../data/jamb/commerce.json'),
  accounting: () => import('../../data/jamb/accounting.json'),
  crk: () => import('../../data/jamb/crk.json'),
  geography: () => import('../../data/jamb/geography.json'),
  englishlit: () => import('../../data/jamb/englishlit.json'),
};

const curatedCache: Record<string, JambQuestion[]> = {};

/**
 * Dynamically loads and curates a subject question bank on demand
 */
export async function getCuratedSubjectBank(slug: string): Promise<JambQuestion[]> {
  const norm = slug.toLowerCase().replace(/[^a-z]/g, '');
  const key =
    norm === 'math'
      ? 'mathematics'
      : norm === 'useofenglish'
      ? 'english'
      : norm === 'literature'
      ? 'englishlit'
      : norm;

  if (curatedCache[key]) {
    return curatedCache[key];
  }

  const loader = SUBJECT_CHUNK_LOADERS[key];
  if (!loader) {
    return [];
  }

  try {
    const module = await loader();
    const raw = (module.default || module) as JambQuestion[];
    curatedCache[key] = curateQuestionBank(raw);
    return curatedCache[key];
  } catch (err) {
    console.warn(`Failed to load JAMB bank for ${key}:`, err);
    return [];
  }
}

// Lightweight proxy so legacy synchronous calls do not throw
export const QUESTION_BANKS: Record<string, JambQuestion[]> = new Proxy(curatedCache, {
  get(target, prop: string) {
    return target[prop] || [];
  },
  ownKeys() {
    return AVAILABLE_SUBJECT_SLUGS;
  },
  getOwnPropertyDescriptor(target, prop: string) {
    return {
      configurable: true,
      enumerable: true,
      value: target[prop] || [],
    };
  },
});

export function getFacultySubjectCombination(courseName: string): string[] {
  const norm = (courseName || '').toLowerCase().trim();

  // Medical, Pharmacy, Nursing, Allied Health
  if (
    norm.includes('med') ||
    norm.includes('surg') ||
    norm.includes('pharm') ||
    norm.includes('nurs') ||
    norm.includes('dent') ||
    norm.includes('physiol') ||
    norm.includes('anat') ||
    norm.includes('bio') ||
    norm.includes('microbio') ||
    norm.includes('biochem')
  ) {
    return ['english', 'biology', 'chemistry', 'physics'];
  }

  // Social & Commercial Sciences
  if (
    norm.includes('account') ||
    norm.includes('econ') ||
    norm.includes('bus') ||
    norm.includes('bank') ||
    norm.includes('fin') ||
    norm.includes('mark') ||
    norm.includes('admin')
  ) {
    return ['english', 'mathematics', 'economics', 'commerce'];
  }

  // Arts, Law, Humanities
  if (
    norm.includes('law') ||
    norm.includes('lit') ||
    norm.includes('arts') ||
    norm.includes('mass') ||
    norm.includes('comm') ||
    norm.includes('ling') ||
    norm.includes('theat') ||
    norm.includes('phil') ||
    norm.includes('hist')
  ) {
    return ['english', 'englishlit', 'government', 'crk'];
  }

  // Engineering, Physical Sciences, Computing & Architecture (Default)
  return ['english', 'mathematics', 'physics', 'chemistry'];
}

function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function sampleQuestions(
  pool: JambQuestion[],
  targetCount: number,
  subjectName: string,
  subjectSlug?: string
): JambQuestion[] {
  if (!pool || pool.length === 0) {
    return Array.from({ length: targetCount }).map((_, i) => ({
      id: `${subjectName.toLowerCase()}-placeholder-${i + 1}`,
      subject: subjectName,
      subjectSlug: subjectName.toLowerCase(),
      year: 2024,
      question: `Standard authentic practice item for ${subjectName} #${i + 1}.`,
      options: {
        A: 'Concept assertion A',
        B: 'Valid syllabus formulation B',
        C: 'Alternative distractor item C',
        D: 'Counter-evaluation proposition D',
      },
      correctAnswer: 'B',
      section: null,
      imageUrl: null,
      hasPassage: false,
      category: null,
      topic: null,
      difficulty: 3,
    }));
  }

  if (pool.length <= targetCount) {
    return shuffleArray(pool);
  }

  const slug = subjectSlug || pool[0]?.subjectSlug || subjectName.toLowerCase();

  let seenIds: string[] = [];
  let recentTrials: string[][] = [];
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const stored = window.localStorage.getItem(`cg_seen_qids_${slug}`);
      if (stored) seenIds = JSON.parse(stored);
      const storedTrials = window.localStorage.getItem(`cg_recent_trials_${slug}`);
      if (storedTrials) recentTrials = JSON.parse(storedTrials);
    } catch {
      seenIds = [];
      recentTrials = [];
    }
  }
  const seenSet = new Set(seenIds);
  const recentTrialSet = new Set(recentTrials.slice(0, 5).flat());
  const mastery = getSubjectMastery(slug);
  const currentSession = mastery.session;

  const hasSol = (q: JambQuestion) => Boolean(q.solution && q.solution.trim().length > 0);
  const prioritizeBucket = (items: JambQuestion[]): JambQuestion[] => {
    const dueMissedWithSol: JambQuestion[] = [];
    const dueMissedNoSol: JambQuestion[] = [];
    const unseenWithSol: JambQuestion[] = [];
    const unseenNoSol: JambQuestion[] = [];
    const activeWithSol: JambQuestion[] = [];
    const activeNoSol: JambQuestion[] = [];
    const masteredWithSol: JambQuestion[] = [];
    const masteredNoSol: JambQuestion[] = [];
    const cooldownWithSol: JambQuestion[] = [];
    const cooldownNoSol: JambQuestion[] = [];

    for (const q of items) {
      const m = mastery.questions[q.id];
      const sol = hasSol(q);
      const inCooldown = recentTrialSet.has(q.id);
      const isDueMissed = Boolean(m && m.wrongCount > 0 && currentSession - m.lastSession >= 5);
      const isMastered = Boolean(m && m.correctStreak >= 2 && m.wrongCount === 0);
      const isUnseen = !seenSet.has(q.id) && !m;

      if (inCooldown) {
        (sol ? cooldownWithSol : cooldownNoSol).push(q);
      } else if (isDueMissed) {
        (sol ? dueMissedWithSol : dueMissedNoSol).push(q);
      } else if (isUnseen) {
        (sol ? unseenWithSol : unseenNoSol).push(q);
      } else if (isMastered) {
        (sol ? masteredWithSol : masteredNoSol).push(q);
      } else {
        (sol ? activeWithSol : activeNoSol).push(q);
      }
    }

    return [
      ...shuffleArray(dueMissedWithSol),
      ...shuffleArray(dueMissedNoSol),
      ...shuffleArray(unseenWithSol),
      ...shuffleArray(activeWithSol),
      ...shuffleArray(unseenNoSol),
      ...shuffleArray(activeNoSol),
      ...shuffleArray(masteredWithSol),
      ...shuffleArray(masteredNoSol),
      ...shuffleArray(cooldownWithSol),
      ...shuffleArray(cooldownNoSol),
    ];
  };

  const taxSubject = (taxonomyData as Record<string, any>)[slug];
  const benchmarkTopics: any[] = taxSubject?.benchmarks || taxSubject?.topics || [];

  const buckets = new Map<string, JambQuestion[]>();
  pool.forEach((q) => {
    const key = (q.topic || 'general').toLowerCase().trim();
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(q);
  });

  const selected: JambQuestion[] = [];
  const selectedIdSet = new Set<string>();
  const topicCounts = new Map<string, number>();
  const maxPerTopic = Math.max(3, Math.ceil(targetCount / Math.min(Math.max(buckets.size, 1), 6)));

  if (benchmarkTopics.length > 0) {
    const totalWeight = benchmarkTopics.reduce((sum, t) => sum + (t.percentage || 1), 0);

    for (const topicMeta of benchmarkTopics) {
      if (selected.length >= targetCount) break;

      const topicKey = (topicMeta.name || '').toLowerCase().trim();
      const bucket = buckets.get(topicKey) || [];
      if (bucket.length === 0) continue;

      const topicWeight = topicMeta.percentage || (100 / benchmarkTopics.length);
      let quota = Math.min(maxPerTopic, Math.max(1, Math.round((topicWeight / totalWeight) * targetCount)));

      // Weak-topic boost: if candidate has <65% accuracy over >=3 attempts, allocate more questions
      const tStats = mastery.topics[topicKey];
      if (tStats && tStats.total >= 3 && tStats.correct / tStats.total < 0.65) {
        quota = Math.min(maxPerTopic + 2, Math.max(quota + 1, Math.round(quota * 1.4)));
      }

      const candidates = prioritizeBucket(bucket);
      let addedForTopic = 0;

      for (const q of candidates) {
        if (selected.length >= targetCount || addedForTopic >= quota) break;
        if (!selectedIdSet.has(q.id)) {
          selected.push(q);
          selectedIdSet.add(q.id);
          topicCounts.set(topicKey, (topicCounts.get(topicKey) || 0) + 1);
          addedForTopic++;
        }
      }
    }
  }

  // Balanced round-robin backfill across all available topics
  if (selected.length < targetCount) {
    const topicQueues = shuffleArray(Array.from(buckets.entries())).map(([k, qs]) => ({
      key: k,
      items: prioritizeBucket(qs.filter((q) => !selectedIdSet.has(q.id))),
    }));

    // Pass 1: Respect maxPerTopic cap so one topic never dominates
    let madeProgress = true;
    while (selected.length < targetCount && madeProgress) {
      madeProgress = false;
      for (const tq of topicQueues) {
        if (selected.length >= targetCount) break;
        if ((topicCounts.get(tq.key) || 0) >= maxPerTopic) continue;
        while (tq.items.length > 0) {
          const q = tq.items.shift()!;
          if (!selectedIdSet.has(q.id)) {
            selected.push(q);
            selectedIdSet.add(q.id);
            topicCounts.set(tq.key, (topicCounts.get(tq.key) || 0) + 1);
            madeProgress = true;
            break;
          }
        }
      }
    }

    // Pass 2: If pool is small, fill remaining slots from any leftover questions
    if (selected.length < targetCount) {
      for (const tq of topicQueues) {
        while (tq.items.length > 0 && selected.length < targetCount) {
          const q = tq.items.shift()!;
          if (!selectedIdSet.has(q.id)) {
            selected.push(q);
            selectedIdSet.add(q.id);
          }
        }
      }
    }
  }

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const currentBatch = Array.from(selectedIdSet);
      const updatedTrials = [currentBatch, ...recentTrials].slice(0, 5);
      window.localStorage.setItem(`cg_recent_trials_${slug}`, JSON.stringify(updatedTrials));

      const updatedSeen = Array.from(new Set([...seenIds, ...currentBatch]));
      if (updatedSeen.length >= Math.floor(pool.length * 0.85)) {
        window.localStorage.setItem(`cg_seen_qids_${slug}`, JSON.stringify(currentBatch));
      } else {
        window.localStorage.setItem(`cg_seen_qids_${slug}`, JSON.stringify(updatedSeen));
      }
    } catch {
      // Gracefully ignore storage exceptions
    }
  }

  const finalOrder = shuffleArray(selected);
  if (slug === 'english' && finalOrder.length > 1 && finalOrder[0].hasPassage) {
    const firstNonPassageIdx = finalOrder.findIndex((q) => !q.hasPassage);
    if (firstNonPassageIdx > 0) {
      const tmp = finalOrder[0];
      finalOrder[0] = finalOrder[firstNonPassageIdx];
      finalOrder[firstNonPassageIdx] = tmp;
    }
  }
  return finalOrder;
}

/**
 * Asynchronously generates an official 4-subject JAMB Mock Exam (60 English + 40 x 3 = 180 Questions)
 */
export async function generateJambMockExamAsync(
  courseName: string,
  customSubjectSlugs?: string[]
): Promise<JambActiveExam> {
  const baseSlugs =
    customSubjectSlugs && customSubjectSlugs.length === 4
      ? customSubjectSlugs
      : getFacultySubjectCombination(courseName);

  // Ensure Use of English is first with 60 questions, remaining 3 subjects get 40 each
  const orderedSlugs = [
    ...baseSlugs.filter((s) => s === 'english'),
    ...baseSlugs.filter((s) => s !== 'english'),
  ];

  const subjectsMeta: JambSubjectMeta[] = orderedSlugs.map((slug, idx) => ({
    slug,
    name: SUBJECT_DISPLAY_NAMES[slug] || slug,
    count: slug === 'english' || idx === 0 ? 60 : 40,
  }));

  // Load only the 4 required subject banks in parallel
  const pools = await Promise.all(subjectsMeta.map((s) => getCuratedSubjectBank(s.slug)));

  const allQuestions: JambQuestion[] = [];
  const subjectOffsets: Record<string, { start: number; end: number; count: number }> = {};

  let currentOffset = 0;
  for (let i = 0; i < subjectsMeta.length; i++) {
    const sub = subjectsMeta[i];
    const pool = pools[i] || [];
    const questions = sampleQuestions(pool, sub.count, sub.name, sub.slug);

    subjectOffsets[sub.slug] = {
      start: currentOffset,
      end: currentOffset + questions.length - 1,
      count: questions.length,
    };

    allQuestions.push(...questions);
    currentOffset += questions.length;
  }

  return {
    id: `jamb-mock-${Date.now()}`,
    course: courseName,
    config: {
      facultyCourse: courseName,
      subjects: subjectsMeta,
      totalQuestions: 180,
      durationMinutes: 120,
      isOfficialMock: true,
    },
    questions: allQuestions,
    subjectOffsets,
  };
}

/**
 * Synchronous mock exam generator (uses pre-cached banks or sample items)
 */
export function generateJambMockExam(courseName: string): JambActiveExam {
  const subjectSlugs = getFacultySubjectCombination(courseName);

  const subjectsMeta: JambSubjectMeta[] = [
    { slug: subjectSlugs[0], name: SUBJECT_DISPLAY_NAMES[subjectSlugs[0]] || subjectSlugs[0], count: 60 },
    { slug: subjectSlugs[1], name: SUBJECT_DISPLAY_NAMES[subjectSlugs[1]] || subjectSlugs[1], count: 40 },
    { slug: subjectSlugs[2], name: SUBJECT_DISPLAY_NAMES[subjectSlugs[2]] || subjectSlugs[2], count: 40 },
    { slug: subjectSlugs[3], name: SUBJECT_DISPLAY_NAMES[subjectSlugs[3]] || subjectSlugs[3], count: 40 },
  ];

  const allQuestions: JambQuestion[] = [];
  const subjectOffsets: Record<string, { start: number; end: number; count: number }> = {};

  let currentOffset = 0;
  for (const sub of subjectsMeta) {
    const pool = curatedCache[sub.slug] || [];
    const questions = sampleQuestions(pool, sub.count, sub.name, sub.slug);

    subjectOffsets[sub.slug] = {
      start: currentOffset,
      end: currentOffset + questions.length - 1,
      count: questions.length,
    };

    allQuestions.push(...questions);
    currentOffset += questions.length;
  }

  return {
    id: `jamb-mock-${Date.now()}`,
    course: courseName,
    config: {
      facultyCourse: courseName,
      subjects: subjectsMeta,
      totalQuestions: 180,
      durationMinutes: 120,
      isOfficialMock: true,
    },
    questions: allQuestions,
    subjectOffsets,
  };
}

/**
 * Asynchronously generates custom multi-subject or single-subject drill
 */
export async function generateCustomDrillAsync(
  courseName: string,
  selectedSubjectSlugs: string[],
  questionsPerSubject: number,
  durationMinutes: number
): Promise<JambActiveExam> {
  const subjectsMeta: JambSubjectMeta[] = selectedSubjectSlugs.map((slug) => ({
    slug,
    name: SUBJECT_DISPLAY_NAMES[slug] || slug,
    count: questionsPerSubject,
  }));

  // Fetch only the requested subjects in parallel
  const pools = await Promise.all(subjectsMeta.map((s) => getCuratedSubjectBank(s.slug)));

  const allQuestions: JambQuestion[] = [];
  const subjectOffsets: Record<string, { start: number; end: number; count: number }> = {};

  let currentOffset = 0;
  for (let i = 0; i < subjectsMeta.length; i++) {
    const sub = subjectsMeta[i];
    const pool = pools[i] || [];
    const questions = sampleQuestions(pool, sub.count, sub.name, sub.slug);

    subjectOffsets[sub.slug] = {
      start: currentOffset,
      end: currentOffset + questions.length - 1,
      count: questions.length,
    };

    allQuestions.push(...questions);
    currentOffset += questions.length;
  }

  return {
    id: `jamb-drill-${Date.now()}`,
    course: courseName,
    config: {
      facultyCourse: courseName,
      subjects: subjectsMeta,
      totalQuestions: allQuestions.length,
      durationMinutes,
      isOfficialMock: false,
    },
    questions: allQuestions,
    subjectOffsets,
  };
}

export function generateCustomDrill(
  courseName: string,
  selectedSubjectSlugs: string[],
  questionsPerSubject: number,
  durationMinutes: number
): JambActiveExam {
  const subjectsMeta: JambSubjectMeta[] = selectedSubjectSlugs.map((slug) => ({
    slug,
    name: SUBJECT_DISPLAY_NAMES[slug] || slug,
    count: questionsPerSubject,
  }));

  const allQuestions: JambQuestion[] = [];
  const subjectOffsets: Record<string, { start: number; end: number; count: number }> = {};

  let currentOffset = 0;
  for (const sub of subjectsMeta) {
    const pool = curatedCache[sub.slug] || [];
    const questions = sampleQuestions(pool, sub.count, sub.name, sub.slug);

    subjectOffsets[sub.slug] = {
      start: currentOffset,
      end: currentOffset + questions.length - 1,
      count: questions.length,
    };

    allQuestions.push(...questions);
    currentOffset += questions.length;
  }

  return {
    id: `jamb-drill-${Date.now()}`,
    course: courseName,
    config: {
      facultyCourse: courseName,
      subjects: subjectsMeta,
      totalQuestions: allQuestions.length,
      durationMinutes,
      isOfficialMock: false,
    },
    questions: allQuestions,
    subjectOffsets,
  };
}

export function getAvailableYears(subjectSlug?: string): number[] {
  if (subjectSlug && SUBJECT_AVAILABLE_YEARS[subjectSlug]) {
    return SUBJECT_AVAILABLE_YEARS[subjectSlug];
  }
  const allYears = new Set<number>();
  Object.values(SUBJECT_AVAILABLE_YEARS).forEach((years) => {
    years.forEach((y) => {
      if (y >= 2000 && y <= 2026) allYears.add(y);
    });
  });
  return Array.from(allYears).sort((a, b) => b - a);
}

/**
 * Asynchronously generates an authentic past-paper drill for a specific subject and year
 */
export async function generateYearExamAsync(
  subjectSlug: string,
  year: number,
  count = 40,
  durationMinutes = 45
): Promise<JambActiveExam> {
  const bank = await getCuratedSubjectBank(subjectSlug);
  const yearPool = bank.filter((q) => q.year === year);
  const subjectName = SUBJECT_DISPLAY_NAMES[subjectSlug] || subjectSlug;

  const selectedQuestions = shuffleArray(yearPool);

  if (selectedQuestions.length < count && bank.length > selectedQuestions.length) {
    const existingIds = new Set(selectedQuestions.map((q) => q.id));
    const otherQuestions = shuffleArray(bank.filter((q) => !existingIds.has(q.id)));
    const needed = count - selectedQuestions.length;
    selectedQuestions.push(...otherQuestions.slice(0, needed));
  }

  const subjectOffsets: Record<string, { start: number; end: number; count: number }> = {
    [subjectSlug]: {
      start: 0,
      end: Math.max(0, selectedQuestions.length - 1),
      count: selectedQuestions.length,
    },
  };

  return {
    id: `jamb-year-${subjectSlug}-${year}-${Date.now()}`,
    course: `${subjectName} (${year})`,
    config: {
      facultyCourse: `${subjectName} Past Paper (${year})`,
      subjects: [{ slug: subjectSlug, name: subjectName, count: selectedQuestions.length }],
      totalQuestions: selectedQuestions.length,
      durationMinutes,
      isOfficialMock: false,
    },
    questions: selectedQuestions,
    subjectOffsets,
  };
}

export function generateYearExam(
  subjectSlug: string,
  year: number,
  count = 40,
  durationMinutes = 45
): JambActiveExam {
  const bank = curatedCache[subjectSlug] || [];
  const yearPool = bank.filter((q) => q.year === year);
  const subjectName = SUBJECT_DISPLAY_NAMES[subjectSlug] || subjectSlug;

  const selectedQuestions = shuffleArray(yearPool);

  if (selectedQuestions.length < count && bank.length > selectedQuestions.length) {
    const existingIds = new Set(selectedQuestions.map((q) => q.id));
    const otherQuestions = shuffleArray(bank.filter((q) => !existingIds.has(q.id)));
    const needed = count - selectedQuestions.length;
    selectedQuestions.push(...otherQuestions.slice(0, needed));
  }

  const subjectOffsets: Record<string, { start: number; end: number; count: number }> = {
    [subjectSlug]: {
      start: 0,
      end: Math.max(0, selectedQuestions.length - 1),
      count: selectedQuestions.length,
    },
  };

  return {
    id: `jamb-year-${subjectSlug}-${year}-${Date.now()}`,
    course: `${subjectName} (${year})`,
    config: {
      facultyCourse: `${subjectName} Past Paper (${year})`,
      subjects: [{ slug: subjectSlug, name: subjectName, count: selectedQuestions.length }],
      totalQuestions: selectedQuestions.length,
      durationMinutes,
      isOfficialMock: false,
    },
    questions: selectedQuestions,
    subjectOffsets,
  };
}

// ============================================================================
// ADAPTIVE SPACED-REPETITION MASTERY ENGINE
// ============================================================================

export interface QuestionMastery {
  wrongCount: number;
  correctStreak: number;
  lastSession: number;
}

export interface TopicMastery {
  correct: number;
  total: number;
}

export interface SubjectMasteryStore {
  session: number;
  questions: Record<string, QuestionMastery>;
  topics: Record<string, TopicMastery>;
}

function normalizeSubjectKey(slug: string): string {
  const norm = (slug || '').toLowerCase().replace(/[^a-z]/g, '');
  if (norm === 'math') return 'mathematics';
  if (norm === 'useofenglish') return 'english';
  if (norm === 'literature') return 'englishlit';
  return norm || 'general';
}

export function getSubjectMastery(slug: string): SubjectMasteryStore {
  const key = normalizeSubjectKey(slug);
  const empty: SubjectMasteryStore = { session: 0, questions: {}, topics: {} };
  if (typeof window === 'undefined' || !window.localStorage) return empty;
  try {
    const raw = window.localStorage.getItem(`cg_jamb_mastery_${key}`);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      session: typeof parsed.session === 'number' ? parsed.session : 0,
      questions: parsed.questions && typeof parsed.questions === 'object' ? parsed.questions : {},
      topics: parsed.topics && typeof parsed.topics === 'object' ? parsed.topics : {},
    };
  } catch {
    return empty;
  }
}

export function recordQuestionMastery(questions: JambQuestion[], selectedAnswers: string[]): void {
  if (typeof window === 'undefined' || !window.localStorage || questions.length === 0) return;

  const stores = new Map<string, SubjectMasteryStore>();
  const incrementedSlugs = new Set<string>();

  questions.forEach((q, idx) => {
    const slug = normalizeSubjectKey(q.subjectSlug);
    if (!stores.has(slug)) {
      stores.set(slug, getSubjectMastery(slug));
    }
    const store = stores.get(slug)!;
    if (!incrementedSlugs.has(slug)) {
      store.session += 1;
      incrementedSlugs.add(slug);
    }

    const chosen = selectedAnswers[idx];
    if (!chosen) return;

    const isCorrect = chosen === q.correctAnswer;
    const prevQ = store.questions[q.id] || { wrongCount: 0, correctStreak: 0, lastSession: 0 };

    if (isCorrect) {
      const nextStreak = prevQ.correctStreak + 1;
      store.questions[q.id] = {
        wrongCount: nextStreak >= 2 ? 0 : prevQ.wrongCount,
        correctStreak: nextStreak,
        lastSession: store.session,
      };
    } else {
      store.questions[q.id] = {
        wrongCount: prevQ.wrongCount + 1,
        correctStreak: 0,
        lastSession: store.session,
      };
    }

    const topicKey = (q.topic || 'general').toLowerCase().trim();
    const prevT = store.topics[topicKey] || { correct: 0, total: 0 };
    store.topics[topicKey] = {
      correct: prevT.correct + (isCorrect ? 1 : 0),
      total: prevT.total + 1,
    };
  });

  stores.forEach((store, slug) => {
    try {
      window.localStorage.setItem(`cg_jamb_mastery_${slug}`, JSON.stringify(store));
      window.localStorage.setItem(`cg_jamb_session_${slug}`, String(store.session));
    } catch {
      // Ignore storage quota errors
    }
  });
}

/**
 * Generates a focused drill for a specific topic within a subject.
 */
export async function generateTopicDrillAsync(
  subjectSlug: string,
  topicName: string,
  count = 10,
  durationMinutes = 15
): Promise<JambActiveExam> {
  const normSlug = normalizeSubjectKey(subjectSlug);
  const bank = await getCuratedSubjectBank(normSlug);
  const subjectName = SUBJECT_DISPLAY_NAMES[normSlug] || subjectSlug;
  const targetTopic = topicName.toLowerCase().trim();

  let topicPool = bank.filter((q) => (q.topic || '').toLowerCase().trim() === targetTopic);
  if (topicPool.length < 3) {
    topicPool = bank.filter((q) => (q.topic || '').toLowerCase().includes(targetTopic));
  }
  if (topicPool.length === 0) {
    topicPool = bank;
  }

  const selectedQuestions = sampleQuestions(topicPool, Math.min(count, topicPool.length), subjectName, normSlug);
  const subjectOffsets: Record<string, { start: number; end: number; count: number }> = {
    [normSlug]: {
      start: 0,
      end: Math.max(0, selectedQuestions.length - 1),
      count: selectedQuestions.length,
    },
  };

  return {
    id: `jamb-topic-${normSlug}-${Date.now()}`,
    course: `${subjectName}: ${topicName}`,
    config: {
      facultyCourse: `${subjectName} - ${topicName} Drill`,
      subjects: [{ slug: normSlug, name: subjectName, count: selectedQuestions.length }],
      totalQuestions: selectedQuestions.length,
      durationMinutes,
      isOfficialMock: false,
    },
    questions: selectedQuestions,
    subjectOffsets,
  };
}

const NOVEL_CONFIG: Record<string, { title: string; pattern: RegExp }> = {
  'wounds-to-wings': {
    title: 'Wounds to Wings',
    pattern: /wounds to wings|ade deji|nagoma|mrs\.?\s*bunmi/i,
  },
  'life-changer': {
    title: 'The Life Changer',
    pattern: /life changer|umbrage|salma|talle|bint|omar|zakiya|labaran|teema|habeeb|lafiya/i,
  },
  'sweet-sixteen': {
    title: 'Sweet Sixteen',
    pattern: /sweet sixteen|aliyah|mr\.?\s*bello|kemi|bobo/i,
  },
  forcados: {
    title: 'The Last Days at Forcados High School',
    pattern: /forcados|efua|jimi|anselm|nene|caro|monica/i,
  },
  'potters-wheel': {
    title: "The Potter's Wheel",
    pattern: /potter'?s wheel|obu\b|obuechina|mada\b|teacher zaccheus|madam\s*u/i,
  },
  'in-dependence': {
    title: 'In Dependence',
    pattern: /in dependence|tayo\b|vanessa|yusuf|babatunde|modupe/i,
  },
};

/**
 * Generates a drill specifically from prescribed JAMB UTME novel questions
 * extracted directly from raw english.json and englishlit.json.
 */
export async function generateNovelDrillAsync(
  novelKey: string,
  count = 25,
  durationMinutes = 30
): Promise<JambActiveExam> {
  const cfg = NOVEL_CONFIG[novelKey];
  if (!cfg) {
    throw new Error(`Unknown prescribed text: ${novelKey}`);
  }

  if (novelKey === 'wounds-to-wings') {
    const mod = await import('../../data/jamb/wounds_to_wings.json');
    const rawPool = ((mod.default || mod) as JambQuestion[]).map((q) => ({
      ...q,
      subjectSlug: 'english',
      topic: cfg.title,
    }));
    const selectedQuestions = shuffleArray(rawPool).slice(0, Math.min(count, rawPool.length));
    return {
      id: `jamb-novel-${novelKey}-${Date.now()}`,
      course: cfg.title,
      config: {
        facultyCourse: `Prescribed Text: ${cfg.title} (Campus Guide Team Practice Questions)`,
        subjects: [{ slug: 'english', name: 'Use of English', count: selectedQuestions.length }],
        totalQuestions: selectedQuestions.length,
        durationMinutes,
        isOfficialMock: false,
      },
      questions: selectedQuestions,
      subjectOffsets: {
        english: {
          start: 0,
          end: Math.max(0, selectedQuestions.length - 1),
          count: selectedQuestions.length,
        },
      },
    };
  }

  const [engMod, litMod] = await Promise.all([
    SUBJECT_CHUNK_LOADERS.english(),
    SUBJECT_CHUNK_LOADERS.englishlit(),
  ]);

  const rawPool: JambQuestion[] = [
    ...((engMod.default || engMod) as JambQuestion[]),
    ...((litMod.default || litMod) as JambQuestion[]),
  ];

  const seenText = new Set<string>();
  const matched: JambQuestion[] = [];

  for (const q of rawPool) {
    if (!q.question || !q.options || !q.options.A || !q.options.B || !q.options.C || !q.options.D) continue;
    const textBlob = `${q.question} ${q.section || ''} ${q.topic || ''} ${q.solution || ''}`;
    if (!cfg.pattern.test(textBlob)) continue;
    const normText = q.question.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (seenText.has(normText)) continue;
    seenText.add(normText);
    matched.push({
      ...q,
      subjectSlug: 'english',
      topic: cfg.title,
    });
  }

  const selectedQuestions = shuffleArray(matched).slice(0, Math.min(count, matched.length));

  const subjectOffsets: Record<string, { start: number; end: number; count: number }> = {
    english: {
      start: 0,
      end: Math.max(0, selectedQuestions.length - 1),
      count: selectedQuestions.length,
    },
  };

  return {
    id: `jamb-novel-${novelKey}-${Date.now()}`,
    course: cfg.title,
    config: {
      facultyCourse: `Prescribed Text: ${cfg.title}`,
      subjects: [{ slug: 'english', name: 'Use of English', count: selectedQuestions.length }],
      totalQuestions: selectedQuestions.length,
      durationMinutes,
      isOfficialMock: false,
    },
    questions: selectedQuestions,
    subjectOffsets,
  };
}
