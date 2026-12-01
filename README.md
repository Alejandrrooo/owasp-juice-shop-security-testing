# OWASP Juice Shop — QA Security Analysis

[![Playwright Tests](https://github.com/Alejandrrooo/owasp-juice-shop-security-testing/actions/workflows/tests.yml/badge.svg)](https://github.com/Alejandrrooo/owasp-juice-shop-security-testing/actions/workflows/tests.yml)

## Status
✅ Completed — security analysis, bug reports, and Playwright automation integrated into CI.

## Overview
This repository demonstrates how I approach quality assurance and security testing on a real application — prioritizing critical flows, risk analysis, and decision-making based on business impact.
It is not a CTF writeup. The goal is to document a structured QA process: understanding the system, identifying risks, designing tests, and communicating findings clearly.

## System Under Test
### OWASP Juice Shop — a deliberately vulnerable web application designed for security training.

The original source code belongs to its respective authors and is available in the official OWASP Juice Shop repository.
This repository contains only the analysis, documentation, testing strategy, and automation work performed from a QA perspective.

## Key Findings
Security assessment performed on critical flows: authentication, cart management, checkout, search, and resource access.
<table>
  <tr>
    <th>#</th>
    <th>Vulnerability</th>
    <th>Severity</th>
    <th>OWASP Category</th>
  </tr>
  <tr>
    <td>1</td>
    <td>IDOR — any authenticated user can access other users' carts by modifying the basket ID</td>
    <td>High</td>
    <td>Broken Access Control</td>
  </tr>
  <tr>
    <td>2</td>
    <td>Mass Assignment — registration endpoint accepts unauthorized fields (role, isAdmin, credits)</td>
    <td>Medium</td>
    <td>Broken Access Control</td>
  </tr>
  <tr>
    <td>3</td>
    <td>No password policy — API accepts single-character passwords with no complexity validation</td>
    <td>High</td>
    <td>Weak Authentication</td>
  </tr>
  <tr>
    <td>4</td>
    <td>Weak backend validation — API accepts negative, zero, and decimal quantities in cart</td>
    <td>Medium</td>
    <td>Improper Input Validation</td>
  </tr>
  <tr>
    <td>5</td>
    <td>Inconsistent HTTP status codes — validation errors returned with 200 OK instead of 4xx</td>
    <td>Medium</td>
    <td>Improper Input Validation</td>
  </tr>
  <tr>
    <td>6</td>
    <td>No rate limiting — unlimited failed login attempts with no lockout or delay</td>
    <td>High</td>
    <td>Authentication Hardening</td>
  </tr>
  <tr>
    <td>7</td>
    <td>SQL Injection login bypass — unsanitized email field allows authentication as admin without a valid password</td>
    <td>Critical</td>
    <td>Injection</td>
  </tr>
  <tr>
    <td>8</td>
    <td>Data extraction via SQL Injection (UNION attack) — search endpoint exposes emails and password hashes of all users</td>
    <td>Critical</td>
    <td>Injection</td>
  </tr>
  <tr>
    <td>9</td>
    <td>Username enumeration — different server responses for invalid user vs. incorrect password reveal valid accounts</td>
    <td>Low</td>
    <td>Authentication Hardening</td>
  </tr>
  <tr>
    <td>10</td>
    <td>Toast notification ("Placed product into basket") overlaps the Submit button on the Add New Address page, blocking interaction until it disappears (found during test automation)</td>
    <td>Low</td>
    <td>UI / UX</td>
  </tr>
</table>

Full details of every finding are in [`bug-reports/Vulnerability_tracker.md`](bug-reports/Vulnerability_tracker.md).

General conclusion: The system validates inconsistently between UI and API layers. The frontend applies basic controls, but they can be bypassed through direct API interaction. Main risks are concentrated in access control, backend data validation, and injection in the login and search endpoints.

## Scope
### In scope
- Manual exploration and API testing of critical flows
- Security risk identification and classification (OWASP)
- Test case design and execution
- Selective automation of critical scenarios, running in CI

### Out of scope
- Development or modification of the application source code
- Advanced exploitation for offensive purposes
- CTF-style challenges without real business impact

## Tools Used

<table>
  <tr>
    <th>Tool</th>
    <th>Purpose</th>
  </tr>
  <tr>
    <td>Postman</td>
    <td>API testing and manual exploration</td>
  </tr>
  <tr>
    <td>Playwright</td>
    <td>UI test automation (Chromium, Firefox, WebKit)</td>
  </tr>
  <tr>
    <td>GitHub Actions</td>
    <td>CI pipeline that runs the Playwright suite on every push and pull request</td>
  </tr>
  <tr>
    <td>Burp Suite (Intruder)</td>
    <td>Username enumeration and brute-force testing</td>
  </tr>
  <tr>
    <td>Chrome DevTools</td>
    <td>Network inspection and request analysis</td>
  </tr>
  <tr>
    <td>Docker</td>
    <td>Local environment setup, and Juice Shop as a service container in CI</td>
  </tr>
</table>

## Test Automation

The Playwright suite lives in `juice-shop-playwright/` and covers the main user flows:

- **auth** — home access, valid and invalid login, logout, registration, duplicate email
- **cart** — add, remove and update quantity
- **checkout** — start checkout and add a new address

Shared steps (registration, login, adding a product, starting checkout) live in `tests/helpers/`, and random test data is generated in `tests/utils/dataGenerator.js`.

## Continuous Integration

The workflow in `.github/workflows/tests.yml` runs on every push and pull request to `main`:

1. Starts OWASP Juice Shop as a Docker **service container**
2. Installs Node.js, dependencies and the Playwright browsers
3. Runs the full suite on Chromium, Firefox and WebKit

Versions are pinned so runs are reproducible: the runner is `ubuntu-24.04` and the app image is `bkimminich/juice-shop:v20.5.0`. The suite runs with a single worker in CI because the tests share one backend and register users against it.

## How to Replicate the Environment

### 1. Start OWASP Juice Shop (Docker)

```bash
# Start a fresh container, pinned to the version used in CI
docker run -d --name juice-shop -p 3000:3000 bkimminich/juice-shop:v20.5.0

# Stop
docker stop juice-shop

# Remove it (recommended between full runs, to start from a clean state)
docker rm juice-shop
```

Application available at: http://localhost:3000

### 2. Run the Playwright tests

```bash
cd juice-shop-playwright
npm install
npx playwright install
npx playwright test --workers=1
```

> Use a fresh container for each full run. A container that has been used for many runs, or hit by parallel workers, can leave leftover state that makes tests fail for reasons unrelated to the tests themselves.

## Challenges and Lessons Learned

Getting the suite to pass in CI surfaced several problems that did not appear locally:

- **Project in a subfolder** — `npm install` could not find `package.json`. Solved with `working-directory` in the workflow.
- **State hidden by the local environment** — overlays (welcome banner, cookie banner) and an ambiguous `Logout` selector only failed in CI, because a clean environment starts without any prior state. Helpers now close the welcome banner and wait for the overlay to disappear, and selectors are more specific.
- **Moving targets** — `ubuntu-latest` started pointing to a version Playwright did not support, and the `:latest` Juice Shop image changed its markup. Both are now pinned to explicit versions.
- **A test that passed for the wrong reason** — the logout test used "the cart disappears" as proof of logging out, which stopped being true in newer versions. It now checks the account menu (Logout available when logged in, Login available when logged out).
- **Parallelism vs. shared state** — running several workers against one Juice Shop caused registration timeouts, so CI runs with one worker.

## Repository Structure
```
security-testing-owasp-juice-shop/
├── README.md
├── .github/
│   └── workflows/
│       └── tests.yml
├── bug-reports/
│   ├── Vulnerability_tracker.md
│   ├── Authentication no rate limiting login.md
│   ├── IDOR-in-basket-endpoint.md
│   ├── SQL-Injection-Unauthorized-Administrator.md
│   ├── User-Data-Extraction-via-SQL-Injection-UNION-Attack.md
│   ├── toast-notification-blocks-submit-button.md
│   ├── weak-password-policy.md
│   └── (evidence screenshots)
├── analysis/
│   ├── 01-system-context.md
│   ├── 02-critical-flows.md
│   └── 03-security-risk-map.md
├── strategy/
│   ├── evidence-rules.md
│   ├── scope.md
│   └── test-approach.md
├── notes/
│   ├── week-01-log/
│   ├── week-02-log/
│   │   ├── Day1.md  — Registration & Authentication
│   │   ├── Day2.md  — Purchase flow (UI)
│   │   ├── Day3.md  — Cart business rules (API)
│   │   ├── Day4.md  — IDOR in basket endpoint
│   │   ├── Day5.md  — Findings classification
│   │   └── Day6.md  — Vulnerability summary
│   └── week-03-log/
└── juice-shop-playwright/
    ├── playwright.config.ts
    ├── package.json
    └── tests/
        ├── auth/
        │   ├── access-home.spec.js
        │   ├── login-invalid.spec.js
        │   ├── login-valid.spec.js
        │   ├── logout.spec.js
        │   ├── register-duplicate-email.spec.js
        │   └── register-user.spec.js
        ├── cart/
        │   ├── add-product.spec.js
        │   ├── remove-product.spec.js
        │   └── update-quantity.spec.js
        ├── checkout/
        │   ├── addAddress.spec.js
        │   └── checkout.spec.js
        ├── helpers/
        │   ├── addProduct.js
        │   ├── doRegister.js
        │   ├── getRandomProduct.js
        │   ├── goToAddAddress.js
        │   ├── goToLogin.js
        │   ├── goToRegister.js
        │   ├── login.js
        │   └── startCheckout.js
        └── utils/
            ├── dataGenerator.js
            └── map-elements.spec.js
```
