# Playwright POM + API Test Automation Framework

[![Playwright Tests](https://github.com/md-1605/playwrightAutomation/actions/workflows/playwright.yml/badge.svg)](https://github.com/md-1605/playwrightAutomation/actions/workflows/playwright.yml)

A TypeScript test automation framework built with [Playwright](https://playwright.dev/), combining a **Page Object Model (POM)** UI suite and an independent **REST API** test suite against the same application under test — the [RahulShettyAcademy e-commerce practice site](https://rahulshettyacademy.com/client/#/auth/login).

Every route, request/response shape, and DOM selector in this framework was verified against the live application (by intercepting real network traffic rather than guessing), not copied from a tutorial.

## Why this project

Most sample Playwright repos test only the UI. This one is built the way a real test suite is: a browser-driven regression suite for user-facing flows, plus a fast, independent API suite that exercises the same backend directly — the two share nothing but configuration, so either can run (and fail) on its own.

## Tech stack

- **Playwright Test** (TypeScript) — test runner, browser automation, and API request context
- **Page Object Model** — one class per page, tests never touch a raw selector
- **API testing** — `APIRequestContext`-based client wrapping every backend endpoint used by the app
- **GitHub Actions** — CI runs the API suite and UI suite as separate jobs on every push/PR, with HTML + JUnit reports uploaded as artifacts
- **dotenv** — environment-based configuration, no secrets in source

## Project structure

```
├── src/
│   ├── pages/              # Page Object classes (one per screen)
│   │   ├── BasePage.ts
│   │   ├── LoginPage.ts
│   │   ├── ProductsPage.ts
│   │   ├── CartPage.ts
│   │   ├── CheckoutPage.ts
│   │   └── OrderConfirmationPage.ts
│   ├── api/
│   │   ├── ApiClient.ts     # Typed wrapper around every backend REST endpoint
│   │   └── endpoints.ts     # Route map + response type interfaces
│   ├── fixtures/
│   │   └── pageFixtures.ts  # Custom Playwright fixtures (page objects + API clients, auto-wired)
│   └── utils/
│       └── config.ts        # Environment-based configuration
├── tests/
│   ├── ui/                  # Browser-driven POM specs
│   └── api/                 # Pure HTTP specs (no browser)
├── .github/workflows/
│   └── playwright.yml       # CI: separate API + UI jobs, artifact upload
├── playwright.config.ts     # "ui" and "api" projects
└── tsconfig.json            # Path aliases: @pages/*, @api/*, @utils/*, @fixtures/*
```

## Getting started

```bash
git clone https://github.com/md-1605/playwrightAutomation.git
cd playwrightAutomation
npm install
npx playwright install --with-deps chromium

cp .env.example .env
# Edit .env with a real test account (register one via the site's signup flow,
# or POST /auth/register with the payload shape documented in endpoints.ts)
```

## Running the suite

```bash
npm test              # everything (ui + api)
npm run test:ui        # UI/Page Object Model suite only
npm run test:api       # API suite only
npm run test:headed    # UI suite with a visible browser
npm run test:debug     # Playwright Inspector
npm run report          # open the last HTML report
```

## What's covered

**UI (Page Object Model)**
- Login: valid credentials, invalid credentials, empty-field validation
- Product catalogue: search, add-to-cart, cart badge count updates
- Cart: verifying an added product is present
- Checkout: full end-to-end flow from product search to order confirmation, including a country typeahead widget with built-in retry handling for its Angular-driven flakiness

**API**
- Auth: registration, duplicate-email rejection, login (success + invalid credentials)
- Products: fetching the catalogue, rejecting unauthenticated requests
- Cart: add/remove a product, verifying cart contents and count
- Orders: creating an order and fetching its details, rejecting unauthenticated order creation

## Design notes

**Two independent Playwright projects.** `playwright.config.ts` defines a `ui` project (full browser, POM specs) and an `api` project (no browser, pure `APIRequestContext`). They can be run, filtered, and reported on independently — `npx playwright test --project=api` never launches a browser.

**Non-obvious auth header.** The backend expects the raw JWT in the `Authorization` header with **no `Bearer` prefix** — sending `Bearer <token>` returns a `401 Session Timeout`. This was discovered by intercepting the app's real requests, not by reading documentation (there isn't any), and is documented directly in `ApiClient.ts`.

**Handling a flaky Angular typeahead.** The checkout page's country field is driven by a third-party `ngxtypeahead` directive that (a) ignores value changes that don't come from real keystrokes and (b) can re-render mid-type and silently steal input focus, dropping the next keystroke. `CheckoutPage.selectCountry()` re-asserts focus before every character and wraps the whole sequence in a bounded retry loop — a small, self-contained example of writing automation that survives a genuinely flaky third-party widget instead of hard-coding around a single observed run.

**Custom fixtures.** `src/fixtures/pageFixtures.ts` extends Playwright's `test` so specs never construct a page object or API client by hand — `loginPage`, `productsPage`, `authenticatedApiClient`, etc. are injected automatically, and a `loginAsTestUser` helper collapses the login flow to one call in UI specs that need an authenticated session.

**Working around shared-demo-account login flakiness.** This is a public practice site backed by a single seeded test account with no way to provision isolated test data, so every run competes for the same account. Live runs showed that hitting the API's `/auth/login` route repeatedly in quick succession occasionally gets answered with an HTML debug page instead of JSON — reproducible enough to matter, and not fixed by retrying with backoff. A real UI login through the app, by contrast, never showed this failure once across the same runs. Rather than keep retrying a flaky path, `clearCart` (used to reset the shared cart before cart/checkout specs) doesn't call the login API at all: it decodes the JWT the UI login already stored in `localStorage`, and primes a throwaway `ApiClient` with it via `ApiClient.useExistingSession()` — cutting the login-request volume against the shared account roughly in half and sidestepping the flaky path entirely. `ApiClient.login()` itself still keeps a bounded, backed-off retry as a safety net for the API-only specs in `tests/api/`, which have no UI session to borrow from.

## CI

`.github/workflows/playwright.yml` runs on every push and pull request to `main`: it installs dependencies, runs the API suite, then the UI suite, and uploads the HTML and JUnit reports as build artifacts regardless of pass/fail. Configure the following repository secrets for CI to authenticate against the target site:

`UI_BASE_URL`, `API_BASE_URL`, `TEST_USER_EMAIL`, `TEST_USER_PASSWORD`, `TEST_USER_MOBILE`

## License

MIT
