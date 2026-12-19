import { AfterStep } from '../tests/fixtures/test.fixture';
import { STEP_SCREENSHOT_ANNOTATION, ScreenshotMeta } from '../src/reporters/extent-model';

type Mode = 'every-step' | 'on-failure' | 'off';
const rawMode = (process.env.STEP_SCREENSHOT_MODE || 'every-step').trim().toLowerCase();
const mode: Mode = rawMode === 'off' || rawMode === 'on-failure' ? rawMode : 'every-step';

AfterStep(async ({ page, $bddContext, $testInfo }) => {
  const failed = Boolean($bddContext.step.error);
  if (mode === 'off' || (mode === 'on-failure' && !failed)) return;

  const stepNo = String($bddContext.stepIndex + 1).padStart(2, '0');
  const pages = page.context().pages().filter((p) => !p.isClosed());
  for (const [i, target] of pages.entries()) {
    const name = `${failed ? 'FAILED_' : ''}step-${stepNo}${i > 0 ? `_p${i}` : ''}.png`;
    try {
      const body = await target.screenshot({ type: 'png' });
      await $testInfo.attach(name, { body, contentType: 'image/png' });
      const meta: ScreenshotMeta = {
        attachmentName: name,
        stepIndex: $bddContext.stepIndex + 1,
        stepTitle: $bddContext.step.title,
        stepStatus: failed ? 'failed' : 'passed',
      };
      $testInfo.annotations.push({ type: STEP_SCREENSHOT_ANNOTATION, description: JSON.stringify(meta) });
    } catch (err) {
      $testInfo.annotations.push({
        type: 'screenshot-warning',
        description: `Step ${stepNo} screenshot failed: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  }
});
