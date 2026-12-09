# CAPPIS — Campus Academic Promotion Panel Information System

Frontend for MSU Naawan's faculty promotion process (CCC181 final project).
Frontend only: there is no backend or database. All data is mock data kept in the browser (`localStorage`).

**Team:** Zemeco M. Buntag, Ellaine Dulalas, Anrica Tinoy

**Live site:** https://cappis.vercel.app

## What it does

Four roles, matching the SRS and the mobile Figma design:

| Role              | Main screens                                                                                                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Faculty Applicant | Dashboard, Promotion Journey, COA, CFP requirements, Rank Credentials (points table), Application Status, Feedback & Corrections, Final Revisions, Outcome & Notices |
| CAPP Evaluator    | Assigned Applicants, Evaluate COA & CFP, Evaluate Credentials, Points & Outcome, Summary & Export, Records Archive (read-only)                                       |
| HRMD              | Dashboard, Promotion Cycle, Applicants, Assign Evaluators, Monitor, Deliberation Outcome, BOR Resolution, Evaluation Summary, Activity Log, Records Archive          |
| System Admin      | Manage User Accounts, Rank & Points Setup, Security Log                                                                                                              |

The layout adapts to phone, tablet and desktop: a hamburger drawer on small screens, a fixed sidebar from 900 px up.
Forms are validated, and lists have loading, empty and error states.

## Demo accounts

| Role      | Email                     | Password     |
| --------- | ------------------------- | ------------ |
| Applicant | a.santos@msunaawan.edu.ph | applicant123 |
| Evaluator | j.reyes@msunaawan.edu.ph  | evaluator123 |
| HRMD      | hrmd@msunaawan.edu.ph     | hrmd123      |
| Admin     | admin@msunaawan.edu.ph    | admin123     |

Sign-in is by password only. Five wrong passwords restrict an account; the admin reactivates it.
`k.aquino@msunaawan.edu.ph` starts restricted so you can show that flow.
Change password and Log out are in the account menu: click your name or avatar at the top right.
To start over, clear this site's data in the browser (DevTools → Application → Local storage → `cappis-demo-state`).

### Suggested demo flow

1. Applicant (A. Santos): submit COA (try **Save draft** first), then CFP requirements.
2. HRMD: Assign Evaluators, assign A. Santos to J. Reyes.
3. Evaluator (J. Reyes): **Evaluate COA & CFP**, verify the documents, then set the **CFP outcome** to Passed. Rank credentials now open for the applicant.
4. Applicant: add credentials. To show reuse, choose **Reuse previous credentials**: the BOR-approved form (file, resolution number, date) is required.
5. Evaluator: verify each document (reused credentials need the "BOR form matches" check), then Points & Outcome, Confirm evaluation.
6. HRMD: Deliberation Outcome (Recommended for Promotion, For Correction or Not Recommended), then BOR Resolution (Approved or Not Approved, with the resolution number and date).
7. Applicant: Outcome & Notices and Final Revisions show the result and any corrections. The Journey shows step 6 as **Waiting for BOR** until HRMD records the BOR decision.
8. HRMD: **Promotion Cycle › Close cycle**. Deliberated applications move to **Records Archive** (2026 › Q4); For Correction applicants roll over to 2027 › Q1. Browse the archive by Year › Quarter › Applicant, or search by name. Evaluators see the same archive read-only.
9. Admin: Manage User Accounts (create, update, deactivate, reactivate, delete) and Rank & Points Setup (add, edit, retire requirements).

## Run locally

Requires Node.js 18 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (points formula)
npm run lint
npm run build      # production build in dist/
```

## Run with Docker

Docker Desktop must be running.

```bash
docker build -t cappis-frontend .
docker run --rm -p 8080:80 cappis-frontend
```

Or with Docker Compose (one command):

```bash
docker compose up --build -d
```

Stop it with `docker compose down`.

Open http://localhost:8080. The image builds with Node 24 and serves the static files with nginx
(`nginx.conf` sends every route to `index.html` so deep links work).

## Deployment

The site is deployed on Vercel from the `main` branch.

1. Push this project to a public GitHub repository (or a personal account's repository).
2. On vercel.com choose **Add New, Project**, import the repository.
3. Framework preset: **Vite**. Build command `npm run build`, output directory `dist`.
4. Deploy. `vercel.json` rewrites every path to `index.html`, so refreshing on any page works.

Live link: https://cappis.vercel.app

No secrets are used or committed. `.env` files are ignored by git.

## CI

`.github/workflows/ci.yml` runs on every push and pull request to `main`:
`npm ci`, `npm run lint`, `npm test`, `npm run build`.

## Notes on the sample data

- The points formula follows the ISRP / Form 2 rule: raw points per criterion times its weight, plus the base points of the rank applied for.
  The weights and base points are editable by the admin under Rank & Points Setup.
- Raw point values per credential type are sample values for the demo, not the official table.
- Deadlines are enforced in the UI: new submissions close after the submission deadline, and resubmissions and final revisions close after the revision deadline. If a date has passed during the demo, HRMD can move it on the Promotion Cycle page.
- Credential categories are the seven fixed ISRP criteria; the admin can add, edit and retire the requirements (credential types) inside them.
- "Export to Excel" downloads a .csv file that opens in Excel.
- Uploaded files are validated (PDF, JPG or PNG, up to 10 MB) but are not stored; only the file name and size are kept.

## Project structure

```
src/
  App.jsx            routes
  store.jsx          app state (React context + localStorage)
  data/mock.js       sample applicants, users, cycle dates
  lib/points.js      points formula (+ points.test.js)
  components/        shared UI and the responsive shell
  pages/             Auth, Evaluator, Admin, and the applicant/ and hrmd/ folders (one file per screen group)
```
