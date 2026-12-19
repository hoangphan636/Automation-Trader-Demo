export type StepStatus = 'passed' | 'failed' | 'skipped';
export type TestStatus = 'passed' | 'failed' | 'timedOut' | 'skipped' | 'interrupted';

export interface StepData {
  index: number;
  title: string;
  keyword: string;
  text: string;
  duration: number;
  offset: number;
  status: StepStatus;
  depth: number;
  slow: boolean;
  error?: string;
  shots: number[];
}

export interface ScreenshotEvidence {
  name: string;
  stepLabel: string;
  status: 'passed' | 'failed';
  src: string;
  stepIndex: number | null;
  stepTitle: string;
  width: number;
  height: number;
  bytes: number;
}

export interface TextAttachment {
  name: string;
  content: string;
}

export interface AttemptSummary {
  retry: number;
  status: TestStatus;
  duration: number;
}

export interface TestData {
  id: string;
  name: string;
  feature: string;
  project: string;
  file: string;
  status: TestStatus;
  flaky: boolean;
  retries: number;
  attempts: AttemptSummary[];
  duration: number;
  startTime: Date;
  endTime: Date;
  tags: string[];
  annotations: { type: string; description: string }[];
  errorCategory: string;
  workerIndex: number;
  steps: StepData[];
  errors: string[];
  screenshots: ScreenshotEvidence[];
  videos: string[];
  traces: string[];
  textAttachments: TextAttachment[];
}

export interface ScreenshotMeta {
  attachmentName: string;
  stepIndex: number;
  stepTitle: string;
  stepStatus: string;
}

// Annotation that the AfterStep hook writes and the reporter reads to bind a screenshot to its step.
export const STEP_SCREENSHOT_ANNOTATION = 'step-screenshot';

const KEYWORD_RE = /^(Given|When|Then|And|But)\s+([\s\S]+)$/;
const ANSI_RE = /\u001b\[[0-9;]*[A-Za-z]/g;
const SECRET_KV_RE = /((?:password|passwd|pwd|secret|token|api[_-]?key|authorization)["']?\s*[:=]\s*["']?(?:Bearer\s+)?)([^\s"',;]+)/gi;
const BEARER_RE = /(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi;
export const MAX_TEXT_LENGTH = 20000;

export function stripAnsi(value: string): string {
  return value.replace(ANSI_RE, '');
}

export function maskSecrets(value: string): string {
  return value.replace(SECRET_KV_RE, '$1****').replace(BEARER_RE, '$1****');
}

export function sanitizeText(value: string, max = MAX_TEXT_LENGTH): string {
  const clean = maskSecrets(stripAnsi(value));
  return clean.length > max ? `${clean.slice(0, max)}\n... [truncated ${clean.length - max} chars]` : clean;
}

export function splitKeyword(title: string): { keyword: string; text: string } {
  const match = KEYWORD_RE.exec(title);
  return match ? { keyword: match[1], text: match[2] } : { keyword: '', text: title };
}

export function maskUrlCredentials(url: string): string {
  return url.replace(/\/\/[^/@\s]+@/, '//****@');
}

export function readPngSize(buffer: Buffer | undefined): { width: number; height: number } {
  if (!buffer || buffer.length < 24 || buffer.readUInt32BE(0) !== 0x89504e47) return { width: 0, height: 0 };
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

export function serializeForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Attaches each screenshot to the BDD step it was captured for. Screenshots sharing a stepIndex
 * go to one step; the unnamed Playwright failure snapshot goes to the failed step.
 */
export function bindScreenshots(steps: StepData[], shots: ScreenshotEvidence[]): void {
  const claimed = new Set<number>();
  const byIndex = new Map<number, number[]>();
  shots.forEach((shot, i) => {
    if (shot.stepIndex === null) return;
    byIndex.set(shot.stepIndex, [...(byIndex.get(shot.stepIndex) || []), i]);
  });
  for (const stepIndex of [...byIndex.keys()].sort((a, b) => a - b)) {
    const group = byIndex.get(stepIndex)!;
    const title = shots[group[0]].stepTitle;
    const target = steps.find((s) => s.keyword && !claimed.has(s.index) && (s.text === title || s.title === title));
    if (!target) continue;
    claimed.add(target.index);
    target.shots.push(...group);
  }
  shots.forEach((shot, i) => {
    if (shot.stepIndex !== null || shot.status !== 'failed') return;
    const failed = [...steps].reverse().find((s) => s.status === 'failed' && s.keyword) || steps.find((s) => s.status === 'failed');
    if (failed && failed.shots.length === 0) failed.shots.push(i);
  });
}

export function firstErrorLine(errors: string[]): string {
  const line = (errors[0] || '').split('\n').find((l) => l.trim()) || '';
  return line.replace(/\d+/g, 'N').slice(0, 120);
}

export interface ResultSummary {
  total: number;
  passed: number;
  flaky: number;
  failed: number;
  skipped: number;
}

// Single definition of the result counts; the report page and extent-summary.json both read it.
export function summarize(tests: TestData[]): ResultSummary {
  const count = (match: (t: TestData) => boolean) => tests.filter(match).length;
  return {
    total: tests.length,
    passed: count((t) => t.status === 'passed' && !t.flaky),
    flaky: count((t) => t.flaky),
    failed: count((t) => t.status === 'failed' || t.status === 'timedOut'),
    skipped: count((t) => t.status === 'skipped' || t.status === 'interrupted'),
  };
}
