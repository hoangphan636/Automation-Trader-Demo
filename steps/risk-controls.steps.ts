import { Then, When } from '../tests/fixtures/test.fixture';
import { TOLERANCE } from '../config/tolerances';
import { relativeError } from '../src/utils/math';
import { pollAssertion } from '../src/utils/poll';
import { expectedLossGain, isBuy, stopTakeTargets } from '../src/utils/trade-math';

const PRICE_TOLERANCE_POINTS = TOLERANCE.stopTakePoints;
const RISK_TOLERANCE = TOLERANCE.riskRelative;

When('the user chooses the {word} side', async ({ tradePage }, side: string) => {
  await tradePage.ticket.selectSide(side);
});

When(
  'the user sets a volume of {string} lots with a stop loss of {string} points and a take profit of {string} points',
  async ({ tradePage }, lots: string, stopLoss: string, takeProfit: string) => {
    await tradePage.ticket.enterVolume(lots);
    await tradePage.ticket.setRiskLimits(stopLoss, takeProfit);
  },
);

Then('the stop loss and take profit prices follow the {word} quote', async ({ tradePage }, side: string) => {
  const { ticket } = tradePage;
  const buy = isBuy(side);
  await pollAssertion(
    async () => {
      const point = await ticket.pointSize();
      const reference = buy ? await ticket.bidPrice() : await ticket.askPrice();
      const target = stopTakeTargets(buy, reference, await ticket.inputNumber(ticket.stopLossPoints), await ticket.inputNumber(ticket.takeProfitPoints), point);
      const stopLossError = Math.abs((await ticket.inputNumber(ticket.stopLossPrice)) - target.stopLoss);
      const takeProfitError = Math.abs((await ticket.inputNumber(ticket.takeProfitPrice)) - target.takeProfit);
      return Math.max(stopLossError, takeProfitError) / point;
    },
    `${side} stop loss and take profit prices must equal the quote plus or minus the entered points`,
  ).toBeLessThanOrEqual(PRICE_TOLERANCE_POINTS);
});

Then('the potential loss and gain match the {word} entry price distances', async ({ tradePage }, side: string) => {
  const { ticket } = tradePage;
  const buy = isBuy(side);
  await pollAssertion(
    async () => {
      const units = await ticket.unitCount();
      const entry = buy ? await ticket.askPrice() : await ticket.bidPrice();
      const expected = expectedLossGain(buy, entry, await ticket.inputNumber(ticket.stopLossPrice), await ticket.inputNumber(ticket.takeProfitPrice), units);
      return Math.max(relativeError(await ticket.potentialLossAmount(), expected.loss), relativeError(await ticket.potentialGainAmount(), expected.gain));
    },
    `${side} potential loss and gain must equal price distance times units`,
  ).toBeLessThan(RISK_TOLERANCE);
});

Then('the risk reward ratio equals the potential gain divided by the potential loss', async ({ tradePage }) => {
  const { ticket } = tradePage;
  await pollAssertion(
    async () => relativeError(await ticket.riskRewardRatio(), (await ticket.potentialGainAmount()) / (await ticket.potentialLossAmount())),
    'Risk:Reward must be 1 : (potential gain / potential loss)',
  ).toBeLessThan(RISK_TOLERANCE);
});
