import { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult, TestStep } from '@playwright/test/reporter';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { renderExtentHtml } from './extent-html-template';
import {
  STEP_SCREENSHOT_ANNOTATION, ScreenshotEvidence, ScreenshotMeta, StepData, TestData, TestStatus,
  bindScreenshots, firstErrorLine, maskSecrets, maskUrlCredentials, readPngSize, sanitizeText, splitKeyword, summarize,
} from './extent-model';

export type { TestData } from './extent-model';

interface ExtentReportOptions {
  outputFile?: string;
  reportTitle?: string;
  projectName?: string;
  author?: string;
  systemInfo?: Record<string, string>;
  slowStepMs?: number;
  copyTraces?: boolean;
}

interface ImageSource {
  path?: string;
  body?: Buffer;
}

const HIDDEN_ANNOTATIONS = new Set([STEP_SCREENSHOT_ANNOTATION, 'screenshot-warning', 'ERROR_CATEGORY']);
const MAX_INLINE_ATTACHMENT_BYTES = 20000;

export default class ExtentHtmlReporter implements Reporter {
  private outputFile: string;
  private reportTitle: string;
  private projectName: string;
  private author: string;
  private systemInfo: Record<string, string>;
  private slowStepMs: number;
  private copyTraces: boolean;
  private tests = new Map<string, TestData>();
  private imageSources = new WeakMap<ScreenshotEvidence, ImageSource>();
  private globalErrors: string[] = [];
  private runMeta: Record<string, string> = {};
  private suiteStartTime: Date = new Date();

  constructor(options: ExtentReportOptions = {}) {
    this.outputFile = options.outputFile || path.join(process.cwd(), 'playwright-report', 'extent-report.html');
    this.reportTitle = options.reportTitle || 'Automation Extent Report';
    this.projectName = options.projectName || 'Test Project';
    this.author = options.author || 'QA Automation Team';
    this.systemInfo = options.systemInfo || {};
    const envSlow = Number.parseInt(process.env.REPORT_SLOW_STEP_MS || '', 10);
    this.slowStepMs = options.slowStepMs ?? (Number.isFinite(envSlow) && envSlow > 0 ? envSlow : 10000);
    this.copyTraces = options.copyTraces ?? true;
  }

  onBegin(config: FullConfig, _suite: Suite): void {
    this.suiteStartTime = new Date();
    this.tests.clear();
    this.globalErrors = [];
    this.runMeta = this.buildRunMeta(config);
  }

  onError(error: { message?: string; stack?: string }): void {
    this.globalErrors.push(sanitizeText(error.stack || error.message || String(error), 4000));
  }

  private buildRunMeta(config: FullConfig): Record<string, string> {
    const baseURL = config.projects?.[0]?.use?.baseURL;
    const meta: Record<string, string> = {
      'OS': `${process.platform} ${process.arch}`,
      'Node Version': process.version,
      'Playwright': config.version || '',
      'Framework': 'Playwright Test + playwright-bdd',
      'Environment': process.env.TEST_ENV || process.env.NODE_ENV || 'default',
      'Base URL': baseURL ? maskUrlCredentials(baseURL) : '',
      'Projects': (config.projects || []).map((p) => p.name).join(', '),
      'Workers': String(config.workers ?? ''),
      'CI': process.env.CI ? 'yes' : 'no',
      'Slow step threshold': `${this.slowStepMs} ms`,
      'Step screenshots': process.env.STEP_SCREENSHOT_MODE || 'every-step (default)',
      'Project': this.projectName,
      'Author': this.author,
    };
    const git = this.readGit();
    if (git) meta['Git'] = git;
    for (const [key, value] of Object.entries(this.systemInfo)) meta[key] = value;
    for (const key of Object.keys(meta)) meta[key] = maskSecrets(`${key}=${meta[key]}`).slice(key.length + 1);
    return Object.fromEntries(Object.entries(meta).filter(([, v]) => v !== ''));
  }

  private readGit(): string {
    try {
      const run = (args: string[]) => execFileSync('git', args, { timeout: 2000, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
      return `${run(['rev-parse', '--abbrev-ref', 'HEAD'])} @ ${run(['rev-parse', '--short', 'HEAD'])}`;
    } catch {
      return '';
    }
  }

  private parseScreenshotMeta(test: TestCase, result: TestResult): Map<string, ScreenshotMeta> {
    const metaMap = new Map<string, ScreenshotMeta>();
    for (const ann of [...(test.annotations || []), ...(result.annotations || [])]) {
      if (ann.type !== STEP_SCREENSHOT_ANNOTATION || !ann.description) continue;
      try {
        const parsed = JSON.parse(ann.description) as Partial<ScreenshotMeta>;
        if (parsed.attachmentName && parsed.stepTitle) {
          metaMap.set(parsed.attachmentName, {
            attachmentName: parsed.attachmentName,
            stepIndex: Number(parsed.stepIndex) || 1,
            stepTitle: String(parsed.stepTitle),
            stepStatus: String(parsed.stepStatus || 'passed'),
          });
        }
      } catch {
        // Malformed annotation entries are ignored.
      }
    }
    return metaMap;
  }

  private collectSteps(raw: TestStep[], testStart: number, out: StepData[] = [], depth = 0): StepData[] {
    for (const step of raw || []) {
      if (step.category === 'test.step' || step.category === 'hook') {
        const { keyword, text } = splitKeyword(step.title);
        const error = step.error ? sanitizeText(step.error.stack || step.error.message || String(step.error)) : undefined;
        out.push({
          index: out.length,
          title: step.title,
          keyword,
          text,
          duration: step.duration,
          offset: Math.max(0, step.startTime.getTime() - testStart),
          status: error ? 'failed' : 'passed',
          depth,
          slow: Boolean(keyword) && step.duration >= this.slowStepMs,
          error,
          shots: [],
        });
      }
      if (step.steps?.length) this.collectSteps(step.steps, testStart, out, depth + 1);
    }
    return out;
  }

  private buildScreenshots(result: TestResult, metaMap: Map<string, ScreenshotMeta>): ScreenshotEvidence[] {
    const shots: ScreenshotEvidence[] = [];
    for (const attachment of result.attachments) {
      if (!attachment.contentType.startsWith('image/')) continue;
      if (!attachment.body && !(attachment.path && fs.existsSync(attachment.path))) continue;
      const meta = metaMap.get(attachment.name);
      const failed = meta ? meta.stepStatus === 'failed' : attachment.name.startsWith('FAILED_') || attachment.name === 'screenshot';
      const stepLabel = meta
        ? `Step ${meta.stepIndex}: ${meta.stepTitle}`
        : attachment.name === 'screenshot' ? 'Failure snapshot' : attachment.name;
      const source: ImageSource = { path: attachment.path, body: attachment.body };
      const header = source.body || (source.path ? this.readHeader(source.path) : undefined);
      const { width, height } = readPngSize(header);
      const shot: ScreenshotEvidence = {
        name: attachment.name,
        stepLabel,
        status: failed ? 'failed' : 'passed',
        src: '',
        stepIndex: meta ? meta.stepIndex : null,
        stepTitle: meta ? meta.stepTitle : '',
        width,
        height,
        bytes: source.body ? source.body.length : this.fileSize(source.path),
      };
      this.imageSources.set(shot, source);
      shots.push(shot);
    }
    return shots;
  }

  private readHeader(file: string): Buffer | undefined {
    try {
      const fd = fs.openSync(file, 'r');
      try {
        const buf = Buffer.alloc(24);
        fs.readSync(fd, buf, 0, 24, 0);
        return buf;
      } finally {
        fs.closeSync(fd);
      }
    } catch {
      return undefined;
    }
  }

  private fileSize(file?: string): number {
    try {
      return file ? fs.statSync(file).size : 0;
    } catch {
      return 0;
    }
  }

  private collectOtherAttachments(result: TestResult) {
    const videos: string[] = [];
    const traces: string[] = [];
    const textAttachments: { name: string; content: string }[] = [];
    for (const attachment of result.attachments) {
      const type = attachment.contentType;
      if (type.startsWith('image/')) continue;
      if (type.includes('video') || attachment.name.endsWith('.webm')) {
        if (attachment.path) videos.push(attachment.path);
      } else if (type.includes('zip') || attachment.name.includes('trace')) {
        if (attachment.path) traces.push(attachment.path);
      } else if (type.startsWith('text/') || type === 'application/json') {
        const raw = attachment.body ? attachment.body.toString('utf-8')
          : attachment.path && this.fileSize(attachment.path) <= MAX_INLINE_ATTACHMENT_BYTES ? fs.readFileSync(attachment.path, 'utf-8') : '';
        if (raw) textAttachments.push({ name: attachment.name, content: sanitizeText(raw, MAX_INLINE_ATTACHMENT_BYTES) });
      }
    }
    return { videos, traces, textAttachments };
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    if ((result.status === 'failed' || result.status === 'timedOut') && result.status !== test.expectedStatus) {
      const location = `${test.location.file}:${test.location.line}`;
      console.error(`[TEST FAILURE] ${test.titlePath().filter(Boolean).join(' > ')}\n  ${location} | ${result.status} | retry #${result.retry}`);
    }

    const key = test.id || test.titlePath().join(' > ');
    const previous = this.tests.get(key);
    const startTime = result.startTime || new Date();
    const annotations = [...(test.annotations || []), ...(result.annotations || [])];
    const category = [...annotations].reverse().find((a) => a.type === 'ERROR_CATEGORY');

    const screenshots = this.buildScreenshots(result, this.parseScreenshotMeta(test, result));
    const steps = this.collectSteps(result.steps || [], startTime.getTime());
    bindScreenshots(steps, screenshots);

    const errors = [result.error, ...result.errors]
      .filter((e): e is NonNullable<typeof e> => Boolean(e))
      .map((e) => sanitizeText(e.stack || e.message || String(e)))
      .filter((text, i, all) => all.indexOf(text) === i);

    const seen = new Set<string>();
    const shownAnnotations = annotations
      .filter((a) => !HIDDEN_ANNOTATIONS.has(a.type))
      .map((a) => ({ type: a.type, description: maskSecrets(a.description || '') }))
      .filter((a) => !seen.has(`${a.type}|${a.description}`) && seen.add(`${a.type}|${a.description}`));

    this.tests.set(key, {
      id: previous?.id ?? `t${this.tests.size + 1}`,
      name: test.title,
      feature: test.parent?.title || path.basename(test.location.file),
      project: (typeof test.parent?.project === 'function' && test.parent.project()?.name) || '',
      file: path.relative(process.cwd(), test.location.file).replace(/\\/g, '/'),
      status: result.status as TestStatus,
      flaky: typeof test.outcome === 'function' && test.outcome() === 'flaky',
      retries: result.retry,
      attempts: [...(previous?.attempts || []), { retry: result.retry, status: result.status as TestStatus, duration: result.duration }],
      duration: result.duration,
      startTime,
      endTime: new Date(startTime.getTime() + result.duration),
      tags: test.tags || [],
      annotations: shownAnnotations,
      errorCategory: category?.description || (errors.length ? firstErrorLine(errors) : ''),
      workerIndex: result.workerIndex,
      steps,
      errors,
      screenshots,
      ...this.collectOtherAttachments(result),
    });
  }

  async onEnd(_result: FullResult): Promise<void> {
    const endTime = new Date();
    const tests = [...this.tests.values()];
    this.writeEvidenceFiles(tests);

    const html = renderExtentHtml({
      reportTitle: this.reportTitle,
      projectName: this.projectName,
      author: this.author,
      generatedAt: endTime.toISOString(),
      startTime: this.suiteStartTime,
      endTime,
      totalDuration: endTime.getTime() - this.suiteStartTime.getTime(),
      slowStepMs: this.slowStepMs,
      tests,
      summary: summarize(tests),
      globalErrors: this.globalErrors,
      meta: this.runMeta,
    });

    this.writeAtomic(this.outputFile, html);
    this.writeAtomic(path.join(path.dirname(this.outputFile), 'extent-summary.json'), JSON.stringify(this.buildSummary(tests, endTime), null, 2));
    const stepCount = tests.reduce((n, t) => n + t.steps.filter((s) => s.keyword).length, 0);
    const shotCount = tests.reduce((n, t) => n + t.screenshots.length, 0);
    console.log(`[ExtentReport] ${tests.length} tests, ${stepCount} steps, ${shotCount} screenshots -> ${this.outputFile}`);
  }

  private buildSummary(tests: TestData[], endTime: Date) {
    return {
      title: this.reportTitle,
      generatedAt: endTime.toISOString(),
      ...summarize(tests),
      tests: tests.map((t) => ({
        name: t.name, feature: t.feature, status: t.status, flaky: t.flaky, durationMs: t.duration,
        failedStep: t.steps.find((s) => s.status === 'failed' && s.keyword)?.title || '',
        screenshots: t.screenshots.length,
      })),
    };
  }

  private writeAtomic(target: string, content: string): void {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const tmp = `${target}.tmp`;
    fs.writeFileSync(tmp, content, 'utf-8');
    fs.renameSync(tmp, target);
  }

  // Evidence is stored as files next to the report; inlining base64 exceeds V8 max string length on large suites.
  private writeEvidenceFiles(tests: TestData[]): void {
    const evidenceDir = path.join(path.dirname(this.outputFile), 'extent-evidence');
    fs.rmSync(evidenceDir, { recursive: true, force: true });
    fs.mkdirSync(evidenceDir, { recursive: true });
    const copy = (source: string, fileName: string): string => {
      if (!fs.existsSync(source)) return '';
      fs.copyFileSync(source, path.join(evidenceDir, fileName));
      return `extent-evidence/${fileName}`;
    };
    tests.forEach((test, ti) => {
      test.screenshots.forEach((shot, si) => {
        const source = this.imageSources.get(shot);
        if (!source) return;
        const fileName = `t${ti + 1}-s${si + 1}${(source.path && path.extname(source.path)) || '.png'}`;
        if (source.body) {
          fs.writeFileSync(path.join(evidenceDir, fileName), source.body);
          shot.src = `extent-evidence/${fileName}`;
        } else if (source.path) {
          shot.src = copy(source.path, fileName);
        }
      });
      test.videos = test.videos.map((v, i) => copy(v, `t${ti + 1}-video${i + 1}${path.extname(v) || '.webm'}`)).filter(Boolean);
      test.traces = this.copyTraces ? test.traces.map((v, i) => copy(v, `t${ti + 1}-trace${i + 1}.zip`)).filter(Boolean) : [];
    });
  }
}
