# AfterUniversity: frontend build tasks

Read this whole file before writing code. The backend in `backend/src` is the source of truth. Every request body, URL, query param and response field below was copied from the backend code. Use these names exactly. Do not rename fields, invent endpoints or change the backend except where Part A says so.

## Rules

1. All requests go through `apiFetch` in `frontend/src/api/client.ts`. Do not use raw `fetch` anywhere. Replace the raw fetch in `MarketplacePage.tsx`.
2. Change `API_BASE` in `client.ts` to `import.meta.env.VITE_API_URL ?? "http://localhost:5000/api"`. Create `frontend/.env.example` with `VITE_API_URL=http://localhost:5000/api`.
3. Keep the existing `AuthContext`, `ProtectedRoute`, session storage keys (`afteruni.token`, `afteruni.user`) and `AuthUser` type.
4. Every page shows a loading state, shows the backend's `message` on errors (from `ApiError`), and shows a success message after actions.
5. Put TypeScript types for API responses in `frontend/src/api/types.ts`, matching the shapes below.
6. Follow the existing styling (one `.css` file per page or component, as the project already does).
7. Placeholders are fine only where the backend has no endpoint. Label them visibly "Coming soon" and leave a `// TODO(backend):` comment.
8. Remove backend-only packages from `frontend/package.json`: `cookie-parser`, `dotenv`, `jsonwebtoken`, `mongoose`, `nodemailer` and their `@types`. Then make sure `npm run build` passes.
9. Do not touch `backend/.env`.

## Part A: two small backend fixes (required for testing)

1. In `backend/src/server.ts`, import `marketplaceRoutes from "./routes/marketplaceRoutes.js"` and add `app.use("/api/marketplace", marketplaceRoutes);` next to the other routes. Without this line every marketplace request returns 404.
2. Delete these empty files if nothing imports them: `backend/src/config/db.ts`, `backend/src/routes/userRoutes.ts`, `backend/src/services/emailService.ts`, `backend/src/services/googleAuthService.ts`, `backend/src/utils/generateCode.ts`, and `frontend/src/pages/Registration.tsx` (it will be replaced by `RegisterPage`).

Make no other backend changes.

## Part B: API reference (all paths start with `VITE_API_URL`, which is `/api`)

`auth` means: send `Authorization: Bearer <token>`. `apiFetch` already does this.

### Auth: `/auth`

| Method and path | Auth | Body | Success response |
|---|---|---|---|
| POST `/auth/register` | no | `{ name, universityEmail, personalEmail, password, universityName?, course?, graduationDate? }` | 201 or 200: `{ message, userId }` |
| POST `/auth/verify` | no | `{ emailType: "university" \| "personal", email, code }` | `{ message, universityEmailVerified, personalEmailVerified }` |
| POST `/auth/resend-verification` | no | `{ emailType: "university" \| "personal", email }` | `{ message }` |
| POST `/auth/login` | no | `{ universityEmail, password }` | `{ message, token, user: AuthUser }` |
| POST `/auth/forgot-password` | no | `{ personalEmail }` | `{ message }` |
| POST `/auth/reset-password` | no | `{ personalEmail, code, newPassword }` | `{ message }` |
| GET `/auth/me` | yes | none | `{ user: AuthUser }` |
| POST `/auth/change-personal-email` | yes | `{ personalEmail }` (the new email) | `{ message }` |
| POST `/auth/verify-personal-email-change` | yes | `{ code }` | `{ message }` |

Backend rules the UI must respect:
- `universityEmail` must end in `.ac.uk`.
- The password needs at least 8 characters (reset allows 8–72).
- University and personal emails must be different.
- `code` is exactly 6 digits.
- Login returns 403 with `{ message, universityEmailVerified, personalEmailVerified }` when either email is unverified. Catch this and send the user to the verify page, prefilled.
- Rate limits return 429. Show the message.
- Every registration creates a `student`. There is no employer sign-up endpoint (see Part C).

`AuthUser` = `{ id, name, universityEmail, personalEmail, role: "student" | "employer" | "admin", universityEmailVerified, personalEmailVerified }`

### Jobs: `/jobs`

Job fields: `_id, title, company, location, type ("internal" | "external"), description, salary?, skills?: string[], createdBy, employerStatus, moderationStatus ("pending" | "approved" | "rejected"), source ("manual" | "scraped"), sourceName?, externalUrl?, offersSponsorship: boolean, sponsorshipLikelihood ("low" | "medium" | "high"), expiresAt?, status ("active" | "expired"), createdAt, updatedAt`

| Method and path | Auth / role | Body or query | Success response |
|---|---|---|---|
| GET `/jobs` | public | query: `keyword, jobType (internal\|external\|all), location, sponsorship (yes\|no), source (manual\|scraped\|all), salaryMin, salaryMax, sort (newest\|salary-desc\|salary-asc), page, limit` | `{ jobs, currentPage, totalPages, totalJobs }` |
| GET `/jobs/:id` | public | none | `{ job }` |
| POST `/jobs` | employer (approved) or admin | `{ title, company, location, type, description, source: "manual", salary?, skills?, offersSponsorship?, sponsorshipLikelihood?, expiresAt? }`. Employers must send `type: "internal"`. | 201: `{ message, job }` |
| PUT `/jobs/:id` | owner or admin | same fields as POST | `{ message, job }` |
| DELETE `/jobs/:id` | owner or admin | none | `{ message }` |
| GET `/jobs/my` | employer or admin | none | `{ jobs }` (includes pending) |
| POST `/jobs/:id/apply` | student | `{ coverNote?: string (max 1000), cvUrl?: string }` | 201: `{ message, application: { id, job, status } }` |
| GET `/jobs/my-applications` | student | none | `{ applications }`. Each one: `{ _id, status, appliedAt, coverNote?, cvUrl?, job: { _id, title, company, type, moderationStatus } }` |
| PUT `/jobs/applications/:id/withdraw` | student | none | `{ message }` |
| GET `/jobs/:jobId/applicants` | job owner or admin | none | `{ applicants }`. Each one: `{ _id, student, status, appliedAt, coverNote?, cvUrl? }` |
| PUT `/jobs/applications/:id/status` | job owner or admin | `{ status: "applied" \| "shortlisted" \| "rejected" }` | `{ message, application }` |
| GET `/jobs/admin/pending-employers` | admin | none | `{ employers: [{ _id, name, employerStatus }] }` |
| PUT `/jobs/admin/employers/:id` | admin | `{ status: "pending" \| "approved" \| "rejected" }` | `{ message, user }` |
| GET `/jobs/admin/pending` | admin | none | `{ jobs }` |
| PUT `/jobs/admin/:id` | admin | `{ moderationStatus: "pending" \| "approved" \| "rejected" }` | `{ message, job }` |
| POST `/job-import/trigger` | admin | none | show `message` |

Application status values: `applied | shortlisted | rejected | withdrawn`.

Rules:
- New internal jobs start as `moderationStatus: "pending"` and only appear in `GET /jobs` after an admin approves them.
- External jobs can't be applied to through the app. Show an "Apply on company site" link to `externalUrl` instead of the apply button.
- A student can apply to a job only once. If the backend returns an error, show its message.

### Marketplace: `/marketplace` (only works after the Part A fix)

Item fields: `_id, title, description, price, category, condition ("new" | "like-new" | "good" | "fair"), images: string[], location, seller: { _id, name, email }, isSold, createdAt`

| Method and path | Body or query | Success response |
|---|---|---|
| GET `/marketplace` | none | `{ success, count, items }` |
| GET `/marketplace/search` | query: `q, location` | `{ success, count, items }` |
| GET `/marketplace/:id` | none | `{ success, item }` |
| POST `/marketplace` | `{ title, description, price, category, condition, images, location, seller }`. `seller` must be the logged-in user's `id` from AuthContext. | 201 |
| PUT `/marketplace/:id` | partial item fields | `{ success, item }` |
| DELETE `/marketplace/:id` | none | `{ success, ... }` |

These endpoints have no auth on the backend. The frontend should still only show create, edit and delete buttons to logged-in users, and edit and delete only on the user's own items (where `seller._id` matches `user.id`). Add `// TODO(backend): add auth to marketplace routes`.

## Part C: pages to build

Add every route to `App.tsx` and the relevant links to `Navbar`.

| Route | Page | Uses |
|---|---|---|
| `/register` | `RegisterPage`: name, university email, personal email, password, confirm password, university name, course, graduation date. Validate in the browser to match the backend rules, then go to `/verify?uni=..&personal=..` | `POST /auth/register` |
| `/verify` | `VerifyEmailPage`: two 6-digit code boxes (university and personal), each with its own Verify and "Resend code" buttons, and a tick when verified. When both are verified, show "Go to login". | `POST /auth/verify`, `POST /auth/resend-verification` |
| `/login` | Already exists. Add links to Register and Forgot password, and handle the 403 "verify first" case. After login, redirect by role to `/dashboard/student`, `/dashboard/employer` or `/dashboard/admin`. | `POST /auth/login` |
| `/forgot-password` | Two steps: enter personal email, then enter the code and new password. | `POST /auth/forgot-password`, `POST /auth/reset-password` |
| `/profile` (protected, any role) | Show `AuthUser` details and a "Change personal email" flow (enter new email, then enter code). | `GET /auth/me`, the change-email endpoints |
| `/jobs` | `JobsPage`: search box, filters for every query param above, sort, pagination, and job cards (reuse `JobCard`). | `GET /jobs` |
| `/jobs/:id` | `JobDetailPage`: full job details. A logged-in student sees an apply form with a cover note and an optional CV URL. External jobs show the company-site link. Logged-out users see "Log in to apply". | `GET /jobs/:id`, `POST /jobs/:id/apply` |
| `/dashboard/student` | Table of my applications with job title, company, status badge and applied date. Withdraw button unless the status is withdrawn or rejected. | `GET /jobs/my-applications`, withdraw |
| `/dashboard/employer` | If the employer isn't approved yet (POST returns 403), show a banner saying they're waiting for admin approval. List of my jobs with a moderation status badge, plus edit and delete. "Post a job" form at `/dashboard/employer/jobs/new`, reused for edit at `/dashboard/employer/jobs/:id/edit`. Each job links to `/dashboard/employer/jobs/:jobId/applicants`, which lists applicants with Shortlist and Reject buttons. | `/jobs/my`, POST, PUT and DELETE `/jobs`, applicants, application status |
| `/dashboard/admin` | Tabs: Pending employers (approve or reject), Pending jobs (approve or reject, showing title, company and description), and a "Trigger job import" button. | admin endpoints, `/job-import/trigger` |
| `/marketplace` | Already exists. Wire up search and category filter properly using `/marketplace/search` with `q` and `location` (filter by category on the client). Cards link to the detail page. | GET endpoints |
| `/marketplace/item/:id` | Item detail page with seller name and email. Owner sees Edit, Delete and "Mark as sold" (`PUT { isSold: true }`). | GET, PUT, DELETE |
| `/marketplace/selling` | Replace the stub with a "Create listing" form (protected). Images are a list of image URL text inputs for now: `// TODO(backend): image upload`. | POST |
| `/marketplace/buying` | Replace the stub: list items where `isSold === false`. | GET |
| `/marketplace/lettings` | Placeholder labelled "Coming soon" (there's no backend). | none |
| Navbar links to Events and Blogs | Placeholder pages labelled "Coming soon". | none |
| `*` | 404 page. | none |

Employer sign-up: there is no backend endpoint. Add a "Register as employer" link that goes to a "Coming soon" page with `// TODO(backend): employer registration endpoint`. Don't fake it.

## Part D: when you're done

1. Run `npm run build` in `frontend`. It must pass with no TypeScript errors.
2. Run `npx tsc --noEmit` in `backend`. It must pass.
3. Reply with a list of every file you created or changed, and every `TODO(backend)` you left.
