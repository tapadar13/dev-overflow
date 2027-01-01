# AGENTS.md — handoff for coding agents (Codex)

Read this whole file before doing any work. It is the single source of truth for this project's plan.
Do only the task the user asks for; do not start the next one unprompted.

## Rules
- **Never run `git commit` or `git push`.** The user commits to the existing repo `tapadar13/dev-overflow` themselves. After each change, give a ready-to-paste commit message (conventional style, e.g. `fix(auth): ...`) and list the files changed.
- Work through Part 1 in order; each phase assumes the earlier ones. Tick the checkbox here (`- [x]`) when a task is done.
- Keep changes small and focused, one task per change where possible.
- Do not commit or add `Dev-Overflow-roadmap-and-UI-plan.pdf` (same plan as this file, PDF form).
- Never put real secrets in code or in this file.

## What this is
Stack Overflow-style Q&A site built in early 2024 as a portfolio project, now being turned into a real product.
- Repo: https://github.com/tapadar13/dev-overflow (folder is temporarily named `myra`)
- Live: https://dev-overflow-forum.vercel.app (Vercel project `dev-overflow-0iqr`)

## Stack
Next.js 15 (App Router, server actions), MongoDB + Mongoose, Clerk v6 auth, TinyMCE editor, Tailwind, Zod, OpenAI GPT-4o mini (`app/api/chatgpt/route.ts`), RapidAPI JSearch for jobs. No tests, no CI.
Key places: server actions in `lib/actions/*`, models in `database/*`, middleware in `middleware.ts`, forms in `components/forms/*`, filters in `constants/filters.ts`.

## Product direction (decided)
A hosted, Q&A-first support community for small dev-tool and open-source projects, with grounded AI answers. A plain Stack Overflow clone has no market gap (Apache Answer is free).
AI features, in priority order:
1. Question coaching while someone writes a question
2. Grounded answers that cite sources
3. Semantic duplicate detection
4. AI-drafted answers that humans verify
5. Spam triage

## Current state
- Done: research, roadmap, UI mockups. Local dependencies installed. Phase 1 application changes implemented on the security branch. Local credentials and provider settings are deferred.
- Live site returned 500 `MIDDLEWARE_INVOCATION_FAILED` because Clerk keys were missing on Vercel. Fix: add env vars in Vercel and redeploy (user handles this).
- Phase 1 deployment verification pending: Clerk sign-in, TinyMCE with CSP in preview, provider budget enforcement and avatar host inventory.

## Env vars (`.env.local` locally, Vercel settings in production)
`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `MONGODB_URL`, `NEXT_CLERK_WEBHOOK_SECRET` (Clerk webhook → `/api/webhook`), `NEXT_PUBLIC_SERVER_URL` (`http://localhost:3000` locally), `NEXT_PUBLIC_TINY_EDITOR_API_KEY`, `OPENAI_API_KEY`, `NEXT_PUBLIC_RAPID_API_KEY`.

## Known bugs found in code review (beyond Phase 1)
- `middleware.ts` publicRoutes lists `/questions/:id` but the route is `/question/[id]`, so signed-out visitors may be blocked from questions. Fix alongside 1.3.
- Jobs page default query becomes `"undefined, undefined"` when location is unknown.
- `ParseHTML` renders unsanitized HTML (XSS) — task 1.7.

## Design / brand
- Mockups (sign-in/up, Home, Question, Profile, Tags): https://claude.ai/artifact/U8LKDYiNg4vQbhHzW7tfTf — ask the user for screenshots if you can't open it.
- Colours: orange `#F06F42` (primary; logo at `public/assets/images/site-logo.svg` currently uses `#FF7000`, current Tailwind primary is `#FF7000`), ink `#151821`, muted `#515A70`, line `#E4E0DA`, tint `#FFF1E6`, page `#FFFBF7`, green `#1F7A4D` (accepted/success).
- Fonts: headings PP Museum, weight 300, colour `#30221C` (user has no licensed files yet; fall back to Newsreader then Georgia). Body Inter. Code JetBrains Mono. Wordmark Space Grotesk.
- Sign-in/up page: two columns. Left: white card with Home button, small tag ("Free to join" / "Welcome back"), one-line heading "Welcome to Dev Overflow." in PP Museum 42px/44px, letter-spacing -1.26px, Google and GitHub buttons (GitHub replaces Microsoft), email field, mode-switch link, terms line. No logo in the card. Right: orange collage with "Get unstuck." headline and illustrative cards. Copy: "Learn from developers who have hit the same wall. Free to join, no credit card required."

## Part 1: Build tasks (do in order)
Phases 1–2 are the minimum before real users. Phases 3–5 make it usable as a community. Phase 11 only applies to the hosted support-site direction. Tasks 9.2 (CI) and 9.3 (error tracking) are small and worth doing alongside Phase 1.

### Phase 1: Security and abuse protection
Done when: Nobody can act as another user, run up your AI bill, or inject code.

- [x] **1.1 Server-side auth on every action.** Read the signed-in user from the Clerk session inside each server action. Stop trusting a user ID sent by the browser. (`lib/actions/*`)
- [x] **1.2 Ownership checks on edit and delete.** Only the author can edit or delete a question or answer (moderators come in Phase 4). (`question.action.ts, answer.action.ts`)
- [x] **1.3 Put the AI endpoint behind sign-in.** Take /api/chatgpt out of the ignored routes and check the session inside the route. (`middleware.ts, app/api/chatgpt/route.ts`)
- [ ] **1.4 Rate-limit the AI feature.** Per-user daily quota, a per-IP limit, and a monthly spending cap set at the AI provider. Application limits implemented. Provider-side cap pending account configuration.
- [x] **1.5 Rate-limit everything that writes.** Posting, answering, voting, saving and search, per user and per IP.
- [x] **1.6 Validate input on the server.** Run the Zod schemas inside the server actions. Today they only run in the browser forms. (`lib/validations.ts`)
- [x] **1.7 Sanitize user HTML.** Clean post content when it is saved and again when it is rendered. (`components/shared/ParseHTML.tsx`)
- [x] **1.8 Escape user input in search and tag queries.** Fixes the error when someone creates a c++ tag and removes the slow-regex risk. (`question.action.ts, tag.action.ts, general.action.ts`)
- [x] **1.9 Block self-voting and fix reputation on vote changes.** A user cannot vote on their own post. Switching a vote reverses the earlier reputation change. (`question.action.ts, answer.action.ts`)
- [x] **1.10 Upgrade Next.js and Clerk.** Next 14.1.0 has a known middleware auth bypass, fixed in 14.2.25. Clerk v4 is no longer the current major version. (`package.json`)
- [x] **1.11 Restrict image sources.** The config allows images from any host. List only the hosts you use. (`next.config.mjs`)
- [x] **1.12 Add security headers.** Content security policy, frame and referrer headers. (`next.config.mjs`)

### Phase 2: Data integrity
Done when: Counts, sorting and reputation are always right, and deleting never destroys other people's work.

- [x] **2.1 Move votes to their own collection.** One vote per user per post, enforced by a unique index, with up and down counts stored on the post. This fixes the "highest upvotes" sort, which sorts on the voter list today. (`database/*, answer.action.ts, user.action.ts`)
- [x] **2.2 Add database indexes.** Author, tags, created date, question on answers, Clerk ID on users. None are defined today. (`database/*`)
- [x] **2.3 Use transactions for multi-step writes.** Creating a question also writes tags, an interaction and reputation. They should succeed or fail together. (`question.action.ts`)
- [x] **2.4 Soft-delete posts.** Mark a post as deleted and hide it. Do not remove the record.
- [x] **2.5 Change what account deletion does.** Anonymize the leaving user's posts. Never delete other people's answers on their questions. (`user.action.ts`)
- [x] **2.6 Make sign-up sync reliable.** Handle a Clerk user with no username, and make the webhook safe to receive twice. (`app/api/webhook/route.ts`)
- [x] **2.7 Count views honestly.** One view per user or session, not one per page load. (`interaction.action.ts, Votes.tsx`)
- [x] **2.8 Wire up or remove the Recommended filter.** The button is in the UI but nothing runs behind it. (`constants/filters.ts, home page`)

Before deploying Phase 2 against an existing database, pause application writes and take a backup of `devflow`. Use a MongoDB replica set or sharded cluster for transactions. With the target `MONGODB_URL` exported, run `node scripts/migrate-votes.cjs`. The migration enforces uniqueness of Clerk IDs before moving votes. If duplicate accounts block that index, reconcile their ownership before retrying. Each post migrates in one transaction, so an interrupted run can resume. Start the new application after the migration succeeds. Rolling back to the array-based version requires the pre-migration data.

The migration preserves existing reputation and cumulative views. New visits count once per signed-in account or anonymous tab session. Duplicate legacy voter entries collapse to one vote, with an upvote taking precedence when both directions exist. Run `npm run test:integrity` to exercise the migration and application against a disposable replica set.

### Phase 3: Core Q&A features
Done when: The site does what people expect a Q&A site to do.

- [x] **3.1 Accepted answer.** The asker marks one answer as accepted. Show it on the question and on list cards.
- [x] **3.2 Comments.** Short comments under questions and under answers.
- [x] **3.3 Edit answers, with history.** Answers cannot be edited today. Keep an edit history for questions and answers.
- [x] **3.4 Markdown editor.** Replace TinyMCE with a Markdown editor that has preview and image upload. (`components/forms/*`)
- [x] **3.5 Drafts.** Save what the person is writing automatically.
- [x] **3.6 Net score.** Show one score (up minus down) in place of two separate counts. (`components/shared/Votes.tsx`)
- [x] **3.7 Tag descriptions, following and synonyms.** Tag cards are empty today. Let people follow tags and merge duplicates such as js and javascript.
- [x] **3.8 Readable URLs.** Put the question title in the link.
- [x] **3.9 Share and follow a question.** Copy-link button, and follow to be notified of new answers.

Before enabling Phase 3 writes, back up the database and run `npx tsx scripts/merge-tags.ts` with the target `MONGODB_URL` exported. This normalizes names, merges known synonyms and retains old tag links. Uploaded images are public via their URLs. Drafts are stored in the current browser. Question follows record subscriptions for Phase 5.

### Phase 4: Trust and moderation
Done when: Bad content can be reported and removed without touching the database by hand.

- [ ] **4.1 Flag and report.** On posts, comments and users.
- [ ] **4.2 Moderator queue and roles.** Member, moderator and admin, with a queue of flagged items.
- [ ] **4.3 Close, lock and mark as duplicate.** 
- [ ] **4.4 Spam controls.** Limits for new accounts, link limits, and a block list.
- [ ] **4.5 Suspend and ban, with an audit log.** Every moderator action is recorded.
- [ ] **4.6 Store badges and label reputation.** Badges are recalculated on every profile view today, and reputation shows as an unlabelled "Stats - 220". (`user.action.ts, components/shared/Stats.tsx`)

### Phase 5: Notifications and retention
Done when: People find out when something happens on their posts and have a reason to return.

- [ ] **5.1 In-app notifications.** For answers, comments, mentions, accepted answers and badges.
- [ ] **5.2 Email notifications.** With a preference for each type and one-click unsubscribe.
- [ ] **5.3 Weekly digest.** Followed tags and unanswered questions.
- [ ] **5.4 @mentions.** 

### Phase 6: Search and discovery
Done when: People find existing answers before asking again.

- [ ] **6.1 Full-text search with ranking.** Replace the regular-expression scan. (`general.action.ts`)
- [ ] **6.2 Semantic search.** MongoDB Atlas vector search on top of full-text search.
- [ ] **6.3 Filters.** By tag, answered or unanswered, date and score.
- [ ] **6.4 Related questions.** On every question page.

### Phase 7: AI features
Done when: AI helps people ask better and find answers, and every AI answer is labelled and checkable.

- [ ] **7.1 Grounded AI answers with citations.** Answer from the site's own Q&A and docs, link the sources, label it as AI, and say "I don't know" when nothing matches. This replaces the current button. (`app/api/chatgpt/route.ts, Answer.tsx`)
- [ ] **7.2 Question coaching before posting.** Point out missing code, error text or what was tried. The only feature here with a published A/B result: Stack Overflow measured a 12% rise in questions that stay open and get an answer or a positive score.
- [ ] **7.3 Duplicate suggestions while typing the title.** 
- [ ] **7.4 AI drafts stay "unverified".** Until a person accepts or corrects them.
- [ ] **7.5 Spam triage on posts from new accounts.** 
- [ ] **7.6 Streaming, usage logging and cost tracking.** Stream the answer as it is written; record usage and cost per answer.

### Phase 8: SEO and performance
Done when: Search engines can read the content, and pages stay fast as it grows.

- [ ] **8.1 Make question, tag and profile pages public.** A route typo (/questions/:id, but the real route is /question/:id) puts question pages behind sign-in. (`middleware.ts`)
- [ ] **8.2 Per-page titles, descriptions and social preview images.** 
- [ ] **8.3 Sitemap, robots file and structured Q&A data.** 
- [ ] **8.4 Caching and scalable pagination.** Cache public pages; replace skip/limit paging.

### Phase 9: Reliability and operations
Done when: You find out about problems before users do, and can recover from them.

- [ ] **9.1 Tests.** For the server actions, plus end-to-end tests for ask, answer, vote and accept.
- [ ] **9.2 CI.** Lint, type-check and tests on every push.
- [ ] **9.3 Error tracking, structured logs and uptime monitoring.** The live demo has been returning a 500 error unnoticed.
- [ ] **9.4 Separate staging and production.** With environment variables validated at start-up.
- [ ] **9.5 Database backups and a tested restore.** 
- [ ] **9.6 Product analytics.** Sign-up, first question, first answer.

### Phase 10: Legal and account
Done when: The basics a public product needs.

- [ ] **10.1 Terms, privacy policy and content licence.** 
- [ ] **10.2 Cookie consent where required.** 
- [ ] **10.3 Account export and deletion.** 
- [ ] **10.4 Accessibility pass.** Keyboard navigation, contrast and screen-reader labels.

### Phase 11: Product layer
Done when: Only if you take the hosted support-site direction: other teams can run their own community on it and pay for it.

- [ ] **11.1 Workspaces.** One community per customer, with its own members and settings.
- [ ] **11.2 Custom domain and branding.** 
- [ ] **11.3 Docs ingestion.** So AI answers draw on the customer's documentation.
- [ ] **11.4 Billing.** Plans and AI usage limits.
- [ ] **11.5 Single sign-on.** 
- [ ] **11.6 Slack and Discord integration, API and webhooks.** 
- [ ] **11.7 Import.** From GitHub Discussions and Discord.
- [ ] **11.8 Admin analytics.** Unanswered questions, response time, and topics the docs do not cover.

## Part 2: UI changes by screen


### Navigation (left sidebar)
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Remove | "Ask a question" from the sidebar. | It duplicates the Ask button and is an action, not a place. |
| Remove | "Find Jobs" from the sidebar. | The page is being dropped (see Jobs). |
| Move | "Profile" into the avatar menu at the top right, with Settings and Sign out. | That is where people look for their own account. |
| Rename | "Collections" to "Saved". | The nav says Collections but the page title says Saved Questions. |
| Move | Order the remaining items: Home, Tags, Saved, Community. | Most used first. |
| Change | Row height from about 90px per item to 44-48px. | Seven items fill the whole screen height today; four compact rows read as a menu. |
| Change | Active item from a full orange gradient block to a light tint with orange icon and text. | The block is the heaviest thing on every page and competes with the Ask button. |
| Add | Small footer links at the bottom of the sidebar: About, Terms, Privacy. | There is no footer anywhere today. |

### Top bar
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Add | A primary "Ask question" button at the right of the top bar, on every page. | The main action is only on Home and in the sidebar today. |
| Add | A notification bell next to it (when Phase 5 is built). |  |
| Move | The light/dark toggle into the avatar menu. | It is a rarely used setting holding a prime spot. |
| Change | Search bar: align it with the content column and show a "/" shortcut hint. | It floats in the centre and lines up with nothing below it. |
| Fix | Logo alt text says "DevFlow". | Navbar.tsx and MobileNav.tsx still carry the course name. |

### Right-hand panel
_Based on: screenshots_

| Action | What | Why |
|---|---|---|
| Remove | The panel from Profile, Tags, Community and Saved. | "Top Questions" and "Popular Tags" repeat on every page; on the Tags page it duplicates the page itself. |
| Change | On the question page, replace it with "Related questions" and a small stats box (asked, viewed, answers). | Related content is what helps on that page. |
| Change | Top Questions rows: drop the chevrons and show the answer count at the left of each title. | The arrows carry no information. |
| Move | Tag counts next to their tag chip. | They float at the far right edge, detached from the tag they belong to. |

### Look and feel, everywhere
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Change | Primary colour from the #FF7000 gradient to flat #F06F42, with dark text on orange buttons. | Matches the new sign-in page. White text on this orange fails contrast. |
| Change | Page titles to the new serif display, with normal letter spacing. | "All Questions" and "All Users" are set so tight the letters nearly touch. |
| Change | Dark mode to one background colour with thin borders. | The centre column is pure black between dark-navy side panels, which makes a hard band. |
| Change | Tag chips to 12-13px lowercase with stronger contrast, one style everywhere. | They are tiny uppercase grey-blue on pale grey; the Tags page uses a different bold style. |
| Change | Every "Select a Filter" dropdown to show the active sort, with a "Sort:" label. | The placeholder hides what order the list is in. |
| Change | Dates to one format: relative ("6 days ago") with the exact date on hover. | Questions use relative dates; answers show "Feb 11, 2024, 4:38 PM". |
| Fix | "1 Votes" and "1 Answers". | Singular and plural. |
| Remove | The toast on every vote ("Upvote Successful", and a red one when removed). | Update the number instantly instead. Keep toasts for errors, save and delete. |
| Add | A confirmation step before delete. | The trash icon deletes immediately today. |
| Change | Icon-only controls (vote arrows, edit, delete, star) from 14-18px to 40-44px hit areas with tooltips. | They are hard to hit and unlabeled. |

### Home
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Remove | The in-page "Search for questions..." bar. | Two search bars show at once; the global one covers it. |
| Remove | The in-page "Ask a Question" button once it is in the top bar. |  |
| Move | The filter chips onto the title row as tabs, with a visible active state. | None of the four looks selected in the screenshot. |
| Rename | "Frequent" to "Most viewed"; hide "Recommended" until it works. | Frequent sorts by views. |
| Add | The question count next to the title. |  |
| Change | Question cards from about 230px tall to about 120px. | Only two cards fit on a screen today. |
| Move | Votes, answers and views to a column on the left of each card; the answers number turns solid green when an answer is accepted. | Lets people scan for answered questions. |
| Add | A two-line excerpt under each title. | The card shows no question content today. |
| Move | Tags and "author, time" onto one bottom row: tags left, author right. | Saves a full row per card. |
| Change | Titles to wrap to two lines. | The code cuts them off after one line. |
| Change | Pagination to page numbers or a "Load more" button. | It is Prev and Next only. |

### Question page
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Move | The title to the top of the page. | The author row sits above the title today. |
| Move | Voting to a vertical column left of the question body: up arrow, one net score, down arrow, save star. | The controls are tiny and tucked in the top right, with separate up and down boxes. |
| Fix | The line that reads "asked 6 days ago Votes". | Should read: Asked 6 days ago, Viewed 46 times, 3 answers. |
| Move | The author to a small card at the bottom right of the question (avatar, name, reputation). | Keeps the top for the question itself. |
| Add | An action row under the tags: Share, Follow, Edit, Flag. |  |
| Add | Comments under the question and under each answer. | Phase 3. |
| Change | Answers header to "3 Answers" on the left and "Sort: Highest score" on the right. |  |
| Add | An "Accepted" tick in the vote column of the accepted answer, pinned first. | Phase 3. |
| Move | "Generate AI answer" out of the answer editor into its own labelled card above the human answers. | An AI draft pasted into the human editor gets posted as if a person wrote it. |
| Change | The answer editor to a one-line "Write your answer" box that expands on click. | Readers scroll past a 350px editor today. |
| Add | A copy button and language label on code blocks. |  |

### Ask question page
_Based on: code only; no screenshot_

| Action | What | Why |
|---|---|---|
| Add | A "How to ask a good question" panel on the right, in place of the generic panel. |  |
| Add | "Similar questions" under the title field as the person types. | Phase 7. |
| Add | A preview tab on the editor. |  |
| Change | Tag input to suggest existing tags and show "2 of 3". | Tags are free text today, which creates duplicates. |
| Add | A live character counter on the body. | The 100-character minimum only shows as an error after submit. |

### Profile
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Move | Reputation into the header next to the name ("220 reputation"); remove the "Stats - 220" heading. | The number has no label today. |
| Change | The four large stat cards into one compact strip: Reputation, Questions, Answers, Views. Show badges as one small row of three medals. | Three cards showing "0" dominate the page. |
| Add | Progress toward the next badge ("5 more answers for Bronze"). |  |
| Rename | Tabs "Top Posts / Answers" to "Questions (5) / Answers (5)". |  |
| Move | Edit and delete on each card into a "..." menu. | Two small icons sit next to the title, and delete has no confirmation. |
| Change | The "Portfolio" link to show the site's domain; add a GitHub link. |  |

### Community
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Rename | Page title "All Users" to "Community". | The nav and the title disagree. |
| Change | User cards to compact rows, or a four-column grid, showing reputation and answer count. | Each card is about 320px tall and shows only a name, handle and three tags. |
| Change | Default sort to Top contributors. |  |
| Remove | The seed users with photos of celebrities and game characters. |  |

### Tags
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Fix | Counts that read "4+ Questions" and "1+ Questions". | Show the exact number. |
| Add | A two-line description and a Follow button on each card. | The cards are mostly empty. |
| Change | The grid from three wide cards to four shorter ones. |  |

### Saved
_Based on: screenshots_

| Action | What | Why |
|---|---|---|
| Add | A star on each card to remove it from Saved without opening the question. |  |
| Add | An empty state with a link to browse questions. |  |

### Jobs
_Based on: screenshots and code_

| Action | What | Why |
|---|---|---|
| Remove | The page and its nav item. | It adds nothing to this product, and its default view shows results such as "USE THIS APPLICATION FOR UNDEFINED POSITIONS". |

### Sign in and sign up

| Action | What | Why |
|---|---|---|
| Change | Replace the default Clerk screens with the new orange design. | Already designed. |

### Mobile
_Based on: code only; no screenshot_

| Action | What | Why |
|---|---|---|
| Add | A fixed bottom bar: Home, Search, Ask, Saved, Profile. | Navigation is behind a menu button below 640px. |
| Add | Popular tags as a row of chips at the top of Home. | The right-hand panel is hidden below 1280px, so tags disappear on phones and tablets. |
