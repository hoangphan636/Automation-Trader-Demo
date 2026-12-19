# AQX Trader automation

Playwright 1.64 + `playwright-bdd` 9.2.1 (Gherkin -> POM) suite for the AQX Trader demo web platform.

## Bootstrap

Three files must be added by hand because the Copilot session that generated this project was blocked from creating them (organization content-exclusion policy): `package.json`, `tsconfig.json`, `.env`.

`package.json`

```json
{
  "name": "aqx-trader-automation",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "bddgen": "bddgen",
    "test": "bddgen && playwright test",
    "test:smoke": "bddgen && playwright test --grep @smoke",
    "lint:features": "node ../../scripts/lint-features.js features",
    "typecheck": "tsc --noEmit"
  },
  "devDependencies": {
    "@playwright/test": "1.64.1",
    "@types/node": "^22.10.0",
    "dotenv": "^16.4.7",
    "playwright-bdd": "9.2.1",
    "typescript": "^5.7.2"
  }
}
```

`tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "moduleResolution": "node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["config", "pages", "steps", "src", "tests", "playwright.config.ts"],
  "exclude": ["node_modules", ".features-gen"]
}
```

`.env` (copy of `.env.example`, git-ignored): set `TEST_ACCOUNT_ID` and `TEST_PASSWORD` to the demo login.

Then:

```
npm install
npx playwright install chromium
npm test
```

## Layout

| Path | Purpose |
|---|---|
| `features/` | Declarative Gherkin: auth, navigation, account, instruments, order ticket, stop loss/take profit, pending orders, trading records |
| `steps/` | Thin steps that call page objects and the instrument catalogue |
| `pages/` | `BasePage`, `LoginPage`, `AppShell`, `TradePage`, `AssetsPage`, `components/OrderTicket`, `components/SpecificationPanel`, `components/PositionsPanel` |
| `tests/fixtures/` | Fixtures and the `Given/When/Then` exports |
| `tests/setup/auth.setup.ts` | Logs in once and writes `storage-state/user.json` |
| `src/data/instruments.ts` | Test data catalogue (6 instruments) |
| `src/utils/market-hours.ts` | Server clock and trading-session parsing |
| `config/timeout.manager.ts` | Environment-aware timeouts (`TEST_ENV`: dev, sit, qa, uat, preprod, prod) |
| `docs/test-data-and-environment.md` | Instrument selection, market closure, assumptions, observations |
| `docs/functional-scope-coverage.md` | Coverage of the seven functional scope items, what is blocked and the backlog |

## Projects and tags

- `setup` -> `chromium` (everything except `@fresh-session`) -> `chromium-fresh-session` (login-form scenarios with an empty session, run last).
- Tags: `@smoke`, `@auth`, `@navigation`, `@account`, `@instruments`, `@order-ticket`, `@risk-controls`, `@pending-orders`, `@records`, `@market-hours`, `@flat-account` (assumes no positions or pending orders).
- Keep `workers: 2`: the demo uses one shared account and higher parallelism caused sporadic failures.

## Market state

The suite is safe to run at any time. `@market-hours` compares the order button ("MARKET CLOSED" or not) with the symbol's trading hours and the server clock, so it passes on weekends and on weekdays. Order execution scenarios are not included yet; see `docs/functional-scope-coverage.md`.
