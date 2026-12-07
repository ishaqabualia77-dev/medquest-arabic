// @ts-nocheck
import medicationsData from "./data/medications.json";
import { IMLE_200_QUESTIONS } from "./data/imleQuestions";
import { palNonSurgicalQuestionsBatch3 } from "./palNonSurgicalQuestionsBatch3";
import { nonSurgicalClassificationQuestions } from "./nonSurgicalClassificationQuestions";
import { palNonSurgicalQuestionsBatch2 } from "./palNonSurgicalQuestionsBatch2";
import { palNonSurgicalQuestionsBatch1 } from "./palNonSurgicalQuestionsBatch1";
import {
  ALL_CLASSIFICATION_BRANCHES,
  ClassificationBranchFilter,
  ClassificationBranchId,
  MINORS_IDS,
  NON_SURGICAL_IDS,
  SURGICAL_ALL_IDS,
  classifyQuestionBranch,
} from "./classificationFilter";
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
// __TEMP_AUTH_BYPASS__: import { ClerkProvider, SignIn, useAuth, useUser } from '@clerk/react';
import {
  Activity, ArrowLeft, ArrowUpRight, Award, BookOpen,
  Check, CheckCircle2, ChevronLeft, CircleHelp, ClipboardList, Clock3,
  GraduationCap, HeartPulse, Layers3, RotateCcw, ShieldCheck, Sparkles,
  Pill, Stethoscope, Target, X, Zap, Timer,
} from 'lucide-react';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import Admin from './Admin';

const DEFAULT_RENDER_API_BASE = "https://medquest-arabic.onrender.com";
const RAW_WEB_API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");
const RAW_ANDROID_API_BASE = (import.meta.env.VITE_ANDROID_API_URL || "").replace(/\/+$/, "");
const IS_CAPACITOR_ORIGIN = typeof window !== "undefined" && (
  Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()) ||
  window.location.protocol === "capacitor:" ||
  /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(window.location.origin)
);
const EFFECTIVE_API_BASE = IS_CAPACITOR_ORIGIN
  ? (RAW_ANDROID_API_BASE || (/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(RAW_WEB_API_BASE) ? "" : RAW_WEB_API_BASE) || DEFAULT_RENDER_API_BASE)
  : RAW_WEB_API_BASE;
function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : "/" + path;
  return EFFECTIVE_API_BASE ? EFFECTIVE_API_BASE + normalizedPath : normalizedPath;
}

async function parseApiJson<T>(res: Response, fallbackError: string): Promise<T> {
  const rawText = await res.text();
  const trimmed = rawText.trim();
  if (!trimmed) {
    if (!res.ok) throw new Error(fallbackError);
    return {} as T;
  }
  if (trimmed.startsWith("<!DOCTYPE") || trimmed.startsWith("<html") || trimmed.startsWith("<HTML")) {
    throw new Error(`تعذر الوصول إلى خادم الاعتماد حالياً (تم استلام صفحة ويب HTML بدل JSON من: ${res.url || "unknown"} | status: ${res.status}).`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error(fallbackError);
  }
  if (!res.ok) {
    const errObj = parsed as { error?: string; message?: string };
    throw new Error(errObj?.error || errObj?.message || fallbackError);
  }
  return parsed as T;
}



type TrackId = 'internship' | 'specialty' | "usmle-step1" | "usmle-step2" | "mrcp" | "imle";
type Difficulty = 'Basic' | 'Intermediate' | 'Advanced';
type Question = {
  id: string; specialty: string; difficulty: Difficulty; question: string;
  options: string[]; answer: number; explanation: string;
};
type BlueprintItem = { category: string; share: number };
type Progress = { answered: Record<TrackId, string[]>; correct: Record<TrackId, string[]>; streak: number; lastStudy: string };

const internshipQuestions: Question[] = [
  { id:'ip-01', specialty:'Emergency Medicine', difficulty:'Basic', question:'A 24-year-old man presents with a painful, swollen ankle after an inversion injury. He can bear weight and has no bony tenderness. What is the most appropriate initial management?', options:['Immediate MRI of the ankle','Rest, ice, compression, elevation, and early mobilization','Urgent surgical fixation','Prolonged immobilization in a cast'], answer:1, explanation:'This presentation is most consistent with a mild lateral ankle sprain. In the absence of Ottawa ankle rule criteria, imaging is not routinely indicated. Early protected movement, ice, compression, elevation, and analgesia support recovery while avoiding the stiffness associated with prolonged immobilization.' },
  { id:'ip-02', specialty:'Internal Medicine', difficulty:'Basic', question:'A 58-year-old patient with type 2 diabetes has a blood pressure of 148/92 mmHg on two visits. Which medication class is particularly useful when albuminuria is present?', options:['ACE inhibitor','Short-acting nitrate','Loop diuretic as monotherapy','Alpha-1 blocker'], answer:0, explanation:'An ACE inhibitor (or an ARB if an ACE inhibitor is not tolerated) is a preferred antihypertensive when diabetes is accompanied by albuminuria. Renin–angiotensin system blockade lowers intraglomerular pressure and reduces progression of diabetic kidney disease. Renal function and potassium should be monitored after initiation.' },
  { id:'ip-03', specialty:'Pediatrics', difficulty:'Basic', question:'A 2-year-old child has acute watery diarrhea but is alert, drinking, and has moist mucous membranes. What is the best initial treatment?', options:['Oral rehydration solution in small frequent amounts','Routine intravenous antibiotics','Withhold all fluids for 12 hours','Antimotility medication'], answer:0, explanation:'For a child without signs of severe dehydration, oral rehydration solution is first-line. Small, frequent volumes replace water and electrolytes effectively. Continue age-appropriate feeding and assess for red flags such as lethargy, poor perfusion, blood in stool, or inability to tolerate oral fluids.' },
  { id:'ip-04', specialty:'Obstetrics & Gynecology', difficulty:'Basic', question:'A woman at 30 weeks of pregnancy reports reduced fetal movements. Which is the most appropriate first assessment in a viable pregnancy?', options:['Reassure and arrange routine review next month','Assess fetal heart rate and arrange cardiotocography','Perform an immediate amniocentesis','Start oral corticosteroids'], answer:1, explanation:'Reduced fetal movement warrants timely assessment. Confirm fetal viability and, after 28 weeks, cardiotocography is commonly used to assess fetal heart rate pattern. Further ultrasound assessment of growth and amniotic fluid may be indicated, especially if symptoms persist or there are risk factors.' },
  { id:'ip-05', specialty:'Emergency Medicine', difficulty:'Intermediate', question:'A 67-year-old with COPD is drowsy and has an oxygen saturation of 82% on room air. Which oxygen strategy is most appropriate while urgent assessment is underway?', options:['Withhold oxygen because of COPD','Controlled oxygen targeting 88–92% pending blood gas results','High-flow oxygen targeting 100% without monitoring','Nebulized saline only'], answer:1, explanation:'Give controlled oxygen to a target saturation of 88–92% in a patient at risk of hypercapnic respiratory failure while obtaining an urgent arterial or venous blood gas. Hypoxemia must be treated, but excessive oxygen may worsen CO₂ retention in susceptible patients. Escalate respiratory support based on the clinical state and gas results.' },
  { id:'ip-06', specialty:'Internal Medicine', difficulty:'Intermediate', question:'A patient with suspected community-acquired pneumonia has confusion, respiratory rate 32/min, and blood pressure 88/56 mmHg. What is the best next step?', options:['Discharge with oral antibiotics','Urgent hospital assessment, sepsis evaluation, and initial resuscitation','Wait for sputum culture before treatment','Treat with cough suppressant and review in one week'], answer:1, explanation:'Confusion, marked tachypnea, and hypotension are signs of severe illness and possible sepsis. This patient needs urgent hospital-level assessment, oxygenation and perfusion evaluation, prompt appropriate antimicrobials, and carefully monitored fluid resuscitation. Cultures should not delay time-critical treatment.' },
  { id:'ip-07', specialty:'Surgery', difficulty:'Intermediate', question:'A 42-year-old has right upper quadrant pain, fever, and a positive Murphy sign. Ultrasound shows gallstones and gallbladder wall thickening. What is the most likely diagnosis?', options:['Acute cholecystitis','Acute pancreatitis','Peptic ulcer disease','Renal colic'], answer:0, explanation:'The combination of right upper quadrant pain, fever, a positive Murphy sign, gallstones, and gallbladder wall thickening supports acute calculous cholecystitis. Initial care includes analgesia, hydration, and appropriate antibiotics when indicated, with early surgical review for definitive management.' },
  { id:'ip-08', specialty:'Psychiatry', difficulty:'Intermediate', question:'A patient taking an SSRI develops agitation, diaphoresis, tremor, hyperreflexia, and inducible clonus after starting tramadol. What is the most likely explanation?', options:['Neuroleptic malignant syndrome','Serotonin syndrome','Acute dystonia','Anticholinergic toxicity'], answer:1, explanation:'Serotonergic medication combinations can produce serotonin syndrome. Neuromuscular hyperactivity—particularly clonus and hyperreflexia—helps distinguish it from neuroleptic malignant syndrome. Stop serotonergic agents, provide supportive care, monitor temperature and complications, and seek urgent specialist advice for significant toxicity.' },
  { id:'ip-09', specialty:'Emergency Medicine', difficulty:'Advanced', question:'A 19-year-old with type 1 diabetes has vomiting, deep breathing, glucose 28 mmol/L, and ketones 6.2 mmol/L. After initial isotonic fluid, what should guide the next immediate treatment?', options:['Start intravenous insulin according to the DKA protocol and monitor potassium closely','Give bicarbonate routinely before insulin','Give a large potassium bolus without measuring serum potassium','Stop fluids until glucose normalizes'], answer:0, explanation:'This is diabetic ketoacidosis. Once initial fluid resuscitation is underway, use a structured DKA protocol with intravenous insulin and frequent monitoring of glucose, ketones, electrolytes, and acid–base status. Potassium may fall rapidly with insulin; replace it according to measured levels and local protocol. Routine bicarbonate is generally not indicated.' },
  { id:'ip-10', specialty:'Obstetrics & Gynecology', difficulty:'Advanced', question:'A pregnant patient at 34 weeks has severe headache, visual symptoms, blood pressure 172/114 mmHg, and proteinuria. What is the immediate priority?', options:['Outpatient blood pressure review in 48 hours','Stabilize the mother, treat severe hypertension, and arrange urgent obstetric care','Wait for 24-hour urine protein before acting','Give a diuretic and discharge'], answer:1, explanation:'This is pre-eclampsia with severe features and carries immediate maternal and fetal risk. Stabilize the mother, treat severe hypertension promptly with an appropriate agent, consider magnesium sulfate for seizure prophylaxis, assess maternal end-organ function and fetal status, and involve senior obstetric care. Delivery timing follows stabilization and clinical assessment.' },
  { id:'ip-11', specialty:'Internal Medicine', difficulty:'Advanced', question:'A patient with cirrhosis and ascites develops fever and diffuse abdominal discomfort. What investigation is essential to evaluate for spontaneous bacterial peritonitis?', options:['Diagnostic paracentesis with ascitic fluid cell count and culture','Routine colonoscopy','Serum amylase alone','Abdominal radiograph only'], answer:0, explanation:'Diagnostic paracentesis should be performed promptly in a hospitalized patient with cirrhosis and ascites who develops fever, pain, encephalopathy, renal deterioration, or other decompensation. An ascitic neutrophil count of at least 250 cells/mm³ supports spontaneous bacterial peritonitis. Send culture, ideally inoculated into blood culture bottles at the bedside.' },
  { id:'ip-12', specialty:'Pediatrics', difficulty:'Advanced', question:'A 5-week-old infant has a temperature of 38.2°C and appears feeding less than usual. What is the safest approach?', options:['Treat as a low-risk viral illness without assessment','Urgent age-appropriate evaluation for serious bacterial infection','Give antipyretic and review in one week','Wait for a rash to develop'], answer:1, explanation:'Fever of 38°C or higher in an infant under 3 months requires prompt clinical assessment because serious bacterial infection may present subtly. Evaluation is guided by age, appearance, and local pathways and may include urine, blood, and cerebrospinal fluid testing. A well appearance does not reliably exclude invasive infection.' },
];

const specialtyQuestions: Question[] = [
  { id:'se-01', specialty:'Cardiology', difficulty:'Basic', question:'A 62-year-old presents with crushing central chest pain. ECG shows ST elevation in leads II, III, and aVF. Which coronary territory is most likely involved?', options:['Anterior wall','Inferior wall','Lateral wall','Septal wall'], answer:1, explanation:'ST elevation in leads II, III, and aVF localizes to the inferior wall, most often supplied by the right coronary artery (or less commonly the left circumflex artery). Assess right ventricular involvement with right-sided leads when clinically relevant, especially if hypotension is present.' },
  { id:'se-02', specialty:'Respiratory Medicine', difficulty:'Basic', question:'Which spirometry finding is most consistent with obstructive lung disease?', options:['Reduced FEV₁/FVC ratio','Increased FEV₁/FVC ratio with low FVC','Normal ratio with isolated low TLC','Increased FVC with reduced residual volume'], answer:0, explanation:'Airflow obstruction is characterized by a reduced FEV₁/FVC ratio below the appropriate lower limit of normal (or the diagnostic threshold used by the relevant guideline). Spirometry should be interpreted in clinical context and may be repeated after bronchodilator to assess reversibility.' },
  { id:'se-03', specialty:'Neurology', difficulty:'Basic', question:'A patient has a unilateral facial droop involving the forehead and lower face. Which lesion pattern is most likely?', options:['Upper motor neuron lesion','Lower motor neuron facial nerve lesion','Isolated trigeminal neuropathy','Cerebellar lesion'], answer:1, explanation:'A lower motor neuron facial nerve lesion affects the ipsilateral forehead and lower face because the entire side of the facial musculature loses its peripheral input. A supranuclear lesion typically spares forehead movement due to bilateral cortical innervation of the upper face.' },
  { id:'se-04', specialty:'Nephrology', difficulty:'Basic', question:'Which laboratory pattern is typical of pre-renal acute kidney injury before prolonged ischemia?', options:['Low urine sodium and concentrated urine','High urine sodium and dilute urine','Heavy proteinuria with red cell casts','Hypercalcemia with glycosuria'], answer:0, explanation:'In pre-renal AKI, intact renal tubules conserve sodium and water in response to reduced perfusion, producing low urine sodium and concentrated urine. Indices such as fractional excretion of sodium are imperfect and can be affected by diuretics and underlying disease; interpret alongside the clinical picture.' },
  { id:'se-05', specialty:'Cardiology', difficulty:'Intermediate', question:'A patient with atrial fibrillation is hypotensive, confused, and has ongoing chest pain. What is the most appropriate immediate management?', options:['Elective outpatient rate control','Urgent synchronized electrical cardioversion','Oral anticoagulation alone','Wait for spontaneous conversion'], answer:1, explanation:'Hemodynamic instability attributable to atrial fibrillation is an indication for urgent synchronized electrical cardioversion. Stabilization and appropriate resuscitation occur in parallel. Anticoagulation assessment remains important but must not delay life-saving cardioversion in an unstable patient.' },
  { id:'se-06', specialty:'Endocrinology', difficulty:'Intermediate', question:'A patient taking methimazole develops fever and a sore throat. Which test is the most urgent?', options:['Full blood count with neutrophil count','Serum calcium','Thyroid ultrasound','Morning cortisol'], answer:0, explanation:'Fever and sore throat during thionamide therapy raise concern for agranulocytosis, a rare but serious adverse effect. Stop the medication pending urgent full blood count and neutrophil assessment, and arrange prompt clinical review. Patients should be counselled to seek care immediately for these symptoms.' },
  { id:'se-07', specialty:'Gastroenterology', difficulty:'Intermediate', question:'A patient with ulcerative colitis has severe bloody diarrhea, tachycardia, and colonic dilation on imaging. What complication must be urgently considered?', options:['Toxic megacolon','Appendiceal mucocele','Achalasia','Biliary colic'], answer:0, explanation:'Systemic toxicity with colonic dilation in severe colitis suggests toxic megacolon, a life-threatening complication with risk of perforation. Urgent multidisciplinary care is needed, including gastroenterology and surgical input, careful fluid and electrolyte management, and avoidance of medications that impair motility.' },
  { id:'se-08', specialty:'Infectious Disease', difficulty:'Intermediate', question:'A patient with HIV has a CD4 count of 110 cells/µL and no sulfonamide allergy. Which prophylaxis is generally indicated to reduce Pneumocystis jirovecii pneumonia risk?', options:['Trimethoprim–sulfamethoxazole','Azithromycin only','Fluconazole','No prophylaxis at any CD4 count'], answer:0, explanation:'Pneumocystis jirovecii pneumonia prophylaxis is generally recommended when CD4 counts are below 200 cells/µL, with trimethoprim–sulfamethoxazole commonly preferred. Check current local guidance, drug interactions, renal function, and allergy history; prophylaxis can be reconsidered after immune recovery on effective antiretroviral therapy.' },
  { id:'se-09', specialty:'Cardiology', difficulty:'Advanced', question:'A patient with severe aortic stenosis develops hypotension during induction of anesthesia. Which hemodynamic principle is most important?', options:['Maintain preload and systemic vascular resistance while avoiding tachycardia','Reduce preload aggressively','Allow marked tachycardia to increase cardiac output','Use vasodilation as first-line treatment'], answer:0, explanation:'With severe aortic stenosis, cardiac output is relatively fixed by the obstructed valve. Maintaining adequate preload and systemic vascular resistance supports coronary perfusion; sinus rhythm and avoidance of tachycardia preserve diastolic filling time. Treat hypotension promptly with an appropriate vasopressor and expert support.' },
  { id:'se-10', specialty:'Neurology', difficulty:'Advanced', question:'A patient with subarachnoid hemorrhage develops focal deficits on day 7. CT shows no new bleeding. Which complication is most likely?', options:['Cerebral vasospasm with delayed cerebral ischemia','Normal-pressure hydrocephalus','Medication-induced dystonia','Acute bacterial meningitis'], answer:0, explanation:'Delayed cerebral ischemia from cerebral vasospasm commonly occurs several days after aneurysmal subarachnoid hemorrhage, often peaking around days 5–10. New deficits require urgent assessment, exclusion of rebleeding and other causes, and specialist-led management. Nimodipine is used to improve neurological outcomes in appropriate patients.' },
  { id:'se-11', specialty:'Nephrology', difficulty:'Advanced', question:'A patient with rapidly progressive glomerulonephritis has hemoptysis and a positive anti-GBM antibody. Which diagnosis best explains this presentation?', options:['Goodpasture syndrome','Minimal change disease','IgA nephropathy','Membranous nephropathy'], answer:0, explanation:'Anti-glomerular basement membrane disease can affect both glomerular and pulmonary basement membranes, causing rapidly progressive glomerulonephritis with pulmonary hemorrhage (Goodpasture syndrome). This is a medical emergency requiring urgent nephrology involvement, confirmatory work-up, and prompt immunosuppressive therapy and plasma exchange when indicated.' },
  { id:'se-12', specialty:'Endocrinology', difficulty:'Advanced', question:'A patient with primary adrenal insufficiency presents with vomiting, hypotension, hyponatremia, and hyperkalemia. What is the immediate treatment priority?', options:['IV hydrocortisone and isotonic saline without waiting for confirmatory testing','Oral fludrocortisone only','Fluid restriction and insulin','Wait for ACTH stimulation test before treating'], answer:0, explanation:'Suspected adrenal crisis is life-threatening. Give immediate parenteral hydrocortisone and isotonic saline, with glucose when needed, while monitoring electrolytes and hemodynamics. Draw cortisol and ACTH first only if this can be done without delaying treatment. Identify and treat the precipitating cause.' },
  ...palNonSurgicalQuestionsBatch1,
  ...palNonSurgicalQuestionsBatch2,
  ...palNonSurgicalQuestionsBatch3,
  ...nonSurgicalClassificationQuestions,
];

const trackInfo: Record<TrackId, { name: string; english: string; description: string; symbol: string; blueprint: BlueprintItem[] }> = {
  internship: {
    name:'امتحان الامتياز الفلسطيني', english:'Palestinian Internship', description:'أساسيات سريرية ومواقف شائعة في بداية الممارسة', symbol:'01',
    blueprint:[
      {category:'الطب الباطني',share:29},{category:'الطوارئ',share:25},{category:'الأطفال',share:21},{category:'الجراحة والتوليد',share:25},
    ],
  },
  specialty: {
    name:'التصنيفي الفلسطيني', english:'Palestinian Classification (Surgical & Non-Surgical)', description:'يشمل المسار الجراحي والمسار اللاجراحي لامتحان التصنيفي الفلسطيني', symbol:'02',
    blueprint:[
      {category:'القلب والأوعية',share:24},{category:'الأعصاب والكلى',share:25},{category:'الغدد الصماء',share:24},{category:'الصدرية والعدوى',share:27},
    ],
  },
  "imle": {
    name: "IMLE · المزاولة الإسرائيلية",
    english: "IMLE · Israeli Medical Licensing Exam",
    blueprint: [
      { category: "Internal Medicine", share: 35 },
      { category: "General Surgery", share: 25 },
      { category: "Pediatrics & OB/GYN", share: 25 },
      { category: "Emergency & Psychiatry", share: 15 }
    ]
  },
  "mrcp": {
    name: "MRCP · المزاولة البريطانية",
    english: "MRCP (UK) · Membership of the Royal Colleges of Physicians",
    blueprint: [
      { category: "Acute & General Medicine", share: 35 },
      { category: "Cardiology, Resp & Renal", share: 30 },
      { category: "Neurology, GI & Endo", share: 20 },
      { category: "Haematology, ID & Rheumatology", share: 15 }
    ]
  },
  "usmle-step2": {
    name: "USMLE Step 2 CK · المزاولة الأمريكية",
    english: "USMLE Step 2 CK · Clinical Knowledge",
    blueprint: [
      { category: "Internal Medicine", share: 40 },
      { category: "Surgery & OB/GYN", share: 25 },
      { category: "Pediatrics & Psychiatry", share: 20 },
      { category: "Preventive & Ethics", share: 15 }
    ]
  },
  "usmle-step1": {
    name: "USMLE Step 1 · المزاولة الأمريكية",
    english: "USMLE Step 1 · US Medical Licensing",
    blueprint: [
      { category: "Pathology & Pathophysiology", share: 35 },
      { category: "Pharmacology & Microbiology", share: 30 },
      { category: "Physiology & Organ Systems", share: 20 },
      { category: "Biochemistry & Behavioral", share: 15 }
    ]
  },
};
const categoriesByTrack: Record<TrackId, string[]> = {
  internship:['Emergency Medicine','Internal Medicine','Pediatrics','Obstetrics & Gynecology','Surgery','Psychiatry'],
  specialty:['Cardiology','Pulmonology','Respiratory Medicine','Neurology','Nephrology','Endocrinology','Gastroenterology','Hematology','Infectious Diseases','Infectious Disease','Rheumatology','Pediatrics','Dermatology','Psychiatry','Radiology','Anesthesia','Emergency'],
  imle:['Internal Medicine','General Surgery & Trauma','Pediatrics','OB/GYN','Emergency & Psychiatry'],
};
const questionsByTrack: Record<TrackId, Question[]> = { internship: internshipQuestions, specialty: specialtyQuestions, imle: (IMLE_200_QUESTIONS as unknown as Question[]) };
const STORAGE_KEY = 'medquest-arabic-progress-v1';
const emptyProgress: Progress = { answered: {internship:[],specialty:[], "usmle-step1": [], "usmle-step2": [], "mrcp": [], "imle": []}, correct: {internship:[],specialty:[], "usmle-step1": [], "usmle-step2": [], "mrcp": [], "imle": []}, streak:0, lastStudy:'' };
const readProgress = (): Progress => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return emptyProgress;
    const parsed = JSON.parse(stored) as Partial<Progress>;
    return {
      answered: { internship:Array.isArray(parsed.answered?.internship)?parsed.answered.internship:[], specialty:Array.isArray(parsed.answered?.specialty)?parsed.answered.specialty:[] , "usmle-step1": [], "usmle-step2": [], "mrcp": [], "imle": []},
      correct: { internship:Array.isArray(parsed.correct?.internship)?parsed.correct.internship:[], specialty:Array.isArray(parsed.correct?.specialty)?parsed.correct.specialty:[] , "usmle-step1": [], "usmle-step2": [], "mrcp": [], "imle": []},
      streak:typeof parsed.streak==='number'?parsed.streak:0, lastStudy:typeof parsed.lastStudy==='string'?parsed.lastStudy:'',
    };
  } catch { return emptyProgress; }
};
const todayKey = () => new Date().toLocaleDateString('en-CA');
const difficultyArabic: Record<Difficulty,string> = { Basic:'أساسي', Intermediate:'متوسط', Advanced:'متقدم' };

const optionLetters = ['A','B','C','D'];

type ApiStudentQuestion = {
  id: string;
  examTrackId: string;
  stem: string;
  options: Array<{ id?: string; text?: string } | string>;
  difficulty: 'Basic' | 'Intermediate' | 'Advanced';
  topic: string;
  explanationBasic?: string | null;
  explanationAdvanced?: string | null;
  correctOptionId?: string | null;
};

type ApiExamTrack = {
  id: string;
  name?: string;
  slug?: string;
  description?: string | null;
};

function mapApiDifficulty(d: unknown): Question['difficulty'] {
  const s = String(d || '').toLowerCase();
  if (s === 'intermediate' || s === 'medium') return 'Intermediate';
  if (s === 'advanced' || s === 'hard') return 'Advanced';
  return 'Basic';
}

function resolveTrackKey(rawTrack: unknown): TrackId {
  const s = String(rawTrack || '').toLowerCase();
  return s.includes('spec') || s.includes('اختصاص') ? 'specialty' : 'internship';
}

function AppHome() {
  const [aiOpen, setAiOpen] = useState(false);
  // __TEMP_AUTH_BYPASS__: const { getToken } = useAuth();
  const getToken = async () => null;
  const [screen,setScreen] = useState<'dashboard'|'bank'|'practice'|'exam'>('dashboard');
  const [track,setTrack] = useState<TrackId>(() => localStorage.getItem('medquest-arabic-track')==='specialty'?'specialty':'internship');
  const [subTrack,setSubTrack] = useState<'all'|'surgical'|'non-surgical'>('all');
  const [selectedBranches, setSelectedBranches] = useState<ClassificationBranchId[]>([...ALL_CLASSIFICATION_BRANCHES]);
  const [mistakesOnly, setMistakesOnly] = useState<boolean>(false);
  const [showMenu,setShowMenu] = useState(false);
  const [progress,setProgress] = useState<Progress>(readProgress);
  const [difficulty,setDifficulty] = useState('All');
  const [category,setCategory] = useState('All');
  const [questionIndex,setQuestionIndex] = useState(0);
  const [selectedAnswer,setSelectedAnswer] = useState<number|null>(null);
  const [examRun,setExamRun] = useState(0);
  const [apiTracks, setApiTracks] = useState<ApiExamTrack[]>([]);
  const [apiQuestions, setApiQuestions] = useState<Record<TrackId, Question[]> | null>(null);

  useEffect(()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify(progress));},[progress]);
  useEffect(()=>{localStorage.setItem('medquest-arabic-track',track);},[track]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const headers: Record<string, string> = token ? { Authorization: 'Bearer ' + token } : {};
        const [tRes, qRes] = await Promise.all([
          fetch(resolveApiUrl('/api/question-bank/exam-tracks'), { headers }),
          fetch(resolveApiUrl('/api/question-bank/questions?limit=100'), { headers }),
        ]);
        if (!active) return;
        if (tRes.ok) {
          const tData = await tRes.json();
          if (Array.isArray(tData)) setApiTracks(tData);
        }
        if (qRes.ok) {
          const qData = await qRes.json();
          const list: ApiStudentQuestion[] = Array.isArray(qData)
            ? qData
            : Array.isArray(qData?.questions)
              ? qData.questions
              : [];
          if (list.length > 0) {
            const grouped: Record<TrackId, Question[]> = {
              internship: [],
              specialty: [],
            };
            for (const row of list) {
              const tKey = resolveTrackKey(row.examTrackId);
              const rawOpts = Array.isArray(row.options) ? row.options : [];
              const optTexts = rawOpts.map((o) =>
                typeof o === 'string' ? o : String(o?.text ?? '')
              );
              const ansIdx = Math.max(
                0,
                rawOpts.findIndex((o) =>
                  typeof o === 'object' && o !== null && row.correctOptionId
                    ? o.id === row.correctOptionId
                    : false
                )
              );
              grouped[tKey].push({
                id: String(row.id),
                specialty: row.topic || 'General Medicine',
                difficulty: mapApiDifficulty(row.difficulty),
                question: row.stem || '',
                options: optTexts.length >= 2 ? optTexts : ['Option A', 'Option B', 'Option C', 'Option D'],
                answer: ansIdx,
                explanation: row.explanationBasic || row.explanationAdvanced || 'Clinical explanation available in study review.',
              });
            }
            setApiQuestions({
              internship: grouped.internship.length > 0 ? grouped.internship : questionsByTrack.internship,
              specialty: grouped.specialty.length > 0 ? grouped.specialty : questionsByTrack.specialty,
            });
          }
        }
      } catch {
        // Keep local fallback seamlessly if offline or empty
      }
    })();
    return () => {
      active = false;
    };
  }, [getToken]);

  const mergeUniqueQuestions = (primary: Question[], secondary: Question[]): Question[] => { const seen = new Set<string>(); const out: Question[] = []; for (const item of [...primary, ...secondary]) { if (!seen.has(item.id)) { seen.add(item.id); out.push(item); } } return out; };

  const activeQuestionsByTrack: Record<TrackId, Question[]> = {
    internship: mergeUniqueQuestions(apiQuestions?.internship ?? [], questionsByTrack.internship),
    specialty: mergeUniqueQuestions(apiQuestions?.specialty ?? [], questionsByTrack.specialty),
    imle: mergeUniqueQuestions(apiQuestions?.imle ?? [], questionsByTrack.imle ?? []),
  };
  const baseTrackQuestions = activeQuestionsByTrack[track];
  const trackQuestions = track === 'specialty'
    ? baseTrackQuestions.filter((q) => {
        const branch = classifyQuestionBranch(String(q && q.specialty ? q.specialty : ""), String(q && q.question ? q.question : ""));
        const matchesBranch = Array.isArray(selectedBranches) && branch ? selectedBranches.includes(branch) : true;
        if (!matchesBranch) return false;
        if (subTrack === 'all') return true;
        const isSurg = SURGICAL_ALL_IDS.includes(branch as any);
        return subTrack === 'surgical' ? isSurg : !isSurg;
      })
    : baseTrackQuestions;
  const visibleQuestions = useMemo(()=>trackQuestions.filter(q=>q && typeof q === "object" && (difficulty==='All'||q.difficulty===difficulty)&&(category==='All'||q.specialty===category)),[trackQuestions,difficulty,category]);
  const mistakeIdsSet = useMemo(() => {
    const answeredList = progress.answered[track] || [];
    const correctSet = new Set(progress.correct[track] || []);
    return new Set(answeredList.filter((id) => !correctSet.has(id)));
  }, [progress, track]);

  const mistakeQuestionsCount = useMemo(
    () => trackQuestions.filter((q) => mistakeIdsSet.has(q.id)).length,
    [trackQuestions, mistakeIdsSet]
  );

  const activePracticeQuestions = useMemo(
    () => (mistakesOnly ? trackQuestions.filter((q) => mistakeIdsSet.has(q.id)) : trackQuestions),
    [mistakesOnly, trackQuestions, mistakeIdsSet]
  );

  const currentQuestion = activePracticeQuestions[questionIndex];
  const practiceDone = questionIndex >= activePracticeQuestions.length;
  const matchedApiTrack = apiTracks.find((t) => resolveTrackKey(t.slug || t.id) === track);
  const currentTrack = {
    ...trackInfo[track],
    ...(matchedApiTrack?.name ? { name: matchedApiTrack.name } : {}),
  };

  const chooseTrack = (value:TrackId) => {
    if (value===track) return;
    setTrack(value); setQuestionIndex(0); setSelectedAnswer(null); setDifficulty('All'); setCategory('All'); setMistakesOnly(false);
  };
  const startPractice = () => { setQuestionIndex(0); setSelectedAnswer(null); setScreen('practice'); };
  const answerQuestion = (answer:number) => {
    if (selectedAnswer!==null || !currentQuestion) return;
    setSelectedAnswer(answer);
    setProgress(prev=>{
      const alreadyAnswered=prev.answered[track].includes(currentQuestion.id);
      const answered=alreadyAnswered?prev.answered[track]:[...prev.answered[track],currentQuestion.id];
      const correct=answer===currentQuestion.answer&&!prev.correct[track].includes(currentQuestion.id)?[...prev.correct[track],currentQuestion.id]:prev.correct[track];
      const day=todayKey();
      const wasYesterday=prev.lastStudy && new Date(`${prev.lastStudy}T00:00:00`).getTime()===new Date(`${day}T00:00:00`).getTime()-86400000;
      const streak=prev.lastStudy===day?prev.streak:wasYesterday?prev.streak+1:1;
      return {...prev,answered: {...prev.answered,[track]:answered, "usmle-step1": [], "usmle-step2": [], "mrcp": [], "imle": []},correct: {...prev.correct,[track]:correct, "usmle-step1": [], "usmle-step2": [], "mrcp": [], "imle": []},streak,lastStudy:day};
    });
  };
  const nextQuestion = () => { setQuestionIndex(index=>index+1); setSelectedAnswer(null); };
  const resetStudy = () => { setQuestionIndex(0); setSelectedAnswer(null); };
  const setPage = (page:'dashboard'|'bank'|'practice'|'exam') => {setScreen(page);if(page==='practice')resetStudy();if(page==='exam')setExamRun(v=>v+1);};
  const recordExam = (items:Question[],answers:Record<string,number>) => {
    const day=todayKey();
    setProgress(prev=>{const ids=items.map(q=>q.id);const answered={...prev.answered,[track]:Array.from(new Set([...prev.answered[track],...ids]))};const correct={...prev.correct,[track]:Array.from(new Set([...prev.correct[track],...items.filter(q=>answers[q.id]===q.answer).map(q=>q.id)]))};const wasYesterday=prev.lastStudy&&new Date(`${prev.lastStudy}T00:00:00`).getTime()===new Date(`${day}T00:00:00`).getTime()-86400000;return {...prev,answered,correct,streak:prev.lastStudy===day?prev.streak:wasYesterday?prev.streak+1:1,lastStudy:day};});
  };

  return <div className="app-shell" dir="rtl">
    <div className="layout">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><Stethoscope size={21}/></div><div><div className="brand-name">MedQuest</div><div className="brand-sub">Palestine · Study well</div></div></div>
        <div className="side-caption">مساحة الدراسة</div>
        <nav className="nav-list" aria-label="التنقل الرئيسي">
          <button className={`nav-item ${screen==='dashboard'?'active':''}`} onClick={()=>setPage('dashboard')} data-testid="nav-dashboard"><span className="nav-icon"><Layers3 size={17}/></span>لوحة الدراسة</button>
          <button className={`nav-item ${screen==='bank'?'active':''}`} onClick={()=>setPage('bank')} data-testid="nav-question-bank"><span className="nav-icon"><BookOpen size={17}/></span>بنك الأسئلة</button>
          <button className={`nav-item ${screen==='practice'?'active':''}`} onClick={()=>setPage('practice')} data-testid="nav-practice"><span className="nav-icon"><Target size={17}/></span>ابدأ التدريب</button>
          <button className={`nav-item ${screen==='exam'?'active':''}`} onClick={()=>setPage('exam')} data-testid="nav-exam"><span className="nav-icon"><Timer size={17}/></span>امتحان تجريبي</button>
        </nav>
        <div className="side-track"><div className="side-caption">المسار الحالي</div><div className="track-mini"><span className="track-dot"/><span>{currentTrack.name}{track==='specialty'&&subTrack!=='all'?` · ${subTrack==='surgical'?'المسار الجراحي':'المسار اللاجراحي'}`:''}</span></div>{track==='specialty'&&<div style={{display:'flex',gap:6,marginTop:8,flexWrap:'wrap'}}><button type="button" className={`chip-btn ${subTrack==='all'?'active':''}`} onClick={()=>{setSubTrack('all');setSelectedBranches([...ALL_CLASSIFICATION_BRANCHES]);}}>الكل</button><button type="button" className={`chip-btn ${subTrack==='surgical'?'active':''}`} onClick={()=>{setSubTrack('surgical');setSelectedBranches([...SURGICAL_ALL_IDS]);}}>الجراحي</button><button type="button" className={`chip-btn ${subTrack==='non-surgical'?'active':''}`} onClick={()=>{setSubTrack('non-surgical');setSelectedBranches([...NON_SURGICAL_IDS]);}}>اللاجراحي</button></div>}</div>
        <div className="side-bottom">خطوة ثابتة اليوم،<br/>تُحدث فرقاً في الغد.</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="mobile-brand"><div className="brand-mark"><Stethoscope size={16}/></div>MedQuest</div>
          <div className="crumb"><span>مساحة الدراسة</span><ChevronLeft size={13}/><strong>{screen==='dashboard'?'لوحة الدراسة':screen==='bank'?'بنك الأسئلة':screen==='exam'?'امتحان تجريبي':'التدريب'}</strong></div>
          <div className="top-actions"><span className="today">{new Intl.DateTimeFormat('ar-PS',{weekday:'long',day:'numeric',month:'long'}).format(new Date())}</span><div style={{position:"relative"}}><button type="button" className="profile" onClick={()=>setShowMenu(v=>!v)}>ط</button>{showMenu&&<div style={{position:"absolute",top:40,left:0,background:"#fff",border:"1px solid #d9e2dc",borderRadius:10,padding:6,zIndex:90,minWidth:150}}><button type="button" style={{display:"block",width:"100%",padding:6,border:"none",background:"none",textAlign:"right"}} onClick={()=>{setShowMenu(false);alert("المسار: "+currentTrack.name+" | المجاب: "+progress.answered[track].length);}}>حسابي</button><button type="button" style={{display:"block",width:"100%",padding:6,border:"none",background:"none",textAlign:"right"}} onClick={()=>{setShowMenu(false);alert("إعدادات الحساب والجلسة");}}>الإعدادات</button><button type="button" style={{display:"block",width:"100%",padding:6,border:"none",background:"none",textAlign:"right",color:"#b43d32"}} onClick={()=>{setShowMenu(false);if(confirm("تأكيد تسجيل الخروج؟"))void signOut();}}>تسجيل الخروج</button></div>}</div></div>
        </header>
        <div className="content">
          {screen==='dashboard'&&<>
  <Dashboard track={track} chooseTrack={(id)=>{chooseTrack(id);if(id==='specialty'){setSubTrack('all');}}} progress={progress} startPractice={startPractice} openBank={()=>setScreen('bank')} onBackToDashboard={()=>setScreen('dashboard')} questionsCountByTrack={{internship:activeQuestionsByTrack.internship.length,specialty:activeQuestionsByTrack.specialty.length,"usmle-step1":activeQuestionsByTrack["usmle-step1"]?.length??questionsByTrack["usmle-step1"]?.length??0,"usmle-step2":activeQuestionsByTrack["usmle-step2"]?.length??questionsByTrack["usmle-step2"]?.length??0,mrcp:activeQuestionsByTrack.mrcp?.length??questionsByTrack.mrcp?.length??0,imle:activeQuestionsByTrack.imle?.length??questionsByTrack.imle?.length??0}} trackTitleOverride={currentTrack.name} />
  {track==='specialty'&&<>
    <ClassificationBranchFilter selectedBranches={selectedBranches} onChangeBranches={(next)=>{setSelectedBranches(next);setQuestionIndex(0);setSelectedAnswer(null);}} questions={baseTrackQuestions} onEnterSelectedQuestions={()=>{setMistakesOnly(false);setQuestionIndex(0);setSelectedAnswer(null);setScreen('practice');}} />
    <div style={{display:"flex",gap:10,marginTop:8,flexWrap:"wrap"}}>
      <button type="button" className="btn-primary" data-testid="button-specialty-surgical" onClick={()=>{setSubTrack('surgical');setSelectedBranches([...SURGICAL_ALL_IDS]);setMistakesOnly(false);setQuestionIndex(0);setSelectedAnswer(null);setScreen('practice');}}>تدريب / امتحان الجراحي</button>
      <button type="button" className="btn-secondary" data-testid="button-specialty-nonsurgical" onClick={()=>{setSubTrack('non-surgical');setSelectedBranches([...NON_SURGICAL_IDS]);setMistakesOnly(false);setQuestionIndex(0);setSelectedAnswer(null);setScreen('practice');}}>تدريب / امتحان اللاجراحي</button>
      {mistakeQuestionsCount>0&&<button type="button" className="btn-secondary" data-testid="button-review-mistakes" onClick={()=>{setMistakesOnly(true);setQuestionIndex(0);setSelectedAnswer(null);setScreen('practice');}}>مراجعة الأسئلة الخاطئة ({mistakeQuestionsCount})</button>}
    </div>
  </>}
</>}
          {screen==='bank'&&<QuestionBank track={track} chooseTrack={chooseTrack} questions={visibleQuestions} total={trackQuestions.length} difficulty={difficulty} setDifficulty={setDifficulty} category={category} setCategory={setCategory} startPractice={startPractice} onBackToDashboard={()=>setScreen('dashboard')} />}
          {screen==='exam'&&<>
            {track==='specialty'&&<ClassificationBranchFilter compact selectedBranches={selectedBranches} onChangeBranches={(next)=>{setSelectedBranches(next);}} questions={baseTrackQuestions} />}
            <ExamSimulation key={`${track}-${examRun}-${subTrack}-${selectedBranches.join(",")}`} track={track} subTrack={subTrack} setSubTrack={setSubTrack} questions={trackQuestions} onTrackChange={chooseTrack} onFinish={recordExam} />
          </>}



          {screen==='practice'&&<>
          <GuidedTrainingFlow
            key={'guided-' + track + '-' + activeQuestionsByTrack[track].length}
            track={track}
            questions={activeQuestionsByTrack[track]}
            categories={categoriesByTrack[track] || []}
            progress={progress}
            onAnswer={(q, idx) => { answerQuestion(idx); }}
            onFinishExam={recordExam}
            onBackToDashboard={() => setScreen('dashboard')}
          />
            {track==='specialty'&&<ClassificationBranchFilter compact selectedBranches={selectedBranches} onChangeBranches={(next)=>{setSelectedBranches(next);setQuestionIndex(0);setSelectedAnswer(null);}} questions={baseTrackQuestions} onEnterSelectedQuestions={()=>{setQuestionIndex(0);setSelectedAnswer(null);}} />}
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8,marginBottom:10,padding:"8px 12px",borderRadius:10,background:mistakesOnly?"#fff5f4":"#f8faf9",border:mistakesOnly?"1px solid #f0c5c0":"1px solid #dfe7e2"}}>
              <span style={{fontSize:12.5,fontWeight:700,color:mistakesOnly?"#9e2d24":"#39473f"}}>
                {mistakesOnly?`وضع مراجعة الأسئلة الخاطئة فقط (${activePracticeQuestions.length} سؤال في التخصصات المحددة)`:`عرض جميع الأسئلة المطابقة (${trackQuestions.length} سؤال · الأخطاء في التحديد الحالي: ${mistakeQuestionsCount})`}
              </span>
              <button type="button" className={mistakesOnly?"btn-primary":"btn-secondary"} style={{padding:"5px 11px",fontSize:12}} data-testid="toggle-mistakes-only" onClick={()=>{setMistakesOnly(v=>!v);setQuestionIndex(0);setSelectedAnswer(null);}}>
                {mistakesOnly?"عرض الكل":"الأسئلة الخاطئة فقط (" + mistakeQuestionsCount + ")"}
              </button>
            </div>
            {/* GuidedTrainingFlow handles study & exam modes across all tracks */}
          </>}
          <footer className="practice-strip">
            <div className="practice-copy"><div className="practice-icon"><ShieldCheck size={18}/></div><div><p className="practice-title">تعلّم بثقة، خطوة بخطوة</p><p className="practice-text">محتوى تدريبي تعليمي، وليس بديلاً عن المشورة الطبية.</p></div></div>
            <button className="btn-primary" onClick={startPractice} data-testid="button-footer-practice">تدريب سريع <ArrowLeft size={14}/></button>
      <button
        type="button"
        className={aiOpen ? "btn-primary" : "btn-secondary"}
        data-testid="button-ai-assistant"
        onClick={() => setAiOpen((v) => !v)}
        style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700 }}
      >
        <Sparkles size={17} />
        <span>AI</span>
      </button>
          </footer>
        </div>
    {aiOpen && <AiStudyAssistant trackName={info.name} onClose={() => setAiOpen(false)} />}
      </main>
      <nav className="mobile-bottom-nav" aria-label="التنقل الرئيسي للجوال">
        <button className={`mobile-nav-item ${screen==='dashboard'?'active':''}`} onClick={()=>setPage('dashboard')} aria-current={screen==='dashboard'?'page':undefined} data-testid="mobile-nav-dashboard">
          <Layers3 size={19}/><span>لوحة الدراسة</span>
        </button>
        <button className={`mobile-nav-item ${screen==='bank'?'active':''}`} onClick={()=>setPage('bank')} aria-current={screen==='bank'?'page':undefined} data-testid="mobile-nav-question-bank">
          <BookOpen size={19}/><span>بنك الأسئلة</span>
        </button>
        <button className={`mobile-nav-item ${screen==='practice'?'active':''}`} onClick={()=>setPage('practice')} aria-current={screen==='practice'?'page':undefined} data-testid="mobile-nav-practice">
          <Target size={19}/><span>التدريب</span>
        </button>
      </nav>
    </div>
  </div>;
}

const difficultyLabels: Record<string, string> = typeof difficultyArabic !== "undefined" ? difficultyArabic : { Basic: "أساسي", Intermediate: "متوسط", Advanced: "متقدم" };
interface PracticeModeViewProps {
  track: TrackId;
  chooseTrack: (value: TrackId) => void;
  subTrack: ClassificationSubTrack;
  setSubTrack: (v: ClassificationSubTrack) => void;
  questions: Question[];
  index: number;
  selectedAnswer: number | null;
  answerQuestion: (answer: number) => void;
  nextQuestion: () => void;
  reset: () => void;
  progress: Progress;
  recordExam: (items: Question[], answers: Record<string, number>) => void;
}
function QuestionProtectionShield({ children }: { children: any }) {
  return <div onCopy={(e) => e.preventDefault()}>{children}</div>;
}

function resolveTrackSpecialty(q: any, idx: number, track: TrackId): string {
  const raw = String(q?.specialty || q?.category || q?.branch || q?.section || q?.topic || '').trim();
  if (track === 'imle') {
    const imleList = ['Internal Medicine', 'General Surgery & Trauma', 'Pediatrics', 'OB/GYN', 'Emergency & Psychiatry'];
    if (!raw) return imleList[idx % imleList.length];
    const low = raw.toLowerCase();
    if (/pedi|neonat|child|أطفال|خدج/i.test(low)) return 'Pediatrics';
    if (/ob|gyn|obstet|gyne|pregnan|نسائ|توليد/i.test(low)) return 'OB/GYN';
    if (/surg|trauma|ortho|جراح|طوارئ جراح/i.test(low)) return 'General Surgery & Trauma';
    if (/psych|emerg|\ber\b|طوارئ|نفس/i.test(low)) return 'Emergency & Psychiatry';
    if (/cardio|pulmo|resp|neuro|nephro|endo|gastro|hemato|infect|rheum|derm|internal|باطن|قلب|صدر|أعصاب|كلى|غدد|هضم/i.test(low)) return 'Internal Medicine';
    return raw;
  }
  return raw || 'General';
}

const ArrowRight = ({ size = 14 }: { size?: number }) => <span style={{ display: "inline-flex", alignItems: "center", fontSize: size, lineHeight: 1 }}>→</span>;

function GuidedTrainingFlow({

  track,
  questions,
  categories,
  progress,
  onAnswer,
  onFinishExam,
}: {
  track: TrackId;
  questions: Question[];
  categories: string[];
  progress: Progress;
  onAnswer: (q: Question, optionIdx: number) => void;
  onFinishExam: (items: Question[], answers: Record<string, number>) => void;
}) {
  const onBackToDashboard = typeof arguments[0]?.onBackToDashboard === "function" ? arguments[0].onBackToDashboard : undefined;

  const handleBackToDashboard = onBackToDashboard;

  const [step, setStep] = useState<'mode' | 'specialty' | 'session'>('mode');
  const [mode, setMode] = useState<'study' | 'exam'>('study');
  const [selectAllSpecs, setSelectAllSpecs] = useState<boolean>(true);
  const [chosenSpecs, setChosenSpecs] = useState<string[]>([]);
  const [examCount, setExamCount] = useState<number>(20);
  const [qIdx, setQIdx] = useState<number>(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [examSubmitted, setExamSubmitted] = useState<boolean>(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    setStep('mode');
    setSelectAllSpecs(true);
    setChosenSpecs([]);
    setQIdx(0);
    setSelectedOpt(null);
    setExamAnswers({});
    setExamSubmitted(false);
  }, [track]);

  const preparedQuestions = useMemo(() => {
    return (questions || []).map((q, idx) => ({
      ...q,
      specialty: resolveTrackSpecialty(q, idx, track),
    }));
  }, [questions, track]);

  const availableSpecs = useMemo(() => {
    const fromQ = Array.from(new Set(preparedQuestions.map((q) => String(q.specialty || '')).filter(Boolean)));
    if (track === 'imle') {
      const base = ['Internal Medicine', 'General Surgery & Trauma', 'Pediatrics', 'OB/GYN', 'Emergency & Psychiatry'];
      return Array.from(new Set([...base, ...fromQ]));
    }
    const merged = Array.from(new Set([...(categories || []), ...fromQ]));
    return merged.length ? merged : ['General'];
  }, [preparedQuestions, categories, track]);

  const poolBySpec = useMemo(() => {
    if (selectAllSpecs || chosenSpecs.length === 0) return preparedQuestions;
    const set = new Set(chosenSpecs);
    return preparedQuestions.filter((q) => set.has(String(q.specialty || '')));
  }, [preparedQuestions, selectAllSpecs, chosenSpecs]);

  const sessionQuestions = useMemo(() => {
    if (mode === 'study') return poolBySpec;
    const cap = Math.max(1, Math.min(examCount, poolBySpec.length));
    return poolBySpec.slice(0, cap);
  }, [mode, poolBySpec, examCount]);

  useEffect(() => {
    if (step !== 'session' || mode !== 'exam' || examSubmitted) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setExamSubmitted(true);
          onFinishExam(sessionQuestions, examAnswers);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [step, mode, examSubmitted, sessionQuestions, examAnswers, onFinishExam]);

  const activeQ = sessionQuestions[qIdx];

  const toggleSpec = (sp: string) => {
    setSelectAllSpecs(false);
    setChosenSpecs((prev) => prev.includes(sp) ? prev.filter((x) => x !== sp) : [...prev, sp]);
  };

  const handleChooseOption = (idx: number) => {
    if (!activeQ) return;
    if (mode === 'study') {
      if (selectedOpt !== null) return;
      setSelectedOpt(idx);
      onAnswer(activeQ, idx);
    } else {
      setExamAnswers((prev) => ({ ...prev, [activeQ.id]: idx }));
    }
  };

  const startSession = () => {
    const nextItems = mode === 'exam' ? poolBySpec.slice(0, Math.max(1, Math.min(examCount, poolBySpec.length))) : poolBySpec;
    setQIdx(0);
    setSelectedOpt(null);
    setExamAnswers({});
    setExamSubmitted(false);
    setSecondsLeft(Math.max(1, nextItems.length) * 72);
    setStep('session');
  };

  const goNext = () => {
    if (qIdx < sessionQuestions.length - 1) {
      setQIdx(qIdx + 1);
      setSelectedOpt(null);
    } else if (mode === 'exam') {
      setExamSubmitted(true);
      onFinishExam(sessionQuestions, examAnswers);
    }
  };

  const goPast = () => {
    if (qIdx > 0) {
      setQIdx(qIdx - 1);
      setSelectedOpt(null);
    }
  };

  const fmtClock = (sec: number) => {
    const m = Math.floor(Math.max(0, sec) / 60);
    const r = Math.max(0, sec) % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  };

  if (step === 'mode') {
    return (
      <div className='panel' style={{ padding: 20, marginBottom: 16 }}>
        {handleBackToDashboard &&<div style={{marginBottom:12}}><button type='button' className='btn-secondary' style={{padding:'6px 12px',fontSize:12.5,display:'inline-flex',alignItems:'center',gap:6}} onClick={onBackToDashboard} data-testid='button-practice-back-mode'><ArrowRight size={14}/> رجوع للوحة الدراسة</button></div>}
        <div className='eyebrow'>الخطوة 1 من 2 · {trackInfo[track]?.name || track}</div>
        <h3 className='panel-title'>اختر أسلوب الدراسة أو الامتحان</h3>
        <p className='panel-hint'>متاح في هذا المسار: {preparedQuestions.length} سؤالاً.</p>
        <div style={{ display: 'flex', gap: 12, marginTop: 14, flexWrap: 'wrap' }}>
          <button type='button' className={mode === 'study' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMode('study')}>أسلوب الدراسة (شرح فوري)</button>
          <button type='button' className={mode === 'exam' ? 'btn-primary' : 'btn-secondary'} onClick={() => setMode('exam')}>الامتحانات (إعداد وتقييم نهائي)</button>
        </div>
        <div style={{ marginTop: 18 }}>
          <button type='button' className='btn-primary' onClick={() => setStep('specialty')}>التالي: اختيار التخصصات <ArrowLeft size={14} /></button>
        </div>
      </div>
    );
  }

  if (step === 'specialty') {
    return (
      <div className='panel' style={{ padding: 20, marginBottom: 16 }}>
        {handleBackToDashboard &&<div style={{marginBottom:12}}><button type='button' className='btn-secondary' style={{padding:'6px 12px',fontSize:12.5,display:'inline-flex',alignItems:'center',gap:6}} onClick={onBackToDashboard} data-testid='button-practice-back-spec'><ArrowRight size={14}/> رجوع للوحة الدراسة</button></div>}
        <div className='eyebrow'>الخطوة 2 من 2 · {trackInfo[track]?.name || track}</div>
        <h3 className='panel-title'>اختر التخصصات أو 'الكل'</h3>
        <p className='panel-hint'>الأسلوب المختار: {mode === 'study' ? 'أسلوب الدراسة' : 'الامتحانات'}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
          <button type='button' className={selectAllSpecs ? 'btn-primary' : 'btn-secondary'} onClick={() => { setSelectAllSpecs(true); setChosenSpecs([]); }}>الكل ({preparedQuestions.length})</button>
          {availableSpecs.map((sp) => {
            const countSp = preparedQuestions.filter((q) => String(q.specialty || '') === sp).length;
            const active = !selectAllSpecs && chosenSpecs.includes(sp);
            return <button key={sp} type='button' className={active ? 'btn-primary' : 'btn-secondary'} onClick={() => toggleSpec(sp)}>{sp} ({countSp})</button>;
          })}
        </div>
        {mode === 'exam' && (
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #e6ece8' }}>
            <label className='panel-hint' style={{ display: 'block', fontWeight: 700, marginBottom: 8 }}>إعداد عدد أسئلة الامتحان:</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {[10, 20, 40, 100].map((n) => (
                <button key={n} type='button' className={examCount === n ? 'btn-primary' : 'btn-secondary'} onClick={() => setExamCount(n)}>{n} أسئلة</button>
              ))}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          <button type='button' className='btn-secondary' onClick={() => setStep('mode')}>Past · السابق</button>
          <button type='button' className='btn-primary' onClick={startSession}>
            {mode === 'exam' ? 'بدء الامتحان' : 'بدء الدراسة'} ({mode === 'exam' ? Math.max(1, Math.min(examCount, poolBySpec.length)) : poolBySpec.length}) <ArrowLeft size={14} />
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'exam' && examSubmitted) {
    const score = sessionQuestions.filter((q) => examAnswers[q.id] === q.answer).length;
    const pct = sessionQuestions.length ? Math.round((score / sessionQuestions.length) * 100) : 0;
    return (
      <div className='panel' style={{ padding: 22, marginBottom: 16 }}>
        <div className='eyebrow'>نتيجة الامتحان · {trackInfo[track]?.name || track}</div>
        <h3 className='panel-title'>{score} / {sessionQuestions.length} ({pct}%)</h3>
        <div style={{ textAlign: 'right', marginTop: 14 }}>
          {sessionQuestions.map((item, idx) => {
            const pAns = examAnswers[item.id];
            const ok = pAns === item.answer;
            return (
              <div key={item.id} style={{ padding: '10px 0', borderTop: '1px solid #e6ece8' }}>
                <b>{idx + 1}. {item.question}</b>
                <p className='panel-hint' style={{ color: ok ? '#176b55' : '#b43d32', fontWeight: 700 }}>{pAns === undefined ? 'لم تُجب' : ok ? 'صحيح' : 'غير صحيح'} · الإجابة الصحيحة: {(item.options || [])[item.answer]}</p>
                {item.explanation && <p className='panel-hint' style={{ lineHeight: 1.7 }}>{item.explanation}</p>}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
          <button type='button' className='btn-secondary' onClick={() => setStep('mode')}>تغيير الأسلوب / التخصص</button>
          <button type='button' className='btn-primary' onClick={startSession}>إعادة الامتحان</button>
        </div>
      </div>
    );
  }

  if (!activeQ) {
    return (
      <div className='panel' style={{ padding: 20, marginBottom: 16 }}>
        <p className='panel-hint'>لا توجد أسئلة متاحة في هذا الاختيار.</p>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button type='button' className='btn-secondary' onClick={() => setStep('specialty')}>السابق · العودة للتخصصات</button>
          {handleBackToDashboard &&<button type='button' className='btn-secondary' onClick={onBackToDashboard}><ArrowRight size={14}/> رجوع للوحة الدراسة</button>}
        </div>
      </div>
    );
  }

  const currentChoice = mode === 'study' ? selectedOpt : (examAnswers[activeQ.id] ?? null);

  return (
    <QuestionProtectionShield>
      <div className='panel' style={{ padding: 20, marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className='eyebrow'>{mode === 'study' ? 'أسلوب الدراسة' : 'الامتحان'} · {trackInfo[track]?.name || track} · {activeQ.specialty}</span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {mode === 'exam' && <span className='meta-chip'>{fmtClock(secondsLeft)}</span>}
            {mode === 'exam' && <button type='button' className='btn-secondary' onClick={() => { setExamSubmitted(true); onFinishExam(sessionQuestions, examAnswers); }}>تسليم الامتحان</button>}
            <span className='result-count'>سؤال {qIdx + 1} من {sessionQuestions.length}</span>
          </div>
        </div>
        <h3 className='panel-title' style={{ marginTop: 10, lineHeight: 1.7 }}>{activeQ.question}</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 14 }}>
          {(activeQ.options || []).map((opt, idx) => {
            const isSelected = currentChoice === idx;
            const showResult = mode === 'study' && selectedOpt !== null;
            const isCorrect = idx === activeQ.answer;
            let bg = '#fff';
            let border = '1px solid #dfe7e2';
            if (showResult && isCorrect) { bg = '#eaf7ee'; border = '1px solid #2e8540'; }
            else if (showResult && isSelected && !isCorrect) { bg = '#fdecea'; border = '1px solid #c53030'; }
            else if (isSelected) { bg = '#eef4ff'; border = '1px solid #2b6cb0'; }
            return (
              <button key={idx} type='button' onClick={() => handleChooseOption(idx)} style={{ textAlign: 'right', padding: '10px 14px', borderRadius: 10, background: bg, border, cursor: 'pointer', fontWeight: isSelected ? 700 : 500 }}>
                {String(idx + 1) + '. '}{opt}
              </button>
            );
          })}
        </div>
        {mode === 'study' && selectedOpt !== null && activeQ.explanation && (
          <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: '#f7faf8', border: '1px solid #dce5df' }}>
            <strong>الشرح:</strong>
            <p className='panel-hint' style={{ marginTop: 4, lineHeight: 1.8 }}>{activeQ.explanation}</p>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 18, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type='button' className='btn-secondary' onClick={() => setStep('mode')}>تغيير الأسلوب / التخصص</button>
            <button type='button' className='btn-secondary' disabled={qIdx === 0} onClick={goPast}>Past</button>
          </div>
          <button type='button' className='btn-primary' onClick={goNext}>
            {qIdx < sessionQuestions.length - 1 ? 'Next' : (mode === 'exam' ? 'تسليم الامتحان' : 'إنهاء')}
          </button>
        </div>
      </div>
    </QuestionProtectionShield>
  );
}

function PracticeModeView(props: PracticeModeViewProps) {
  const {
    track, chooseTrack, subTrack, setSubTrack, questions, index,
    selectedAnswer, answerQuestion, nextQuestion, reset, progress, recordExam
  } = props;
  const [mode, setMode] = useState<"study" | "exam">("study");
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(Math.max(1, questions.length) * 72);
  const [examSubmitted, setExamSubmitted] = useState<boolean>(false);
  const recordedRef = useRef<boolean>(false);
  const fmt = (sec: number) => { const n = Math.max(0, sec); return String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0"); };
  const resetExam = useCallback(() => { setExamAnswers({}); setSecondsLeft(Math.max(1, questions.length) * 72); setExamSubmitted(false); recordedRef.current = false; reset(); }, [questions.length, reset]);
  const switchMode = (m: "study" | "exam") => { setMode(m); setExamSubmitted(false); recordedRef.current = false; if (m === "exam") { setExamAnswers({}); setSecondsLeft(Math.max(1, questions.length) * 72); } reset(); };
  useEffect(() => { if (mode !== "exam" || examSubmitted || questions.length === 0) return; const t = window.setInterval(() => setSecondsLeft((v) => { if (v <= 1) { window.clearInterval(t); setExamSubmitted(true); return 0; } return v - 1; }), 1000); return () => window.clearInterval(t); }, [mode, examSubmitted, questions.length]);
  useEffect(() => { if (mode === "exam" && examSubmitted && !recordedRef.current) { recordedRef.current = true; recordExam(questions, examAnswers); } }, [mode, examSubmitted, recordExam, questions, examAnswers]);
  const bar = <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 14, padding: "10px 14px", borderRadius: 12, background: "#f8faf9", border: "1px solid #dfe7e2" }}><div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><span style={{ fontSize: 13, fontWeight: 700 }}>أسلوب عرض الأسئلة:</span><button type="button" className={mode === "study" ? "btn-primary" : "btn-secondary"} onClick={() => switchMode("study")}>أسلوب الدراسة</button><button type="button" className={mode === "exam" ? "btn-primary" : "btn-secondary"} onClick={() => switchMode("exam")}>أسلوب الامتحان</button></div>{mode === "exam" && <div className="meta-chip" style={{ fontSize: 15, fontWeight: 800, color: secondsLeft < 60 ? "#b43d32" : "#176b55" }}><Clock3 size={16} /><span>الوقت المتبقي: {fmt(secondsLeft)}</span></div>}</div>;
  if (mode === "study") return <div>{bar}<Practice track={track} chooseTrack={chooseTrack} question={questions[index]} index={index} total={questions.length} selectedAnswer={selectedAnswer} answerQuestion={answerQuestion} nextQuestion={nextQuestion} done={index >= questions.length} reset={reset} progress={progress} totalTrackQuestions={questions.length} /></div>;
  const totalQ = questions.length;
  const finished = examSubmitted || index >= totalQ;
  const q = questions[index];
  const chosen = q ? examAnswers[q.id] ?? null : null;
  const score = questions.filter((item: Question) => examAnswers[item.id] === item.answer).length;
  const answeredCount = questions.filter((item: Question) => examAnswers[item.id] !== undefined).length;
  const pct = totalQ ? Math.round((score / totalQ) * 100) : 0;
  if (!totalQ) return <div>{bar}<div className="empty-state"><strong>لا توجد أسئلة متاحة حالياً</strong></div></div>;
  if (finished) return <div>{bar}<section><div className="panel" style={{ maxWidth: 740, margin: "16px auto", textAlign: "center" }}><div className="finish-mark"><Award size={28} /></div><div className="eyebrow">علامة الامتحان</div><h1 className="page-title">{score} / {totalQ}</h1><p className="page-description">علامتك: {pct}% · أجبت عن {answeredCount} من {totalQ} سؤالاً</p><div className="progress-line"><i style={{ width: pct + "%" }} /></div><div style={{ textAlign: "right", marginTop: 22 }}><h3 className="panel-title">مراجعة الأسئلة والشرح</h3>{questions.map((item: Question, i: number) => { const pAns = examAnswers[item.id]; const ok = pAns === item.answer; return <div key={item.id} style={{ padding: "12px 0", borderTop: "1px solid #e8ece8" }}><b>{i + 1}. {item.question}</b><p className="panel-hint" style={{ color: ok ? "#176b55" : "#b43d32", fontWeight: 700 }}>{pAns === undefined ? "لم تُجب · الصحيحة: " + optionLetters[item.answer] + ". " + item.options[item.answer] : ok ? "صحيحة: " + optionLetters[pAns] + ". " + item.options[pAns] : "إجابتك: " + optionLetters[pAns] + " · الصحيحة: " + optionLetters[item.answer] + ". " + item.options[item.answer]}</p><p className="panel-hint" style={{ lineHeight: 1.8 }}>{item.explanation}</p></div>; })}</div><div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18, flexWrap: "wrap" }}><button type="button" className="btn-primary" onClick={resetExam}><RotateCcw size={14} /> إعادة الامتحان</button><button type="button" className="btn-secondary" onClick={() => switchMode("study")}>أسلوب الدراسة</button></div></div></section></div>;
  return <div>{bar}<section><div className="page-heading"><div><div className="eyebrow">أسلوب الامتحان · {trackInfo[track].name}</div><h1 className="page-title">امتحان بوقت محدّد مع الشرح</h1><p className="page-description">السؤال {index + 1} من {totalQ}</p></div><button type="button" className="btn-secondary" onClick={() => setExamSubmitted(true)}>إنهاء وعرض العلامة</button></div><QuestionProtectionShield><div className="practice-card"><div className="practice-topline"><span className="question-counter">QUESTION {String(index + 1).padStart(2, "0")} / {String(totalQ).padStart(2, "0")}</span><span className={"meta-chip level-" + q.difficulty.toLowerCase()}>{difficultyLabels[q.difficulty]} · {q.difficulty}</span></div><div className="practice-progress"><i style={{ width: ((index + (chosen !== null ? 1 : 0)) / totalQ) * 100 + "%" }} /></div><h2 className="practice-question">{q.question}</h2><div className="options">{q.options.map((opt: string, idx: number) => { const isC = idx === q.answer; const isP = idx === chosen; const st = chosen === null ? "" : isC ? " correct" : isP ? " incorrect" : " reveal"; return <button key={opt} type="button" className={"option" + st} onClick={() => { if (chosen === null) setExamAnswers((prev) => ({ ...prev, [q.id]: idx })); }} disabled={chosen !== null}><span className="option-key">{optionLetters[idx]}</span><span>{opt}</span>{chosen !== null && isC && <Check size={16} style={{ marginLeft: "auto" }} />}</button>; })}</div>{chosen !== null && <div className={"feedback " + (chosen === q.answer ? "" : "wrong")} role="status"><div className="feedback-head">{chosen === q.answer ? "إجابة صحيحة — أحسنت" : "ليست الإجابة الصحيحة"}</div><div className="feedback-answer">Correct answer: {optionLetters[q.answer]}. {q.options[q.answer]}</div><p className="feedback-copy">{q.explanation}</p><div className="feedback-label"><Sparkles size={13} /> التفسير السريري</div></div>}<div className="practice-actions"><button type="button" className="text-button" onClick={resetExam}><RotateCcw size={13} /> إعادة من البداية</button><button type="button" className="btn-primary" onClick={() => { if (index >= totalQ - 1) setExamSubmitted(true); else nextQuestion(); }}>{index === totalQ - 1 ? "إنهاء وعرض العلامة" : "السؤال التالي"} <ArrowLeft size={14} /></button></div></div></QuestionProtectionShield></section></div>;
}


type ClassificationSubTrack = "all"|"surgical"|"non-surgical";
function matchesClassificationSubTrack(q: Question, sub: ClassificationSubTrack): boolean {
  if (sub === "all") return true;
  const sp = String(q.specialty || "").toLowerCase();
  const isSurg = /surg|ortho|ent|ophth|urol|neurosurg|gyne|obstet|جراح|عظام|أنف|أذن|عيون|مسالك|نسائ|توليد/i.test(sp);
  return sub === "surgical" ? isSurg : !isSurg;
}

function ExamSimulation({track,subTrack,setSubTrack,questions,onTrackChange,onFinish}:{track:TrackId;subTrack:ClassificationSubTrack;setSubTrack:(v:ClassificationSubTrack)=>void;questions:Question[];onTrackChange:(id:TrackId)=>void;onFinish:(items:Question[],answers:Record<string,number>)=>void}) {
  const [count,setCount]=useState(10); const [started,setStarted]=useState(false); const [index,setIndex]=useState(0); const [answers,setAnswers]=useState<Record<string,number>>({}); const [seconds,setSeconds]=useState(0); const [finished,setFinished]=useState(false);
  const filteredPool=useMemo(()=>track==='specialty'?questions.filter(q=>matchesClassificationSubTrack(q,subTrack)):questions,[questions,track,subTrack]);
  const examQuestions=useMemo(()=>filteredPool.slice(0,Math.min(count,filteredPool.length)),[filteredPool,count]);
  useEffect(()=>{if(!started||finished)return;const timer=window.setInterval(()=>setSeconds(v=>{if(v<=1){window.clearInterval(timer);setFinished(true);return 0;}return v-1;}),1000);return()=>window.clearInterval(timer);},[started,finished]);
  useEffect(()=>{if(finished&&started)onFinish(examQuestions,answers);},[finished]);
  const score=examQuestions.filter(q=>answers[q.id]===q.answer).length;
  const fmt=(n:number)=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
  if(!started)return <section><div className="page-heading"><div><div className="eyebrow">محاكاة الامتحان</div><h1 className="page-title">امتحان تجريبي مؤقّت</h1><p className="page-description">اختبر نفسك دون إظهار الإجابات أو الشرح حتى تسليم الامتحان.</p></div><Timer size={25}/></div><div className="panel" style={{maxWidth:650}}><h3 className="panel-title">إعداد الامتحان</h3><p className="panel-hint">اختر المسار وعدد الأسئلة. الوقت 72 ثانية لكل سؤال.</p><div className="select-wrap" style={{margin:'15px 0'}}><select className="filter-select" value={track} onChange={e=>onTrackChange(e.target.value as TrackId)}><option value="internship">امتحان الامتياز الفلسطيني</option><option value="specialty">التصنيفي الفلسطيني (الجراحي واللاجراحي)</option><option value="imle">الامتحان الطبي الإسرائيلي (IMLE)</option></select></div><div className="select-wrap" style={{marginBottom:16}}><select className="filter-select" value={count} onChange={e=>setCount(Number(e.target.value))}><option value={10}>10 أسئلة · 12 دقيقة</option><option value={20}>20 سؤالاً · 24 دقيقة</option><option value={40}>40 سؤالاً · 48 دقيقة</option></select></div><p className="panel-hint">المتاح حالياً في هذا المسار: {filteredPool.length} سؤالاً. سيُستخدم العدد المتاح إذا كان أقل من اختيارك.</p><button className="btn-primary" style={{marginTop:15}} onClick={()=>{setSeconds(Math.min(count,filteredPool.length)*72);setStarted(true);}}>ابدأ الامتحان <ArrowLeft size={14}/></button></div></section>;
  if(finished)return <section><div className="panel" style={{maxWidth:720,margin:'30px auto',textAlign:'center'}}><div className="finish-mark"><Award size={28}/></div><div className="eyebrow">نتيجة المحاكاة</div><h1 className="page-title">{score} / {examQuestions.length}</h1><p className="page-description">النسبة: {examQuestions.length?Math.round(score/examQuestions.length*100):0}% · أجبت عن {Object.keys(answers).length} من {examQuestions.length} سؤالاً</p><div className="progress-line"><i style={{width:`${examQuestions.length?score/examQuestions.length*100:0}%`}}/></div><div style={{textAlign:'right',marginTop:22}}><h3 className="panel-title">مراجعة الإجابات</h3>{examQuestions.map((q,i)=><div key={q.id} style={{padding:'12px 0',borderTop:'1px solid #e8ece8'}}><b>{i+1}. {q.question}</b><p className="panel-hint">إجابتك: {answers[q.id]===undefined?'لم تجب':optionLetters[answers[q.id]]} · الصحيحة: {optionLetters[q.answer]}</p><p className="panel-hint" style={{lineHeight:1.8}}>{q.explanation}</p></div>)}</div><button className="btn-primary" style={{marginTop:18}} onClick={()=>{setStarted(false);setFinished(false);setAnswers({});setIndex(0);}}>امتحان جديد <RotateCcw size={14}/></button></div></section>;
  const q=examQuestions[index];
  if(!q)return <section><div className="panel" style={{maxWidth:650,margin:"24px auto",textAlign:"center"}}><h3 className="panel-title">لا توجد أسئلة متاحة لهذا المسار الفرعي</h3><p className="panel-hint">جرّب التبديل إلى "الكل" أو اختيار مسار آخر.</p><div style={{display:"flex",gap:8,justifyContent:"center",marginTop:14}}><button type="button" className="btn-primary" onClick={()=>{setSubTrack("all");setStarted(false);setFinished(false);setAnswers({});setIndex(0);}}>عرض الكل</button><button type="button" className="btn-secondary" onClick={()=>{setStarted(false);setFinished(false);}}>رجوع لإعداد الامتحان</button></div></div></section>;return <section><div className="page-heading"><div><div className="eyebrow">{trackInfo[track].name}</div><h1 className="page-title">امتحان تجريبي</h1><p className="page-description">السؤال {index+1} من {examQuestions.length}</p></div><div className="meta-chip" style={{fontSize:18,fontWeight:800,color:seconds<60?'#b43d32':'#176b55'}}><Clock3 size={17}/> {fmt(seconds)}</div></div><QuestionProtectionShield><div className="practice-card"><div className="practice-progress"><i style={{width:`${(index+1)/examQuestions.length*100}%`}}/></div><h2 className="practice-question">{q.question}</h2><div className="options">{q.options.map((option,i)=><button key={i} className={`option${answers[q.id]===i?' correct':''}`} onClick={()=>setAnswers(p=>({...p,[q.id]:i}))}><span className="option-key">{optionLetters[i]}</span><span>{option}</span></button>)}</div><div className="practice-actions"><button className="text-button" disabled={index===0} onClick={()=>setIndex(v=>v-1)}>السابق</button>{index<examQuestions.length-1?<button className="btn-primary" onClick={()=>setIndex(v=>v+1)}>التالي <ArrowLeft size={14}/></button>:<button className="btn-primary" onClick={()=>setFinished(true)}>تسليم الامتحان <Check size={14}/></button>}</div><p className="panel-hint" style={{marginTop:12}}>تمت الإجابة عن {Object.keys(answers).length} من {examQuestions.length} سؤالاً. لا يمكن رؤية الإجابات الصحيحة قبل التسليم.</p></div></QuestionProtectionShield></section>;
}


interface MedEntry {
  category?: string;
  source?: string;
  tradeName?: string;
  scientificName?: string;
  genericName?: string;
  dose?: string;
  strength?: string;
  route?: string;
  form?: string;
  frequency?: string;
  pediatricDose?: string;
  notes?: string;
}

function MedicationsSection({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<"adults" | "pediatrics">("adults");
  const [query, setQuery] = useState("");
  const [selectedGroup, setSelectedGroup] = useState("ALL");

  const rawList = useMemo(
    () => (activeTab === "adults" ? medicationsData.adults : medicationsData.pediatrics) as MedEntry[],
    [activeTab]
  );

  const groups = useMemo(() => {
    const vals = rawList
      .map((m) => m.category || m.source || "")
      .filter((v) => Boolean(v));
    return ["ALL", ...Array.from(new Set(vals))];
  }, [rawList]);

  useEffect(() => {
    setSelectedGroup("ALL");
  }, [activeTab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rawList.filter((m) => {
      const grp = m.category || m.source || "";
      const matchesGroup = selectedGroup === "ALL" || grp === selectedGroup;
      if (!matchesGroup) return false;
      if (!q) return true;
      return Object.values(m).some((val) =>
        String(val ?? "").toLowerCase().includes(q)
      );
    });
  }, [rawList, query, selectedGroup]);

  return (
    <div dir="ltr" className="panel" style={{ marginTop: 14, textAlign: "left" }} data-testid="medications-independent-section">
      <div className="blueprint-head" style={{ marginBottom: 12 }}>
        <div>
          <h3 className="panel-title">Medications</h3>
          <p className="panel-hint">Quick clinical drug & pediatric dosing reference.</p>
        </div>
        <button type="button" className="btn-secondary" style={{ padding: "6px 12px", fontSize: 12.5 }} onClick={onClose}>
          Close
        </button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        <button
          type="button"
          className={activeTab === "adults" ? "btn-primary" : "btn-secondary"}
          onClick={() => setActiveTab("adults")}
        >
          Adults ({medicationsData.adults.length})
        </button>
        <button
          type="button"
          className={activeTab === "pediatrics" ? "btn-primary" : "btn-secondary"}
          onClick={() => setActiveTab("pediatrics")}
        >
          Pediatrics ({medicationsData.pediatrics.length})
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search trade name, generic/scientific name, dose, or notes..."
          aria-label="Search medications"
          style={{
            flex: "1 1 220px",
            padding: "8px 12px",
            borderRadius: 10,
            border: "1px solid #d5dfd9",
            fontSize: 13.5,
          }}
        />
        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          aria-label="Filter by category or source"
          style={{
            padding: "8px 12px",
            borderRadius: 10,
            border: "1px solid #d5dfd9",
            fontSize: 13.5,
            background: "#fff",
          }}
        >
          {groups.map((g) => (
            <option key={g} value={g}>
              {g === "ALL" ? "All Categories / Sources" : g}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 12 }}>
        {filtered.length > 0 ? (
          filtered.map((med, idx) => {
            const name = med.scientificName || med.genericName || "";
            const doseVal = med.dose || med.strength || "";
            const routeVal = med.route || med.form || "";
            const freqVal = med.frequency || med.pediatricDose || "";
            const groupVal = med.category || med.source || "";
            return (
              <div key={idx} style={{ border: "1px solid #e2e8e4", borderRadius: 10, padding: 12, background: "#fff" }}>
                <div style={{ fontWeight: 700, fontSize: 15 }}>
                  {med.tradeName} {name ? `(${name})` : ""}
                </div>
                {groupVal && <div style={{ fontSize: 12, color: "#6b7770", marginTop: 2 }}>{groupVal}</div>}
                {doseVal && <div style={{ fontSize: 13, marginTop: 6 }}><strong>Dose / Strength:</strong> {doseVal}</div>}
                {routeVal && <div style={{ fontSize: 13, marginTop: 2 }}><strong>Route / Form:</strong> {routeVal}</div>}
                {freqVal && <div style={{ fontSize: 13, marginTop: 2 }}><strong>Frequency / Dose:</strong> {freqVal}</div>}
                {med.notes && <div style={{ fontSize: 12.5, color: "#8a5a00", marginTop: 4 }}><strong>Notes:</strong> {med.notes}</div>}
              </div>
            );
          })
        ) : (
          <div className="empty-state">
            <strong>No matching medications</strong>
            Try another search term or select All Categories / Sources.
          </div>
        )}
      </div>
    </div>
  );
}


interface DosePreset {
  id: string;
  label: string;
  mgPerKg: number;
  strengthMg: number;
  perMl: number;
  maxDailyMg?: number;
  defaultFreq: number;
  note: string;
}

const DOSE_PRESETS: DosePreset[] = [
  {
    id: "paracetamol-syrup",
    label: "Paracetamol Syrup (Adol / Febramol 120mg/5ml)",
    mgPerKg: 15,
    strengthMg: 120,
    perMl: 5,
    maxDailyMg: 75 * 40,
    defaultFreq: 4,
    note: "10–15 mg/kg/dose q4–6h (max 4–5 doses/day)"
  },
  {
    id: "paracetamol-drops",
    label: "Paracetamol Drops (Adol 100mg/1ml)",
    mgPerKg: 15,
    strengthMg: 100,
    perMl: 1,
    defaultFreq: 4,
    note: "10–15 mg/kg/dose q4–6h (0.1 * weight ml)"
  },
  {
    id: "ibuprofen-susp",
    label: "Ibuprofen Susp (Brufen / Trufen 100mg/5ml)",
    mgPerKg: 10,
    strengthMg: 100,
    perMl: 5,
    defaultFreq: 3,
    note: "5–10 mg/kg/dose q6–8h (>6 months; preferred >2y)"
  },
  {
    id: "amoxicillin-250",
    label: "Amoxicillin Susp (Amoxil / Amoxicare 250mg/5ml)",
    mgPerKg: 50,
    strengthMg: 250,
    perMl: 5,
    defaultFreq: 3,
    note: "25–50 mg/kg/day (up to 80–90 mg/kg/day in AOM)"
  },
  {
    id: "amox-clav-156",
    label: "Amoxicillin/Clavulanate Susp (Augmentin 156mg/5ml)",
    mgPerKg: 80,
    strengthMg: 156,
    perMl: 5,
    defaultFreq: 3,
    note: "80–90 mg/kg/day in acute OM / sinusitis"
  },
  {
    id: "azithromycin-200",
    label: "Azithromycin Susp (Zithromax / Azicare 200mg/5ml)",
    mgPerKg: 10,
    strengthMg: 200,
    perMl: 5,
    defaultFreq: 1,
    note: "10 mg/kg once daily (1/4 weight ml)"
  },
  {
    id: "metronidazole-200",
    label: "Metronidazole Susp (Flagyl 200mg/5ml)",
    mgPerKg: 30,
    strengthMg: 200,
    perMl: 5,
    defaultFreq: 3,
    note: "30–50 mg/kg/day amoebiasis; 15 mg/kg/day giardiasis"
  },
  {
    id: "prednisolone-5",
    label: "Prednisolone Syrup (Predo 5mg/5ml)",
    mgPerKg: 1,
    strengthMg: 5,
    perMl: 5,
    maxDailyMg: 60,
    defaultFreq: 1,
    note: "1 mg/kg/day OD AM or divided BID (max 60 mg/day)"
  }
];

function DoseCalculatorSection({ onClose }: { onClose: () => void }) {
  const [calcTab, setCalcTab] = useState<"dose" | "renal" | "anthro" | "lytes" | "more">("dose");

  // More clinical calculators: Corrected Ca, MAP, QTc (Bazett & Fridericia), Holliday-Segar IV fluids, Osmolarity & Gap
  const [caMgDl, setCaMgDl] = useState<string>("8.5");
  const [albMore, setAlbMore] = useState<string>("4.0");
  const [sbpMmHg, setSbpMmHg] = useState<string>("120");
  const [dbpMmHg, setDbpMmHg] = useState<string>("80");
  const [qtMs, setQtMs] = useState<string>("400");
  const [hrBpm, setHrBpm] = useState<string>("75");
  const [fluidWeightKg, setFluidWeightKg] = useState<string>("15");
  const [naMore, setNaMore] = useState<string>("140");
  const [glucMore, setGlucMore] = useState<string>("100");
  const [bunMore, setBunMore] = useState<string>("14");
  const [measuredOsm, setMeasuredOsm] = useState<string>("");

  const [drugName, setDrugName] = useState<string>("");
  const [weightKg, setWeightKg] = useState<string>("");
  const [dosePerKgDay, setDosePerKgDay] = useState<string>("40");
  const [strengthMg, setStrengthMg] = useState<string>("250");
  const [perMl, setPerMl] = useState<string>("5");
  const [dosesPerDay, setDosesPerDay] = useState<string>("3");
  const [maxDailyMg, setMaxDailyMg] = useState<string>("");
  const [result, setResult] = useState<{
    singleDoseMl: number;
    singleDoseMg: number;
    totalDailyMl: number;
    totalDailyMg: number;
    freq: number;
    capped: boolean;
    drug: string;
    strMg: number;
    volMl: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>("");

  // Renal state (eGFR CKD-EPI 2021 + CrCl Cockcroft-Gault)
  const [renalAge, setRenalAge] = useState<string>("45");
  const [renalSex, setRenalSex] = useState<"male" | "female">("male");
  const [renalScr, setRenalScr] = useState<string>("1.1");
  const [renalWeight, setRenalWeight] = useState<string>("70");

  // Anthropometrics state (BMI + Mosteller BSA)
  const [anthroWeight, setAnthroWeight] = useState<string>("70");
  const [anthroHeight, setAnthroHeight] = useState<string>("170");

  // Electrolytes state (Corrected Na + Anion Gap)
  const [naVal, setNaVal] = useState<string>("136");
  const [glucoseVal, setGlucoseVal] = useState<string>("250");
  const [clVal, setClVal] = useState<string>("100");
  const [hco3Val, setHco3Val] = useState<string>("18");
  const [albuminVal, setAlbuminVal] = useState<string>("4.0");

  const handleCalculate = () => {
    setResult(null);
    const w = parseFloat(weightKg);
    const mgKgDay = parseFloat(dosePerKgDay);
    const strMg = parseFloat(strengthMg);
    const volMl = parseFloat(perMl);
    const freq = Math.max(1, parseInt(dosesPerDay || "1", 10) || 1);
    const capDaily = parseFloat(maxDailyMg);

    if (!(w > 0) || !(mgKgDay > 0) || !(strMg > 0) || !(volMl > 0)) {
      setErrorMsg("تأكد من إدخال الوزن (kg) والجرعة والتركيز وحجم (ml) بأرقام أكبر من صفر.");
      return;
    }

    setErrorMsg("");
    let totalDailyMg = w * mgKgDay;
    let capped = false;
    if (!isNaN(capDaily) && capDaily > 0 && totalDailyMg > capDaily) {
      totalDailyMg = capDaily;
      capped = true;
    }
    const mgPerActualMl = strMg / volMl;
    const singleDoseMg = totalDailyMg / freq;
    const singleDoseMl = singleDoseMg / mgPerActualMl;
    const totalDailyMl = totalDailyMg / mgPerActualMl;

    setResult({
      singleDoseMl,
      singleDoseMg,
      totalDailyMl,
      totalDailyMg,
      freq,
      capped,
      drug: drugName.trim(),
      strMg,
      volMl,
    });
  };

  const handleReset = () => {
    setDrugName("");
    setWeightKg("");
    setDosePerKgDay("40");
    setStrengthMg("250");
    setPerMl("5");
    setDosesPerDay("3");
    setMaxDailyMg("");
    setResult(null);
    setErrorMsg("");
  };

  const boxStyle: React.CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    background: "#ffffff",
    fontSize: 14,
    lineHeight: 1.4,
    marginTop: 6,
  };

  const tabBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: "7px 10px",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    border: active ? "1px solid #0f766e" : "1px solid #cbd5e1",
    background: active ? "#0f766e" : "#ffffff",
    color: active ? "#ffffff" : "#334155",
  });

  // Compute Renal metrics
  const ageN = parseFloat(renalAge);
  const scrN = parseFloat(renalScr);
  const wtRenalN = parseFloat(renalWeight);
  const egfrVal =
    ageN > 0 && scrN > 0
      ? (() => {
          const kappa = renalSex === "female" ? 0.7 : 0.9;
          const alpha = renalSex === "female" ? -0.241 : -0.302;
          const ratio = scrN / kappa;
          const minPart = Math.pow(Math.min(ratio, 1), alpha);
          const maxPart = Math.pow(Math.max(ratio, 1), -1.2);
          const sexMult = renalSex === "female" ? 1.012 : 1;
          return 142 * minPart * maxPart * Math.pow(0.9938, ageN) * sexMult;
        })()
      : null;
  const crclVal =
    ageN > 0 && scrN > 0 && wtRenalN > 0
      ? ((140 - ageN) * wtRenalN) / (72 * scrN) * (renalSex === "female" ? 0.85 : 1)
      : null;

  // Compute BMI & BSA
  const wtAnthroN = parseFloat(anthroWeight);
  const htAnthroN = parseFloat(anthroHeight);
  const bmiVal =
    wtAnthroN > 0 && htAnthroN > 0
      ? wtAnthroN / Math.pow(htAnthroN / 100, 2)
      : null;
  const bsaVal =
    wtAnthroN > 0 && htAnthroN > 0
      ? Math.sqrt((htAnthroN * wtAnthroN) / 3600)
      : null;

  // Compute Corrected Na & Anion Gap
  const naN = parseFloat(naVal);
  const gluN = parseFloat(glucoseVal);
  const clN = parseFloat(clVal);
  const hco3N = parseFloat(hco3Val);
  const albN = parseFloat(albuminVal);
  const corrNaVal =
    !isNaN(naN) && !isNaN(gluN)
      ? naN + 0.016 * (gluN - 100)
      : null;
  const agVal =
    !isNaN(naN) && !isNaN(clN) && !isNaN(hco3N)
      ? naN - (clN + hco3N)
      : null;
  const corrAgVal =
    agVal !== null && !isNaN(albN) && albN > 0
      ? agVal + 2.5 * (4.0 - albN)
      : null;


  const caVal = parseFloat(caMgDl);
  const albMoreVal = parseFloat(albMore);
  const correctedCa =
    !isNaN(caVal) && caVal > 0 && !isNaN(albMoreVal) && albMoreVal > 0
      ? caVal + 0.8 * (4.0 - albMoreVal)
      : null;

  const sbpVal = parseFloat(sbpMmHg);
  const dbpVal = parseFloat(dbpMmHg);
  const mapVal =
    !isNaN(sbpVal) && sbpVal > 0 && !isNaN(dbpVal) && dbpVal > 0
      ? dbpVal + (sbpVal - dbpVal) / 3
      : null;

  const qtVal = parseFloat(qtMs);
  const hrVal = parseFloat(hrBpm);
  const rrSec = !isNaN(hrVal) && hrVal > 0 ? 60 / hrVal : null;
  const qtcBazett =
    !isNaN(qtVal) && qtVal > 0 && rrSec && rrSec > 0
      ? qtVal / Math.sqrt(rrSec)
      : null;
  const qtcFridericia =
    !isNaN(qtVal) && qtVal > 0 && rrSec && rrSec > 0
      ? qtVal / Math.cbrt(rrSec)
      : null;

  const fwVal = parseFloat(fluidWeightKg);
  let dailyFluidMl: number | null = null;
  if (!isNaN(fwVal) && fwVal > 0) {
    if (fwVal <= 10) {
      dailyFluidMl = fwVal * 100;
    } else if (fwVal <= 20) {
      dailyFluidMl = 1000 + (fwVal - 10) * 50;
    } else {
      dailyFluidMl = 1500 + (fwVal - 20) * 20;
    }
  }
  const hourlyFluidMl = dailyFluidMl !== null ? dailyFluidMl / 24 : null;

  const naMVal = parseFloat(naMore);
  const glucMVal = parseFloat(glucMore);
  const bunMVal = parseFloat(bunMore);
  const calcOsm =
    !isNaN(naMVal) && naMVal > 0 && !isNaN(glucMVal) && glucMVal >= 0 && !isNaN(bunMVal) && bunMVal >= 0
      ? 2 * naMVal + glucMVal / 18 + bunMVal / 2.8
      : null;
  const measOsmVal = parseFloat(measuredOsm);
  const osmGap =
    calcOsm !== null && !isNaN(measOsmVal) && measOsmVal > 0
      ? measOsmVal - calcOsm
      : null;

  return (
    <div dir="rtl" className="panel-card" style={{ marginTop: 12, textAlign: "right" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 }}>
        <div>
          <h3 className="panel-title" style={{ margin: 0 }}>الحاسبات الطبية السريرية · Clinical Calculators</h3>
          <p className="panel-hint" style={{ margin: "4px 0 0" }}>اختر الأداة المطلوبة وأدخل القيم لحساب النتيجة فوراً.</p>
        </div>
        <button type="button" className="btn-secondary" onClick={onClose}>إغلاق</button>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
        <button type="button" style={tabBtnStyle(calcTab === "dose")} onClick={() => setCalcTab("dose")}>جرعات الأدوية</button>
        <button type="button" style={tabBtnStyle(calcTab === "renal")} onClick={() => setCalcTab("renal")}>eGFR & CrCl</button>
        <button type="button" style={tabBtnStyle(calcTab === "anthro")} onClick={() => setCalcTab("anthro")}>BMI & BSA</button>
        <button type="button" style={tabBtnStyle(calcTab === "lytes")} onClick={() => setCalcTab("lytes")}>Corrected Na & AG</button>
        <button type="button" className={calcTab === "more" ? "btn-primary" : "btn-secondary"} style={{ padding: "7px 12px", fontSize: 12.5, borderRadius: 10 }} onClick={() => { setCalcTab("more"); setErrorMsg(""); }}>More Clinical</button>
      </div>

      {calcTab === "dose" && (
        <>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>اسم الدواء</label>
              <input
                type="text"
                dir="auto"
                style={boxStyle}
                value={drugName}
                onChange={(e) => { setDrugName(e.target.value); setResult(null); }}
                placeholder="مثال: Amoxicillin أو Paracetamol"
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>الوزن (kg)</label>
                <input
                  type="number"
                  step="any"
                  dir="ltr"
                  style={boxStyle}
                  value={weightKg}
                  onChange={(e) => { setWeightKg(e.target.value); setResult(null); }}
                  placeholder="15"
                />
              </div>

              <div>
                <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>الجرعة (mg/kg/day)</label>
                <input
                  type="number"
                  step="any"
                  dir="ltr"
                  style={boxStyle}
                  value={dosePerKgDay}
                  onChange={(e) => { setDosePerKgDay(e.target.value); setResult(null); }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>التركيز (mg)</label>
                <input
                  type="number"
                  step="any"
                  dir="ltr"
                  style={boxStyle}
                  value={strengthMg}
                  onChange={(e) => { setStrengthMg(e.target.value); setResult(null); }}
                />
              </div>

              <div>
                <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>لكل حجم (ml)</label>
                <input
                  type="number"
                  step="any"
                  dir="ltr"
                  style={boxStyle}
                  value={perMl}
                  onChange={(e) => { setPerMl(e.target.value); setResult(null); }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>عدد الجرعات/يوم</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  dir="ltr"
                  style={boxStyle}
                  value={dosesPerDay}
                  onChange={(e) => { setDosesPerDay(e.target.value); setResult(null); }}
                />
              </div>

              <div>
                <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>الحد الأقصى اليومي (mg)</label>
                <input
                  type="number"
                  step="any"
                  dir="ltr"
                  style={boxStyle}
                  value={maxDailyMg}
                  onChange={(e) => { setMaxDailyMg(e.target.value); setResult(null); }}
                  placeholder="اختياري"
                />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1, padding: "10px 14px", fontWeight: 700, borderRadius: 10 }}
                onClick={handleCalculate}
              >
                احسب
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: "10px 14px", borderRadius: 10 }}
                onClick={handleReset}
              >
                إعادة ضبط
              </button>
            </div>
          </div>

      {calcTab === "more" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ padding: 12, borderRadius: 12, background: "#f8faf9", border: "1px solid #e2e8f0" }}>
            <div style={{ fontWeight: 800, marginBottom: 8 }}>Corrected Calcium · MAP · QTc · Holliday-Segar · Osmolarity</div>
            <div className="panel-hint" style={{ lineHeight: 1.7 }}>
              • Corrected Ca (mg/dL) = Measured Ca + 0.8 × (4.0 − Albumin)<br/>
              • MAP (mmHg) = DBP + (SBP − DBP) / 3<br/>
              • QTc Bazett = QT / √RR (sec) · Fridericia = QT / ∛RR (sec)<br/>
              • Holliday-Segar IV: أول 10 kg × 100 ml/kg + ثاني 10 kg × 50 ml/kg + الباقي × 20 ml/kg/day<br/>
              • Osmolarity ≈ 2×Na + Glucose/18 + BUN/2.8
            </div>
          </div>
        </div>
      )}

          {errorMsg && (
            <div style={{ marginTop: 12, padding: 10, borderRadius: 10, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", fontSize: 13 }}>
              {errorMsg}
            </div>
          )}

          {result && (
            <div style={{ marginTop: 14, padding: 12, borderRadius: 12, background: "#f2fbf8", border: "1px solid #bfe7da" }}>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
                {result.drug ? `الدواء: ${result.drug} (${result.strMg} mg / ${result.volMl} ml)` : `التركيز: ${result.strMg} mg / ${result.volMl} ml`}
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "#176b55" }}>
                الجرعة الواحدة: {result.singleDoseMl.toFixed(2)} ml ({result.singleDoseMg.toFixed(1)} mg)
              </div>
              <div className="panel-hint" style={{ marginTop: 4 }}>
                الإجمالي اليومي: {result.totalDailyMl.toFixed(2)} ml ({result.totalDailyMg.toFixed(1)} mg/day ÷ {result.freq})
                {result.capped ? " — تم التقييد بالحد الأقصى اليومي" : ""}
              </div>
            </div>
          )}
        </>
      )}

      {calcTab === "renal" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>العمر (سنة)</label>
              <input type="number" dir="ltr" style={boxStyle} value={renalAge} onChange={(e) => setRenalAge(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>الجنس</label>
              <select style={boxStyle} value={renalSex} onChange={(e) => setRenalSex(e.target.value as "male" | "female")}>
                <option value="male">ذكر (Male)</option>
                <option value="female">أنثى (Female)</option>
              </select>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Serum Creatinine (mg/dL)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={renalScr} onChange={(e) => setRenalScr(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>الوزن لـ CrCl (kg)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={renalWeight} onChange={(e) => setRenalWeight(e.target.value)} />
            </div>
          </div>
          <div style={{ marginTop: 4, padding: 12, borderRadius: 12, background: "#f2fbf8", border: "1px solid #bfe7da" }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#176b55" }}>
              eGFR (CKD-EPI 2021): {egfrVal !== null ? `${egfrVal.toFixed(1)} mL/min/1.73m²` : "—"}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
              CrCl (Cockcroft-Gault): {crclVal !== null ? `${crclVal.toFixed(1)} mL/min` : "—"}
            </div>
          </div>
        </div>
      )}

      {calcTab === "anthro" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>الوزن (kg)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={anthroWeight} onChange={(e) => setAnthroWeight(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>الطول (cm)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={anthroHeight} onChange={(e) => setAnthroHeight(e.target.value)} />
            </div>
          </div>
          <div style={{ marginTop: 4, padding: 12, borderRadius: 12, background: "#f2fbf8", border: "1px solid #bfe7da" }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#176b55" }}>
              BMI: {bmiVal !== null ? `${bmiVal.toFixed(1)} kg/m²` : "—"}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
              BSA (Mosteller): {bsaVal !== null ? `${bsaVal.toFixed(2)} m²` : "—"}
            </div>
          </div>
        </div>
      )}

      {calcTab === "lytes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Na (mEq/L)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={naVal} onChange={(e) => setNaVal(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Glucose (mg/dL)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={glucoseVal} onChange={(e) => setGlucoseVal(e.target.value)} />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Cl (mEq/L)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={clVal} onChange={(e) => setClVal(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>HCO3 (mEq/L)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={hco3Val} onChange={(e) => setHco3Val(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Albumin (g/dL)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={albuminVal} onChange={(e) => setAlbuminVal(e.target.value)} />
            </div>
          </div>
          <div style={{ marginTop: 4, padding: 12, borderRadius: 12, background: "#f2fbf8", border: "1px solid #bfe7da" }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: "#176b55" }}>
              Corrected Na: {corrNaVal !== null ? `${corrNaVal.toFixed(1)} mEq/L` : "—"}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
              Anion Gap: {agVal !== null ? `${agVal.toFixed(1)} mEq/L` : "—"}{corrAgVal !== null ? ` (Corrected AG: ${corrAgVal.toFixed(1)})` : ""}
            </div>
          </div>
        </div>
      )}

      {calcTab === "more" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Calcium (mg/dL)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={caMgDl} onChange={(e) => setCaMgDl(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Albumin (g/dL)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={albMore} onChange={(e) => setAlbMore(e.target.value)} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>SBP (mmHg)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={sbpMmHg} onChange={(e) => setSbpMmHg(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>DBP (mmHg)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={dbpMmHg} onChange={(e) => setDbpMmHg(e.target.value)} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>QT (ms)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={qtMs} onChange={(e) => setQtMs(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Heart Rate (bpm)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={hrBpm} onChange={(e) => setHrBpm(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Weight for IV Fluids (kg)</label>
            <input type="number" step="any" dir="ltr" style={boxStyle} value={fluidWeightKg} onChange={(e) => setFluidWeightKg(e.target.value)} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Na (mEq/L)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={naMore} onChange={(e) => setNaMore(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Glucose (mg/dL)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={glucMore} onChange={(e) => setGlucMore(e.target.value)} />
            </div>
            <div>
              <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>BUN (mg/dL)</label>
              <input type="number" step="any" dir="ltr" style={boxStyle} value={bunMore} onChange={(e) => setBunMore(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="panel-hint" style={{ fontWeight: 700, color: "#0f172a" }}>Measured Osmolality (mOsm/kg - اختياري)</label>
            <input type="number" step="any" dir="ltr" style={boxStyle} value={measuredOsm} onChange={(e) => setMeasuredOsm(e.target.value)} placeholder="اختياري لحساب Osmolar Gap" />
          </div>

          <div style={{ marginTop: 4, padding: 12, borderRadius: 12, background: "#f2fbf8", border: "1px solid #bfe7da", lineHeight: 1.7 }}>
            <div style={{ fontWeight: 800, color: "#176b55", fontSize: 15 }}>
              Corrected Ca: {correctedCa !== null ? `${correctedCa.toFixed(2)} mg/dL` : "—"} · MAP: {mapVal !== null ? `${mapVal.toFixed(1)} mmHg` : "—"}
            </div>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginTop: 4 }}>
              QTc (Bazett): {qtcBazett !== null ? `${Math.round(qtcBazett)} ms` : "—"} · QTc (Fridericia): {qtcFridericia !== null ? `${Math.round(qtcFridericia)} ms` : "—"}
            </div>
            <div className="panel-hint" style={{ marginTop: 4 }}>
              Maintenance IV Fluids (Holliday-Segar): {dailyFluidMl !== null && hourlyFluidMl !== null ? `${Math.round(dailyFluidMl)} mL/day (${hourlyFluidMl.toFixed(1)} mL/hr)` : "—"}
            </div>
            <div className="panel-hint" style={{ marginTop: 4 }}>
              Calculated Osmolarity: {calcOsm !== null ? `${calcOsm.toFixed(1)} mOsm/L` : "—"}
              {osmGap !== null ? ` · Osmolar Gap: ${osmGap.toFixed(1)}` : ""}
            </div>
          </div>

          <button
            type="button"
            className="btn-secondary"
            style={{ padding: "10px 14px", borderRadius: 10 }}
            onClick={handleReset}
          >
            إعادة ضبط
          </button>
        </div>
      )}

      <div className="panel-hint" style={{ marginTop: 10 }}>
        • تحقق من الاستطباب الدقيق، الجرعة حسب العمر/الوزن أو التصفية الكلوية، وطريق الإعطاء.
      </div>
    </div>
  );
}

function AiStudyAssistant(props: any) {
  const [mode, setMode] = useState<"free" | "explain" | "generate" | "drug" | "plan">("free");
  const [specialty, setSpecialty] = useState<string>("General / Internship");
  const [promptText, setPromptText] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [outputText, setOutputText] = useState<string>("");

  const detectEnglish = (text: string): boolean => {
    const t = text.trim();
    if (!t) return false;
    const hasArabic = /[\u0600-\u06FF]/.test(t);
    const hasLatin = /[A-Za-z]/.test(t);
    if (/\b(in\s+english|english)\b/i.test(t) && hasLatin) return true;
    if (hasArabic) return false;
    return hasLatin;
  };

  const activeBtnStyle: React.CSSProperties = {
    background: "#176b55",
    color: "#ffffff",
    border: "1px solid #176b55",
    borderRadius: 10,
    padding: "8px 12px",
    fontWeight: 700,
    fontSize: 13,
    cursor: "pointer",
  };

  const inactiveBtnStyle: React.CSSProperties = {
    background: "#f1f5f9",
    color: "#0f172a",
    border: "1px solid #cbd5e1",
    borderRadius: 10,
    padding: "8px 12px",
    fontWeight: 600,
    fontSize: 13,
    cursor: "pointer",
  };

  const buildSystemInstruction = (
    currentMode: "free" | "explain" | "generate" | "drug" | "plan",
    spec: string,
    isEn: boolean
  ) => {
    const langRule = isEn
      ? "Respond clearly in English."
      : "أجب بوضوح ودقة باللغة العربية مع الإبقاء على المصطلحات الطبية الإنجليزية عند الحاجة.";
    const modeMap: Record<typeof currentMode, string> = {
      free: "Open medical assistant response: answer directly, accurately, and concisely.",
      explain: "Explain the concept clearly with pathophysiology/mechanism and practical clinical relevance.",
      generate: "Generate a focused clinical/study question with key points to verify.",
      drug: "Provide medication overview: indication, mechanism, dosing considerations, contraindications, and monitoring.",
      plan: "Provide a structured step-by-step evaluation and management/study plan.",
    };
    return [
      "You are a clinical & medical study assistant for MedQuest-Arabic.",
      "Specialty / level context: " + spec + ".",
      modeMap[currentMode],
      langRule,
    ].join(" ");
  };


  const callRealAi = async (
    currentMode: "free" | "explain" | "generate" | "drug" | "plan",
    spec: string,
    text: string
  ): Promise<string> => {
    const response = await fetch(resolveApiUrl("/api/ai"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: currentMode,
        specialty: spec,
        prompt: text.trim(),
        language: detectEnglish(text) ? "en" : "ar"
      }),
      signal: AbortSignal.timeout(65000)
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data?.error || "AI request failed.");
    }
    if (!data.answer) throw new Error("Empty AI response.");
    return data.answer;
  };

  const handleRun = async () => {
    const clean = promptText.trim();
    if (!clean) {
      setOutputText(
        detectEnglish(promptText)
          ? "Please enter a topic, question, or clinical prompt first."
          : "يرجى إدخال سؤال أو موضوع طبي أولاً."
      );
      return;
    }
    setLoading(true);
    setOutputText("");
    try {
      const answer = await callRealAi(mode, specialty, clean);
      setOutputText(answer);
    } catch (err: any) {
      const msg = err?.message || String(err);
      setOutputText(
        detectEnglish(clean)
          ? "AI request failed: " + msg
          : "تعذر الحصول على رد من الذكاء الاصطناعي: " + msg
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div data-testid="ai-study-assistant-section" style={{ marginTop: 16 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
        {(
          [
            ["free", "محادثة مفتوحة"],
            ["explain", "شرح"],
            ["generate", "توليد سؤال"],
            ["drug", "استفسار دوائي"],
            ["plan", "خطة"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setMode(key)}
            style={mode === key ? activeBtnStyle : inactiveBtnStyle}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ marginBottom: 10 }}>
        <input
          type="text"
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          placeholder="التخصص أو المستوى"
          style={{
            width: "100%",
            padding: "8px 12px",
            borderRadius: 10,
            border: "1px solid #cbd5e1",
            marginBottom: 8,
            boxSizing: "border-box",
          }}
        />
        <textarea
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          rows={4}
          placeholder="اكتب سؤالك أو الحالة أو الدواء..."
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: 12,
            border: "2px solid #eab308",
            boxSizing: "border-box",
          }}
        />
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
        <button
          type="button"
          onClick={handleRun}
          disabled={loading}
          style={{ ...activeBtnStyle, opacity: loading ? 0.7 : 1 }}
        >
          {loading ? "جاري التوليد..." : "تشغيل AI"}
        </button>
        <button
          type="button"
          onClick={() => {
            setPromptText("");
            setOutputText("");
          }}
          style={inactiveBtnStyle}
        >
          مسح النتيجة
        </button>
      </div>

      {outputText ? (
        <div
          style={{
            whiteSpace: "pre-wrap",
            background: "#f8fafc",
            border: "1px solid #cbd5e1",
            borderRadius: 12,
            padding: 14,
            color: "#0f172a",
            lineHeight: 1.6,
            direction: detectEnglish(outputText) ? "ltr" : "rtl",
            textAlign: detectEnglish(outputText) ? "left" : "right",
          }}
        >
          {outputText}
        </div>
      ) : null}
    </div>
  );
}

function Dashboard({
track,chooseTrack,progress,startPractice,openBank,questionsCountByTrack,trackTitleOverride}:{track:TrackId;chooseTrack:(id:TrackId)=>void;progress:Progress;startPractice:()=>void;openBank:()=>void;questionsCountByTrack?:Record<TrackId,number>;trackTitleOverride?:string}) {
  const [aiOpen, setAiOpen] = useState(false);
  const [medicationsOpen, setMedicationsOpen] = useState(false);
const [calculatorOpen, setCalculatorOpen] = useState(false);
  const answered=progress.answered[track].length;
  const correct=progress.correct[track].length;
  const counts=questionsCountByTrack??{internship:questionsByTrack.internship.length,specialty:questionsByTrack.specialty.length,"usmle-step1":questionsByTrack["usmle-step1"]?.length??0,"usmle-step2":questionsByTrack["usmle-step2"]?.length??0,mrcp:questionsByTrack.mrcp?.length??0,imle:questionsByTrack.imle?.length??0};
  const completion=Math.round(answered/Math.max(1,(counts[track] ?? 0))*100);
  const info={...trackInfo[track],...(trackTitleOverride?{name:trackTitleOverride}:{})};
  return <section aria-label="لوحة الدراسة">
    <div className="eyebrow">رفيقك في طريق التخصص</div>
    <h1 className="welcome">أهلاً بك، <span>طبيب المستقبل</span></h1>
    <p className="welcome-note">خطّة واضحة ومراجعة سريرية تناسب رحلتك، من هنا تبدأ.</p>
    <div className="hero-row">
      <div className="hero-card">
        <div className="hero-top"><span className="hero-label">مسارك الدراسي الآن</span><span className="hero-pill">دراسة مركّزة</span></div>
        <div><h2 className="hero-title">{info.name}</h2><p className="hero-desc" dir="ltr" style={{textAlign:'right'}}>{info.english} · {info.description}</p></div>
        <div className="hero-footer"><span className="hero-footnote"><BookOpen size={14}/> {(counts[track] ?? 0)} سؤالاً سريرياً</span><button className="btn-light" onClick={startPractice} data-testid="button-start-practice">ابدأ التدريب <ArrowLeft size={14}/></button>
      <button
        type="button"
        className={aiOpen ? "btn-primary" : "btn-secondary"}
        data-testid="button-ai-assistant"
        onClick={() => setAiOpen((v) => !v)}
        style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 700 }}
      >
        <Sparkles size={17} />
        <span>AI</span>
      </button></div>
    {aiOpen && <AiStudyAssistant trackName={info.name} onClose={() => setAiOpen(false)} />}
      </div>
      <div className="streak-card">
        <div className="streak-head"><span>إيقاعك هذا الأسبوع</span><span className="streak-symbol"><Zap size={16}/></span></div>
        <div><div className="streak-number">{progress.streak}<span style={{fontSize:16,marginRight:7}}>أيام</span></div><div className="streak-copy">{progress.streak?'أحسنت، استمر على هذا النسق':'ابدأ اليوم بجلسة قصيرة'}</div></div>
        <div className="streak-progress" aria-label={`${Math.min(progress.streak,7)} من 7 أيام`} dir="ltr">{Array.from({length:7},(_,i)=><span key={i} className={i<Math.min(progress.streak,7)?'done':''}/>)}</div>
      </div>
    </div>

    <div style={{ marginTop: 14, padding: 12, borderRadius: 14, background: "#f7faf8", border: "1px solid #dfe7e2" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 12.5, fontWeight: 700, color: "#1e293b" }}>أدوات سريعة للمراجعة والممارسة</span>
        <span style={{ fontSize: 11.5, color: "#64748b" }}>وصول مباشر</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 8 }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={openBank}
          data-testid="link-view-bank"
          style={{ justifyContent: "space-between", padding: "10px 12px", fontWeight: 700 }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <BookOpen size={15} />
            <span>تصفّح الأسئلة</span>
          </span>
          <ArrowLeft size={13} />
        </button>
        <button
          type="button"
          className={medicationsOpen ? "btn-primary" : "btn-secondary"}
          data-testid="button-medications-independent"
          onClick={() => { setMedicationsOpen((v) => !v); setCalculatorOpen(false); }}
          style={{ justifyContent: "space-between", padding: "10px 12px", fontWeight: 700 }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Pill size={15} />
            <span>Medications</span>
          </span>
          <span style={{ fontSize: 11.5 }}>{medicationsOpen ? "إخفاء" : medicationsData.adults.length + medicationsData.pediatrics.length}</span>
        </button>
        <button
          type="button"
          className={calculatorOpen ? "btn-primary" : "btn-secondary"}
          data-testid="button-dose-calculator-independent"
          onClick={() => { setCalculatorOpen((v) => !v); setMedicationsOpen(false); }}
          style={{ justifyContent: "space-between", padding: "10px 12px", fontWeight: 700 }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Zap size={15} />
            <span>الحاسبات الطبية</span>
          </span>
          <span style={{ fontSize: 11.5 }}>{calculatorOpen ? "إخفاء" : "الجرعات"}</span>
        </button>
      </div>
      {medicationsOpen && <MedicationsSection onClose={() => setMedicationsOpen(false)} />}
      {calculatorOpen && <DoseCalculatorSection onClose={() => setCalculatorOpen(false)} />}
    </div>

    <div className="section-head" style={{ marginTop: 18 }}><div><h2 className="section-title">اختر مسارك</h2><p className="section-sub">لكل امتحان بنك أسئلة وملخص دراسة مستقل.</p></div></div>
    <div className="track-grid" style={{ gap: 8 }}>
      {(Object.keys(trackInfo) as TrackId[]).map(id => {
        const qCount = counts[id] ?? 0;
        return (
          <button key={id} className={`track-card ${track===id?'selected':''}`} onClick={()=>chooseTrack(id)} data-testid={`track-${id}`} style={{ padding: "10px 12px" }}>
            <span className="track-icon">{id==='internship'?<HeartPulse size={18}/>:<GraduationCap size={18}/>}</span>
            <span className="track-info">
              <span className="track-name" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <span>{trackInfo[id].name}</span>
                {qCount === 0 && <span style={{ fontSize: 10.5, padding: "1px 6px", borderRadius: 999, background: "#eef2f6", color: "#475569", fontWeight: 600 }}>قريباً</span>}
              </span>
              <span className="track-desc" dir="ltr" style={{display:'block',textAlign:'right', fontSize: 11.5}}>{trackInfo[id].english}</span>
              <span className="track-meta" style={{ fontSize: 11 }}>{qCount} QUESTIONS · {progress.answered[id].length} REVIEWED</span>
            </span>
            <ArrowUpRight className="track-arrow" size={16}/>
          </button>
        );
      })}
    </div>

    <div className="below-grid">
      <div className="panel">
        <div className="blueprint-head"><div><h3 className="panel-title">ملخص الدراسة</h3><p className="panel-hint">توزيع مقترح لموضوعات المراجعة في هذا المسار</p></div><span className="blueprint-tag">Study blueprint</span></div>
        <div className="blueprint-list">{info.blueprint.map(item=><div className="blueprint-row" key={item.category}><span className="blueprint-name">{item.category}</span><div className="blueprint-bar"><div className="blueprint-fill" style={{width:`${item.share}%`}}/></div><span className="blueprint-value">{item.share}%</span></div>)}</div>
        <p className="panel-hint" style={{marginTop:15,lineHeight:1.7}}>لأغراض المراجعة التعليمية فقط؛ لا يمثّل مواصفة رسمية للامتحان.</p>
      </div>
      <div className="panel progress-panel">
        <div className="blueprint-head"><div><h3 className="panel-title">تقدّمك في هذا المسار</h3><p className="panel-hint">إجاباتك محفوظة على هذا الجهاز</p></div><Award size={18} color="#98754f"/></div>
        <div className="progress-number">{answered}<span style={{fontSize:14,color:'#87928a',fontWeight:500}}> / {(counts[track] ?? 0)}</span></div><div className="progress-caption">سؤال تمت مراجعته</div>
        <div className="progress-line"><i style={{width:`${completion}%`}}/></div><div className="progress-detail"><span>الإجابات الصحيحة</span><span>{correct} من {answered}</span></div>
      </div>
    </div>
  </section>;
}

function QuestionBank({track,chooseTrack,questions,total,difficulty,setDifficulty,category,setCategory,startPractice,onBackToDashboard}:{track:TrackId;chooseTrack:(id:TrackId)=>void;questions:Question[];total:number;difficulty:string;setDifficulty:(v:string)=>void;category:string;setCategory:(v:string)=>void;startPractice:()=>void;onBackToDashboard?:()=>void}) {
  return <section>
    <div className="page-heading"><div>{handleBackToDashboard &&<div style={{marginBottom:8}}><button type="button" className="btn-secondary" style={{padding:'6px 12px',fontSize:12.5,display:'inline-flex',alignItems:'center',gap:6}} onClick={onBackToDashboard} data-testid="button-bank-back"><ArrowRight size={14}/> رجوع للوحة الدراسة</button></div>}<div className="eyebrow">مراجعة على طريقتك</div><h1 className="page-title">بنك الأسئلة</h1><p className="page-description">أسئلة سريرية باللغة الإنجليزية، مع شرح يساعدك على تثبيت الفكرة.</p></div><button className="btn-primary" onClick={startPractice} data-testid="button-bank-practice">ابدأ التدريب <ArrowLeft size={14}/></button></div>
    <div className="filter-bar">
      <span className="filter-label"><ClipboardList size={15}/> تصفية الأسئلة</span>
      <div className="select-wrap"><select className="filter-select" aria-label="المسار" value={track} onChange={e=>chooseTrack(e.target.value as TrackId)} data-testid="select-track"><option value="internship">امتحان الامتياز</option><option value="specialty">التصنيفي الفلسطيني</option><option value="imle">الامتحان الطبي الإسرائيلي (IMLE)</option></select></div>
      <div className="select-wrap"><select className="filter-select" aria-label="مستوى الصعوبة" value={difficulty} onChange={e=>setDifficulty(e.target.value)} data-testid="select-difficulty"><option value="All">كل المستويات</option><option value="Basic">أساسي · Basic</option><option value="Intermediate">متوسط · Intermediate</option><option value="Advanced">متقدم · Advanced</option></select></div>
      <div className="select-wrap"><select className="filter-select" aria-label="الفئة" value={category} onChange={e=>setCategory(e.target.value)} data-testid="select-category"><option value="All">كل الفئات</option>{categoriesByTrack[track].map(c=><option key={c} value={c}>{c}</option>)}</select></div>
      <span className="result-count">{questions.length} من {total} سؤال</span>
    </div>
    <div className="question-list">{questions.length?questions.map((q,index)=><article className="question-row" key={q.id} data-testid={`question-row-${q.id}`}>
      <span className="q-index">{String(index+1).padStart(2,'0')}</span><div className="q-main"><p className="q-text">{q.question}</p><div className="q-meta"><span className="meta-chip">{q.specialty}</span><span className={`meta-chip level-${q.difficulty.toLowerCase()}`}>{difficultyArabic[q.difficulty]}</span><span className="meta-chip" dir="ltr">{q.difficulty}</span></div></div><CircleHelp size={16} color="#a9b0aa"/>
    </article>):<div className="empty-state"><strong>لا توجد أسئلة ضمن هذه التصفية</strong>جرّب اختيار فئة أو مستوى آخر.</div>}</div>
  </section>;
}

function Practice({track,chooseTrack,question,index,total,selectedAnswer,answerQuestion,nextQuestion,done,reset,progress,totalTrackQuestions}:{track:TrackId;chooseTrack:(id:TrackId)=>void;question:Question|undefined;index:number;total:number;selectedAnswer:number|null;answerQuestion:(n:number)=>void;nextQuestion:()=>void;done:boolean;reset:()=>void;progress:Progress;totalTrackQuestions?:number}) {
  const trackQuestions=questionsByTrack[track];
  const displayTotal=totalTrackQuestions??trackQuestions.length;
  const current=question;
  return <section>
    <div className="page-heading"><div><div className="eyebrow">تدريب تفاعلي</div><h1 className="page-title">سؤال واحد في كل مرة</h1><p className="page-description">اختر إجابة لترى التفسير السريري مباشرة.</p></div><div className="select-wrap"><select className="filter-select" aria-label="المسار التدريبي" value={track} onChange={e=>chooseTrack(e.target.value as TrackId)} data-testid="practice-select-track"><option value="internship">امتحان الامتياز</option><option value="specialty">التصنيفي الفلسطيني</option><option value="imle">الامتحان الطبي الإسرائيلي (IMLE)</option></select></div></div>
    <div className="practice-layout">
      <QuestionProtectionShield><div className="practice-card">
        {done?<div className="finish-card"><div className="finish-mark"><CheckCircle2 size={28}/></div><h2>أكملت هذه الجولة</h2><p>مراجعة رائعة. خذ لحظة لتثبيت ما تعلمته، ثم ابدأ من جديد متى شئت.</p><button className="btn-primary" style={{margin:'0 auto'}} onClick={reset} data-testid="button-restart-practice"><RotateCcw size={14}/> ابدأ جولة جديدة</button></div>:current&&<>
          <div className="practice-topline"><span className="question-counter">QUESTION {String(index+1).padStart(2,'0')} / {String(total).padStart(2,'0')}</span><span className={`meta-chip level-${current.difficulty.toLowerCase()}`}>{difficultyArabic[current.difficulty]} · {current.difficulty}</span></div>
          <div className="practice-progress"><i style={{width:`${((index+(selectedAnswer!==null?1:0))/total)*100}%`}}/></div>
          <div style={{display:'flex',gap:7,marginBottom:13}}><span className="meta-chip">{current.specialty}</span><span className="meta-chip" dir="ltr">{trackInfo[track].english}</span></div>
          <h2 className="practice-question">{current.question}</h2>
          <div className="options">{current.options.map((option,i)=>{
            const isCorrect=i===current.answer, isSelected=i===selectedAnswer;
            const state=selectedAnswer===null?'':isCorrect?' correct':isSelected?' incorrect':' reveal';
            return <button key={option} className={`option${state}`} onClick={()=>answerQuestion(i)} disabled={selectedAnswer!==null} data-testid={`option-${i}`}><span className="option-key">{optionLetters[i]}</span><span>{option}</span>{selectedAnswer!==null&&isCorrect&&<Check size={16} style={{marginLeft:'auto'}}/>}{selectedAnswer!==null&&isSelected&&!isCorrect&&<X size={16} style={{marginLeft:'auto'}}/>}</button>;
          })}</div>
          {selectedAnswer!==null&&<div className={`feedback ${selectedAnswer===current.answer?'':'wrong'}`} role="status" data-testid="answer-feedback">
            <div className="feedback-head">{selectedAnswer===current.answer?<CheckCircle2 size={17}/>:<CircleHelp size={17}/>} {selectedAnswer===current.answer?'إجابة صحيحة — أحسنت':'ليست الإجابة الصحيحة، وهذه فرصة للتعلّم'}</div>
            <div className="feedback-answer">Correct answer: {optionLetters[current.answer]}. {current.options[current.answer]}</div>
            <p className="feedback-copy">{current.explanation}</p><div className="feedback-label"><Sparkles size={13}/> التفسير السريري</div>
          </div>}
          <div className="practice-actions"><button className="text-button" onClick={reset} data-testid="button-restart"><RotateCcw size={13}/> إعادة من البداية</button>{selectedAnswer!==null&&<button className="btn-primary" onClick={nextQuestion} data-testid="button-next-question">{index===total-1?'إنهاء الجولة':'السؤال التالي'} <ArrowLeft size={14}/></button>}</div>
        </>}
      </div></QuestionProtectionShield>
      <aside className="practice-aside">
        <div className="aside-card"><h3 className="aside-title">مسارك الحالي</h3><div className="aside-track">{trackInfo[track].name}<br/><span dir="ltr" style={{display:'block',textAlign:'right',fontSize:10,marginTop:3}}>{trackInfo[track].english}</span></div><div className="aside-stat"><span>عدد الأسئلة</span><strong>{displayTotal}</strong></div><div className="aside-stat"><span>تمت مراجعتها</span><strong>{progress.answered[track].length}</strong></div></div>
        <div className="aside-card"><h3 className="aside-title" style={{display:'flex',alignItems:'center',gap:7}}><Activity size={15}/> تذكير</h3><p className="aside-note">اقرأ الحالة كاملة، ثم فكّر في الخطوة الأهم قبل اختيار الإجابة. التفسير يظهر فوراً بعد الاختيار.</p></div>
        <div className="aside-card"><h3 className="aside-title" style={{display:'flex',alignItems:'center',gap:7}}><Clock3 size={15}/> نمط المراجعة</h3><p className="aside-note">لا يوجد مؤقّت. خذ وقتك لفهم المنطق السريري وراء كل إجابة.</p></div>
      </aside>
    </div>
  </section>;
}


type DoctorAccessStatus = "not_requested" | "pending" | "approved" | "rejected";
type DoctorAccessRecord = {
  id?: string;
  status: DoctorAccessStatus;
  reviewNote?: string | null;
  email?: string;
  fullName?: string | null;
};

function DoctorAccess() {
  // __TEMP_AUTH_BYPASS__
  const isLoaded = true;
  const isSignedIn = true;
  const getToken = async () => null;
  const signOut = async () => {};
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, number>>({});
  const [accessState, setAccessState] = useState<{
    loading: boolean;
    submitting: boolean;
    record: DoctorAccessRecord | null;
    error: string | null;
  }>({ loading: true, submitting: false, record: null, error: null });

  const loadAccessStatus = async () => {
    setAccessState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const token = await getToken();
      const res = await fetch(resolveApiUrl("/api/doctor-access/me"), {
        headers: token ? { Authorization: "Bearer " + token } : {},
      });
      const data = await parseApiJson<DoctorAccessRecord>(res, "تعذر التحقق من حالة الاعتماد.");
      setAccessState({ loading: false, submitting: false, record: data, error: null });
    } catch (err) {
      setAccessState({
        loading: false,
        submitting: false,
        record: null,
        error: err instanceof Error ? err.message : "تعذر التحقق من حالة الاعتماد.",
      });
    }
  };

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setAccessState({ loading: false, submitting: false, record: null, error: null });
      return;
    }
    setAccessState({ loading: false, submitting: false, record: { status: "approved" }, error: null });
  }, [isLoaded, isSignedIn]);

  const submitAccessRequest = async () => {
    setAccessState((prev) => ({ ...prev, submitting: true, error: null }));
    try {
      const token = await getToken();
      const res = await fetch(resolveApiUrl("/api/doctor-access/request"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: "Bearer " + token } : {}),
        },
      });
      const data = await parseApiJson<DoctorAccessRecord>(res, "تعذر إرسال طلب الاعتماد.");
      setAccessState({
        loading: false,
        submitting: false,
        record: data as DoctorAccessRecord,
        error: null,
      });
    } catch (err) {
      setAccessState((prev) => ({
        ...prev,
        submitting: false,
        error: err instanceof Error ? err.message : "تعذر إرسال طلب الاعتماد.",
      }));
    }
  };

  const [waited, setWaited] = useState(false);
  useEffect(() => { const t = setTimeout(() => setWaited(true), 2500); return () => clearTimeout(t); }, []);
  if (!isLoaded && !waited) {
    return <div className="empty-state">جاري التحقق من الحساب...</div>;
  }

  if (!isSignedIn) {
    return <section className="page-heading auth-page" dir="rtl">
      <div style={{display:"flex",alignItems:"center",gap:8,fontSize:18,color:"#285347"}}><Stethoscope size={20}/><span>🩺</span><span>💊</span><span>📋</span></div>
      <p className="page-description">جرّب أسئلة مجانية فوراً قبل تسجيل الدخول، أو سجّل الدخول لفتح كامل بنك الأسئلة وحفظ تقدّمك.</p>
      <div className="panel" style={{ maxWidth: 680, width: "100%", marginBottom: 20, textAlign: "right" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
          <strong>أسئلة تجريبية مجانية</strong>
          <span className="hero-pill">معاينة مجانية</span>
        </div>
        {specialtyQuestions.slice(0, 4).map((q, idx) => {
          const picked = previewAnswers[q.id];
          const answered = picked !== undefined;
          const isCorrect = picked === q.answer;
          return (
            <div key={q.id} style={{ padding: "14px 0", borderTop: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 12, color: "#0d9488", fontWeight: 700, marginBottom: 4 }}>
                
              </div>
              <p dir="ltr" style={{ fontWeight: 700, margin: "0 0 10px", textAlign: "left" }}>{idx + 1}. {q.question}</p>
              <div dir="ltr" style={{ display: "grid", gap: 6 }}>
                {q.options.map((opt, i) => {
                  const isPicked = picked === i;
                  const isRightOption = i === q.answer;
                  const bg = !answered ? "#f8fafc" : isRightOption ? "#ecfdf5" : isPicked ? "#fef2f2" : "#f8fafc";
                  const border = !answered ? "1px solid #cbd5e1" : isRightOption ? "1px solid #10b981" : isPicked ? "1px solid #ef4444" : "1px solid #e2e8f0";
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setPreviewAnswers((prev) => ({ ...prev, [q.id]: i }))}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 12px",
                        borderRadius: 8,
                        background: bg,
                        border,
                        cursor: "pointer",
                        fontSize: 14,
                      }}
                    >
                      <strong>{optionLetters[i]}.</strong>
                      <span style={{ flex: 1 }}>{opt}</span>
                      {answered && isRightOption && <span>✓</span>}
                      {answered && isPicked && !isRightOption && <span>✕</span>}
                    </button>
                  );
                })}
              </div>
              {answered && (
                <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: isCorrect ? "#f0fdf4" : "#fffbeb", border: isCorrect ? "1px solid #86efac" : "1px solid #fde68a" }}>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                    {isCorrect ? "إجابة صحيحة!" : `إجابتك غير صحيحة — الإجابة الصحيحة هي ${optionLetters[q.answer]}`}
                  </div>
                  <p className="panel-hint" style={{ margin: 0, lineHeight: 1.7 }}>{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <SignIn withSignUp={true} appearance={{ elements: { socialButtonsIconButton: { display: "none" }, socialButtonsBlockButton: { display: "none" }, dividerRow: { display: "none" } } }} />
    </section>;
  }

  if (accessState.loading) {
    return <div className="empty-state">جاري التحقق من حالة اعتماد الطبيب...</div>;
  }

  const status = accessState.record?.status ?? "not_requested";
  if (status === "approved") {
    return <AppHome />;
  }

  return <section className="page-heading auth-page" dir="rtl">
    <h1 className="page-title">اعتماد حساب الطبيب</h1>
    <p className="page-description">
      {status === "pending" && "طلب اعتمادك قيد المراجعة حاليًا من قِبل الإدارة."}
      {status === "rejected" && "تم رفض طلب الاعتماد السابق. يمكنك مراجعة الملاحظة وإعادة التقديم."}
      {status === "not_requested" && "حسابك مسجّل، ويتطلب تقديم طلب اعتماد للوصول إلى بنك الأسئلة والمسارات."}
    </p>
    {accessState.record?.reviewNote && (
      <div className="empty-state">
        <strong>ملاحظة المراجعة</strong>
        {accessState.record.reviewNote}
      </div>
    )}
    {accessState.error && (
      <div className="empty-state">
        <strong>تنبيه</strong>
        {accessState.error}
      </div>
    )}
    <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "16px" }}>
      {(status === "not_requested" || status === "rejected") && (
        <button
          type="button"
          className="btn-primary"
          disabled={accessState.submitting}
          onClick={() => void submitAccessRequest()}
        >
          {accessState.submitting
            ? "جاري الإرسال..."
            : status === "rejected"
              ? "إعادة تقديم طلب الاعتماد"
              : "تقديم طلب اعتماد"}
        </button>
      )}
      <button
        type="button"
        className="btn-secondary"
        onClick={() => void loadAccessStatus()}
      >
        تحديث الحالة
      </button>
      <button
        type="button"
        className="btn-secondary"
        onClick={() => void signOut()}
      >
        تسجيل الخروج
      </button>
    </div>
  </section>;
}

function AdminAccess() {
  // __TEMP_AUTH_BYPASS__
  const isLoaded = true;
  const isSignedIn = true;
  const getToken = async () => null;
  const signOut = async () => {};
  
  const [signInStalled, setSignInStalled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSignInStalled(true), 2500);
    return () => clearTimeout(t);
  }, []);

  const [adminState, setAdminState] = useState<{
    loading: boolean;
    authorized: boolean;
    error: string | null;
  }>({ loading: true, authorized: false, error: null });

  useEffect(() => {
    let active = true;
    const checkAdmin = async () => {
      if (!isLoaded) return;
      if (!isSignedIn) {
        if (active) setAdminState({ loading: false, authorized: false, error: null });
        return;
      }
      if (active) setAdminState({ loading: false, authorized: true, error: null });
    };
    void checkAdmin();
    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, getToken]);

  const [adminWaited, setAdminWaited] = useState(false);
  useEffect(() => { const t = setTimeout(() => setAdminWaited(true), 2500); return () => clearTimeout(t); }, []);
  if (!isLoaded && !adminWaited) return <div className="empty-state">جاري التحقق من الحساب...</div>;

  if (!isSignedIn) {
    return <section className="page-heading auth-page">
      <h1 className="page-title">دخول المشرفين</h1>
      <p className="page-description">سجّل الدخول بحساب المشرف للمتابعة.</p>
      <>
        <SignIn appearance={{ elements: { socialButtonsIconButton: { display: "none" }, socialButtonsBlockButton: { display: "none" }, dividerRow: { display: "none" } } }} />
        {signInStalled && (
          <div className="panel" style={{ maxWidth: 420, width: "100%", marginTop: 14, textAlign: "center" }}>
            <p className="panel-hint" style={{ marginBottom: 10 }}>
              تأخر تحميل نموذج دخول المشرفين. جرّب التحديث أو تحقق من إعدادات Clerk:
            </p>
            <button
              type="button"
              className="btn-secondary"
              style={{ width: "100%", justifyContent: "center" }}
              onClick={() => window.location.reload()}
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        )}
      </>
    </section>;
  }

  const adminQuestions = useMemo(() => [...internshipQuestions, ...specialtyQuestions], []);
  if (adminState.loading) {
    return <div className="empty-state">جاري التحقق من صلاحيات المشرف...</div>;
  }

  if (adminState.error) {
    return <div className="empty-state">
      <strong>تعذر التحقق</strong>
      {adminState.error}
    </div>;
  }

  // __TEMP_AUTH_BYPASS__: skipped adminState.authorized block

  return <Admin questions={adminQuestions} />;
}

function PortalsFooterBar() {
  const [location, setLocation] = useLocation();
  const isAdminPage = location.startsWith("/admin");
  const btnStyle: React.CSSProperties = {
    flex: 1,
    padding: "9px 12px",
    borderRadius: 10,
    fontSize: 13,
    fontWeight: 700,
    cursor: "pointer",
  };
  return (
    <nav
      aria-label="تبديل البوابات"
      dir="rtl"
      style={{
        position: "sticky",
        bottom: 0,
        zIndex: 30,
        display: "flex",
        gap: 10,
        padding: "10px 14px",
        borderTop: "1px solid rgba(148, 163, 184, 0.25)",
        background: "rgba(255, 255, 255, 0.96)",
      }}
    >
      <button
        type="button"
        onClick={() => setLocation("/")}
        style={{
          ...btnStyle,
          border: !isAdminPage ? "1px solid #0f766e" : "1px solid rgba(148, 163, 184, 0.35)",
          background: !isAdminPage ? "#0f766e" : "transparent",
          color: !isAdminPage ? "#ffffff" : "#334155",
        }}
      >
        بوابة الأطباء
      </button>
      <button
        type="button"
        onClick={() => setLocation("/admin")}
        style={{
          ...btnStyle,
          flex: "0 0 auto",
          padding: "8px 12px",
          fontSize: 12,
          opacity: isAdminPage ? 1 : 0.85,
          border: isAdminPage ? "1px solid #0f766e" : "1px solid rgba(148, 163, 184, 0.35)",
          background: isAdminPage ? "#0f766e" : "transparent",
          color: isAdminPage ? "#ffffff" : "#334155",
        }}
      >
        بوابة المشرفين
      </button>
    </nav>
  );
}

function Router() {
  return (
    <ErrorBoundary>
      <>
        <Switch>
          <Route path="/" component={DoctorAccess} />
          <Route path="/admin" component={AdminAccess} />
          <Route component={NotFound} />
        </Switch>
        <PortalsFooterBar />
      </>
    </ErrorBoundary>
  );
}

function App() {
  // __TEMP_AUTH_BYPASS__: render app directly without ClerkProvider
  return <Router />;
}

export default App;
