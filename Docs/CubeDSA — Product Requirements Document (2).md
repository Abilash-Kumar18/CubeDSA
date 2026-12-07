# CubeDSA — Product Requirements Document

| Field | Value |
| --- | --- |
| Product | CubeDSA — Learn DSA by seeing your own code run |
| Version | 2.1 — FastAPI backend revision |
| Date | 04 December 2026 |
| Team | 2 developers |
| Status | Recommended baseline for implementation |

## 1. Product definition

CubeDSA is a web learning platform for data structures and algorithms. A learner studies a short concept, predicts what will happen, writes code, runs it against tests, inspects a step-by-step visual trace, receives progressive hints, and retries the task. The product should make the relationship between code, runtime state, correctness, and complexity visible.

The core product is not simply “LeetCode plus 3D.” Existing coding platforms demonstrate the value of searchable problem libraries, judging, curated study plans, and explanations. Existing visualizers demonstrate the value of animation, stepping, custom inputs, and execution traces. CubeDSA’s defensible opportunity is to join these into a mastery-oriented loop with diagnostic feedback and learning history.

**One-line pitch:** *A guided DSA workspace where learners can write code, see their own data structures change, understand errors through hints, and build lasting mastery.*

### Product principles

1. **Learning before answer delivery.** AI and editorial content should help the learner reason, not immediately reveal a complete solution.

1. **The learner’s code is the primary object.** Visualizations should show the submitted implementation when technically supported, with a clear fallback to canonical demonstrations when it is not.

1. **Mastery is more than acceptance.** Track understanding, implementation, debugging, complexity reasoning, retention, and timed performance separately.

1. **Small, coherent content beats a large shallow catalogue.** A two-person team should launch a complete path with fewer problems rather than promise 120 polished problems immediately.

1. **2D is the reliable default; 3D is an enhancement.** The experience must work on modest laptops, touch devices, reduced-motion settings, and keyboard-only navigation.

## 2. Problem statement

Beginners often switch between a tutorial, a visualizer, a coding judge, a complexity reference, and an AI chatbot. These tools solve different parts of the problem but do not preserve a shared learning context.

The main problems are:

- **Concept and implementation are disconnected.** A learner may understand a diagram but not understand why their own code fails.

- **Pass/fail feedback is insufficient.** A wrong answer or runtime error rarely explains the misconception, failing edge case, invariant, or complexity problem in beginner-friendly terms.

- **Visualization is usually prebuilt.** Many visualizers animate canonical operations or require special instrumentation. They do not automatically visualize arbitrary student code.

- **Roadmaps are often static.** A list of topics does not diagnose prerequisites, select the next best exercise, or schedule review after the learner forgets.

- **AI can remove the learning step.** Full generated solutions can encourage copying rather than debugging and independent reproduction.

- **Complexity is taught as notation.** Learners need operation counters, input-growth experiments, and plain-language reasoning, with results clearly labelled as empirical estimates rather than proofs.

### Evidence and competitor corrections

The competitor review supports these observations, but several claims in the original draft need to be narrowed:

- LeetCode, HackerRank, NeetCode, and AlgoMonster document strong practice, judging, curated paths, explanations, and interview-oriented workflows. Those features should not automatically be described as a complete beginner-to-advanced curriculum or adaptive mastery system. [1] [2] [3] [4]

- VisuAlgo and USFCA provide rich algorithm-specific animation and quizzes, but they are not equivalent to an integrated editor, arbitrary user-code judge, and learner mastery platform. [5] [6]

- Python Tutor provides execution tracing for supported languages and runtime state, but it is not a DSA problem curriculum with CubeDSA’s problem, progress, and hint model. [7]

- Algorithm Visualizer uses explicit tracer instrumentation. CubeDSA must not promise automatic visualization of arbitrary code in every language. [8]

- Premium features vary across competitors. CubeDSA must explicitly define a useful free tier instead of assuming advanced content, analytics, AI, or sync will be free. [1] [3]

## 3. Goals and non-goals

### MVP goals

The first release should:

1. Support registration, login, learner preferences, and progress persistence.

1. Offer one polished Python-first learning path with approximately 25–30 original problems and 8–10 patterns.

1. Support a searchable problem library with topic, pattern, difficulty, and status filters.

1. Provide sample runs, hidden-test submissions, standard verdicts, and submission history.

1. Provide canonical visualizations for core structures and algorithms.

1. Provide Python trace visualization for a constrained subset of user code, with explicit limitations and truncation.

1. Provide a four-level hint ladder and AI error explanation that can be disabled completely.

1. Show operation counters and complexity guidance without claiming that a small runtime sample proves Big-O.

1. Provide a path dashboard with progress, weak areas, review queue, and recent activity.

1. Meet baseline security, accessibility, observability, and abuse-control requirements.

### Post-MVP goals

- JavaScript support, followed by a deliberate language decision for C++ or Java.

- 60–120 problems only after content authoring, tests, and feedback quality are proven.

- Spaced repetition and a stronger diagnostic skill model.

- Educator/cohort workflows, assignments, rubric review, and progress export.

- Timed interview mode, contests, leaderboard, projects, and portfolio evidence.

- Advanced structures such as segment trees, Fenwick trees, flow, and complex string algorithms.

### Non-goals for v1

- A general-purpose IDE or production code-hosting platform.

- Automatic visualization of every Python construct or every user-defined object.

- A high-scale public judge with dozens of languages.

- A social network, open discussion forum, or real-time collaborative editor.

- A claim that AI-generated complexity analysis is a formal proof.

- Copying problem statements, editorials, illustrations, or proprietary datasets from other platforms. Write original content and verify licenses for any adapted open-source visualizations.

## 4. Users and use cases

### Primary users

- **Beginner learner:** needs foundations, visual explanation, safe experimentation, and error explanations.

- **University student:** needs curriculum-aligned practice, complexity reasoning, and repeatable visual traces.

- **Interview learner:** needs patterns, timed practice, hidden tests, and post-attempt review.

### Secondary users, post-MVP

- **Instructor:** assigns a path, reviews progress, and checks reasoning.

- **Content author/admin:** creates problems, tests, lessons, patterns, traces, and hint ladders.

### Representative user stories

- As a beginner, I can open an array lesson, predict the next operation, run a small input, and step through the state change.

- As a learner, I can submit my own code and see the first failing test, relevant input, error category, and a hint that does not reveal the full answer.

- As a learner, I can ask AI to explain an error, but I can keep AI off and use the complete core product without it.

- As an interview learner, I can switch to timed practice and later return to a learning review with hints and visualization.

- As an administrator, I can create a problem with public and hidden tests, publish it, and verify its reference solution before learners see it.

## 5. Core learning loop

```
Choose goal or path
  -> Read concept and complexity target
  -> Predict a state change / answer a checkpoint
  -> Run canonical demo or custom input
  -> Write and run code
  -> Submit to tests
  -> Inspect verdict, failing case, trace, variables, and counters
  -> Request progressive hint or error explanation
  -> Retry independently
  -> Complete reflection/mastery check
  -> Add item to review queue
```

Each problem should have:

- learning objectives;

- prerequisites and pattern tags;

- a short concept explanation;

- examples and edge cases;

- a canonical visualization or trace;

- starter code and a function signature;

- visible sample tests and protected hidden tests;

- curated hints L1–L3 and an optional explicit L4 snippet;

- expected time and space complexity;

- a post-solve explanation and one or more follow-up questions;

- a learner reflection or prediction check.

## 6. Functional requirements

### 6.1 Account and preferences

- Email/password authentication with Argon2id password hashing.

- Optional OAuth only after the core auth flow is stable.

- Short-lived access token and rotating refresh token; refresh tokens stored hashed and revocable.

- Preferences: language, theme, reduced motion, low-power visualization, AI default, and privacy settings.

- Account deletion and data export plan before public launch.

### 6.2 Content discovery

- Search by title, topic, pattern, difficulty, status, estimated time, and learning objective.

- Problem cards show prerequisites, estimated time, status, supported language, visualization availability, and AI availability.

- Path view shows completed, active, recommended, review-due, and locked nodes.

- Do not unlock solely by solved count; allow prerequisite overrides for experienced learners.

### 6.3 Problem workspace

- Problem statement, examples, constraints, objectives, hints, editorial, and submissions in separate tabs.

- Monaco editor with starter code, autosave, reset, syntax diagnostics, and language selector.

- Run visible samples or custom input.

- Submit to protected tests.

- Console displays compile error, runtime error, timeout, memory limit, wrong answer, accepted, and infrastructure error distinctly.

- For wrong answers, show the first useful failure and a safe explanation; do not expose all hidden tests.

- Visualize button invokes trace mode only for supported language/code/input combinations.

- Re-visualize a past submission when its trace is retained or can be safely regenerated.

### 6.4 Visualization

The renderer must expose a common frame contract and support 2D and 3D views. 2D is the default for dense traces and small screens.

Required controls: play, pause, previous, next, restart, end, speed, scrubber, frame count, keyboard shortcuts, and reduced-motion behavior.

Required panels: source-line highlight, step explanation, variables, call stack, structure state, operation counters, and truncation notice.

Supported MVP views:

- array/string;

- linked list;

- stack/queue;

- binary tree/BST;

- heap;

- graph with BFS/DFS;

- hash map;

- recursion/call stack;

- DP table for selected problems.

Trace limitations must be visible: maximum steps, maximum rendered elements, supported constructs, timeout, and whether the frame is user-code-derived or canonical.

### 6.5 Execution and judging

- Run mode is for samples/custom input and may use a shorter limit.

- Submit mode uses protected tests and stronger resource limits.

- Each execution receives a job ID and is processed asynchronously.

- The API stores status and results; the frontend subscribes by polling with backoff or SSE. WebSockets are not required for the MVP.

- Use a dedicated sandbox runner. A hosted or self-managed Judge0/Piston-style service may be used as an execution component, but it must be isolated from the API/database network and evaluated for current security, kernel, cgroup, and maintenance requirements before production use.

- Disable network, filesystem escape, process spawning, fork bombs, excessive output, and unrestricted resource use.

- Never execute learner code inside the FastAPI process.

Recommended initial limits:

- source size: 64 KB;

- output: 64 KB;

- run timeout: 2 seconds for MVP problems;

- memory: 256 MB subject to runner validation;

- trace steps: 2,000;

- rendered elements per structure: 50;

- one active execution per user in MVP;

- rate limit: 30 runs/minute and 10 submissions/minute, adjusted from observed abuse.

### 6.6 AI mentor mode

AI is off by default and must not be required for the core product.

| Level | Behavior | Full solution allowed? |
| --- | --- | --- |
| L1 — Nudge | One guiding question or observation | No |
| L2 — Explain | Explain an error, failing edge case, or relevant line | No complete solution |
| L3 — Approach | Name a pattern, give pseudocode, identify invariant and complexity target | No complete implementation |
| L4 — Small fix | A narrowly scoped snippet or explicit comparison after confirmation | Only after explicit confirmation |

Guardrails:

- send only the minimum problem, code, verdict, trace summary, and recent context required;

- redact secrets and reject suspicious prompt-injection content in problem/code fields where possible;

- cap message size, conversation length, and daily quota;

- require the learner to choose a hint level;

- detect and reject excessive code output at L1–L3;

- label AI complexity statements as estimates unless derived from curated metadata;

- record AI usage for product analytics without storing more code than necessary;

- provide “AI off” and “report feedback” controls;

- run automated tests against representative prompts to detect solution leakage.

Use a provider interface so Gemini can be replaced without changing domain modules. Avoid coupling the product to one model provider or one prompt format. FastAPI is recommended here because the first release is Python-first: the trace harness, execution adapters, AI SDKs, and worker code can share Python tooling instead of crossing a TypeScript/Python boundary.

### 6.7 Progress and mastery

Track these dimensions separately:

- concept checkpoint accuracy;

- prediction/tracing accuracy;

- implementation correctness;

- debugging ability;

- complexity reasoning;

- hint dependence;

- retention/review performance;

- timed performance.

The first release may use transparent heuristics rather than a complex ML model. A recommendation should explain itself, for example: “Review two-pointer invariants because your last three attempts passed samples but failed duplicate and boundary cases.”

## 7. Required content: algorithms and data structures

### MVP content matrix

| Area | MVP coverage | Implementation/visual requirement |
| --- | --- | --- |
| Arrays and strings | traversal, insertion/deletion model, prefix sum, two pointers, sliding window | index highlights, window boundaries, counters |
| Linked lists | singly list, reversal, fast/slow pointers | node identity, next pointers, pointer movement |
| Stack and queue | valid parentheses, monotonic stack introduction, queue/BFS support | push/pop/front, underflow/overflow explanation |
| Hashing | frequency map, two-sum style lookup, collision concept demo | buckets, key lookup, collision explanation |
| Sorting/searching | linear search, binary search, insertion sort, merge sort, quicksort concept | comparisons, swaps, partitions, recurrence note |
| Trees | binary tree traversal, BST search/insert, height | node visits, recursion stack, invariant checks |
| Heaps | min-heap operations, top-K pattern | heap array plus tree representation, sift operations |
| Graphs | adjacency list, BFS, DFS, connected components | visited state, queue/stack, edge traversal |
| Dynamic programming | Fibonacci/Climbing Stairs, 0/1 Knapsack or Coin Change | table fill, state definition, transition explanation |

### Post-MVP coverage

- AVL and red-black trees;

- trie;

- union-find and Kruskal;

- topological sorting;

- Dijkstra and minimum spanning tree;

- interval and greedy patterns;

- LIS, LCS, edit distance;

- monotonic queue;

- segment tree and Fenwick tree;

- KMP/Rabin–Karp;

- bit manipulation and sieve;

- flow, matching, and advanced graph topics.

### Pattern path

The initial path should use 8–10 patterns: complexity and invariants, prefix sum, two pointers, sliding window, binary search, linked-list reversal/fast-slow pointers, BFS/DFS, hashing, heap/top-K, and introductory 1D dynamic programming.

A later path can add monotonic stack, intervals, backtracking, union-find, topological sort, greedy, trie, bit manipulation, and 2D/knapsack DP.

### Complexity model

Each content item includes curated expected complexity. Runtime counters and input-growth experiments are educational evidence, not proofs. The UI must distinguish:

- **Curated complexity:** author-reviewed expected Big-O.

- **Observed counters:** operations recorded in this run.

- **Empirical pattern:** a heuristic comparison across generated input sizes.

- **AI estimate:** model-generated explanation, clearly labelled and never authoritative over curated content.

## 8. Technical recommendation

### Recommended stack

#### Why FastAPI is suitable for CubeDSA

FastAPI is the recommended backend for CubeDSA because the MVP is Python-first and the backend must work closely with Python code execution, tracing, AST inspection, AI SDKs, and background workers. It provides asynchronous HTTP endpoints, automatic OpenAPI documentation, Pydantic validation, dependency injection through dependencies, and straightforward testing with Pytest. It also lets the team reuse Python utilities between the trace worker and backend services.

This does not mean FastAPI executes untrusted learner code inside the API. The API remains a control plane; all learner code runs in an isolated runner.

The trade-off is that the frontend can no longer share TypeScript DTO definitions directly with the backend. The solution is to generate TypeScript client types from FastAPI’s OpenAPI document during CI.


| Layer | Recommendation | Rationale |
| --- | --- | --- |
| Frontend | React 19, Vite, TypeScript | Matches the existing codebase and supports a fast component workflow |
| Rendering | React Three Fiber/drei plus Canvas/SVG/HTML 2D fallback | 3D supports the brand; 2D supports performance, accessibility, and mobile |
| Editor | Monaco Editor | Mature code-editing experience with language services |
| State/data | TanStack Query + Zustand | Server cache and local visualization/editor state remain separate |
| Styling | Tailwind CSS or the existing design system | Fast, consistent UI iteration |
| Backend | FastAPI modular monolith | Python fits the Python-first execution/tracing workflow; async APIs, automatic OpenAPI, Pydantic validation, and low-friction AI/worker integration |
| Database | PostgreSQL + SQLAlchemy 2 + Alembic | Strong relational model with explicit Python types, async database access through `asyncpg`, and versioned migrations; JSONB handles trace metadata and authored examples |
| Cache/queue | Redis + Celery | Execution jobs, retries, rate limiting, short-lived session state, and quotas; Celery is mature in Python worker environments |
| Code runner | Isolated Judge0/Piston-style runner or dedicated sandbox service | Do not build code isolation inside FastAPI; validate deployment security before launch |
| AI | Gemini behind `AiProvider` interface | Preserves the existing integration while allowing future providers |
| Contracts | Pydantic models + generated OpenAPI client types | FastAPI validates backend payloads; the frontend consumes generated TypeScript types from the OpenAPI schema |
| Testing | Pytest, Vitest, Playwright | Unit tests for engines and services, API tests, worker tests, and critical E2E flows |
| Operations | Docker Compose locally, GitHub Actions, managed Postgres/Redis, separate runner host | Keep the runner isolated and keep deployment simple for a two-person team |

**Database decision:** PostgreSQL is preferred over MongoDB because CubeDSA has many relationships and transactional flows: users to submissions, problems to tests, problems to patterns, users to progress, and paths to nodes. SQLAlchemy provides explicit relational models and transaction handling, while JSONB is appropriate for examples, localized content, trace frames, and flexible authored metadata. Alembic provides versioned schema migrations. JSONB should not replace relational columns needed for filtering, constraints, and reporting.

## 9. Architecture

```
React/Vite frontend
  ├─ pages and feature components
  ├─ Monaco editor and local draft state
  ├─ canonical TypeScript engines
  ├─ trace frame renderer: 2D / 3D
  └─ typed API/SSE client
          │ HTTPS REST + SSE
          ▼
FastAPI API modular monolith
  ├─ Auth / Users
  ├─ Content: Topics / Patterns / Problems / Paths
  ├─ Submissions / Progress
  ├─ Trace orchestration
  ├─ AI gateway and guardrails
  ├─ Admin and audit
  └─ Health / metrics / common security
          │
          ├─ SQLAlchemy ───── PostgreSQL
          ├─ Celery ────────── Redis
          ├─ Execution job ── isolated runner service
          ├─ Trace job ────── isolated trace worker
          └─ AI provider ──── Gemini or replacement provider
```

### Execution flow

1. The frontend validates basic input and sends a run or submit request.

1. FastAPI authenticates, authorizes, validates the Pydantic request model, applies rate limits, creates a submission, and enqueues a Celery task.

1. The worker sends only the required code, language, harness, and test input to the isolated runner.

1. The worker normalizes output, runtime, memory, and errors into a standard result.

1. The API persists the result and emits a status update through SSE or supports status polling.

1. Progress, activity, and recommendation signals update transactionally after the final verdict.

### Trace flow

```
User code + selected input
  -> FastAPI/Pydantic trace request validation
  -> isolated Python trace worker
  -> line/locals/call-stack events
  -> type detector and DS adapter
  -> bounded VizStep frames
  -> canonical frame contract
  -> 2D/3D renderer and playback controls
```

The first trace implementation should support explicit conventions and a documented subset, not attempt perfect semantic understanding of arbitrary code. When detection is ambiguous, show line/locals/call-stack tracing and a “generic runtime trace” label instead of inventing a data-structure model.

## 10. Shared visualization contract

```
export type StructureKind =
  | 'array' | 'linked-list' | 'stack' | 'queue'
  | 'tree' | 'graph' | 'heap' | 'hash-map' | 'dp-table';

export interface VizStep {
  id: number;
  sourceLine?: number;
  operation:
    | 'compare' | 'swap' | 'visit' | 'push' | 'pop'
    | 'insert' | 'delete' | 'assign' | 'call' | 'return' | 'message';
  structures: Record<string, StructureSnapshot>;
  highlights: Array<{ ids: string[]; kind: 'active' | 'visited' | 'swap' | 'found' | 'error' }>;
  locals: Record<string, unknown>;
  callStack: Array<{ functionName: string; line?: number; args?: Record<string, unknown> }>;
  counters: { comparisons: number; swaps: number; visits: number; operations: number };
  explanation: string;
  source: 'canonical' | 'user-trace' | 'generic-trace';
  truncated?: { reason: string; limit: number };
}
```

Canonical engines should be pure, deterministic generators, for example:

```
function* mergeSort(values: number[]): Generator<VizStep> { /* ... */ }
```

The frontend registry should map a stable `vizEngineKey` to an engine, input schema, supported operations, and renderer type. Backend traces should be adapted into the same frame contract so the UI does not need separate playback implementations.

## 11. Database schema

The following is a logical schema. Use SQLAlchemy models and Alembic migrations for implementation. Hidden test inputs and expected outputs must not be returned by learner-facing endpoints.

```mermaid
erDiagram
  USERS ||--o{ SUBMISSIONS : creates
  USERS ||--o{ USER_PROBLEM_PROGRESS : tracks
  USERS ||--o{ REFRESH_TOKENS : owns
  USERS ||--o{ AI_SESSIONS : opens
  PROBLEMS ||--o{ TEST_CASES : contains
  PROBLEMS ||--o{ SUBMISSIONS : receives
  SUBMISSIONS ||--o{ SUBMISSION_RESULTS : produces
  PROBLEMS }o--o{ PATTERNS : tagged
  PROBLEMS }o--o{ TOPICS : tagged
  LEARNING_PATHS ||--o{ PATH_NODES : contains
  PATH_NODES }o--o| PROBLEMS : references
  PATH_NODES }o--o| PATTERNS : references
  AI_SESSIONS ||--o{ AI_MESSAGES : contains
  USERS ||--o{ DAILY_ACTIVITY : records
```

### Core tables

```sql
CREATE TYPE user_role AS ENUM ('USER', 'ADMIN', 'INSTRUCTOR');
CREATE TYPE difficulty AS ENUM ('EASY', 'MEDIUM', 'HARD');
CREATE TYPE submission_mode AS ENUM ('RUN', 'SUBMIT', 'TRACE');
CREATE TYPE verdict AS ENUM ('PENDING', 'RUNNING', 'AC', 'WA', 'TLE', 'MLE', 'RE', 'CE', 'IE');
CREATE TYPE progress_status AS ENUM ('TODO', 'IN_PROGRESS', 'SOLVED', 'REVIEW_DUE');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email CITEXT UNIQUE NOT NULL,
  username VARCHAR(30) UNIQUE NOT NULL,
  password_hash TEXT,
  role user_role NOT NULL DEFAULT 'USER',
  avatar_url TEXT,
  preferred_language VARCHAR(20) NOT NULL DEFAULT 'python',
  ai_mode_default BOOLEAN NOT NULL DEFAULT FALSE,
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  low_power_visualization BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE TABLE topics (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(60) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE patterns (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(80) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  summary TEXT NOT NULL,
  when_to_use TEXT,
  invariant TEXT,
  expected_complexity JSONB,
  template_code JSONB,
  viz_engine_key VARCHAR(100),
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE problems (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(120) UNIQUE NOT NULL,
  title VARCHAR(180) NOT NULL,
  statement_md TEXT NOT NULL,
  objectives JSONB NOT NULL,
  constraints_md TEXT,
  examples JSONB NOT NULL DEFAULT '[]',
  starter_code JSONB NOT NULL,
  function_signature JSONB,
  expected_complexity JSONB NOT NULL,
  hints JSONB NOT NULL DEFAULT '[]',
  editorial_md TEXT,
  viz_engine_key VARCHAR(100),
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE problem_topics (
  problem_id INT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  topic_id INT NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  PRIMARY KEY (problem_id, topic_id)
);

CREATE TABLE problem_patterns (
  problem_id INT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  pattern_id INT NOT NULL REFERENCES patterns(id) ON DELETE CASCADE,
  PRIMARY KEY (problem_id, pattern_id)
);

CREATE TABLE test_cases (
  id BIGSERIAL PRIMARY KEY,
  problem_id INT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  input JSONB NOT NULL,
  expected_output JSONB NOT NULL,
  is_sample BOOLEAN NOT NULL DEFAULT FALSE,
  is_hidden BOOLEAN NOT NULL DEFAULT TRUE,
  weight INT NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id INT NOT NULL REFERENCES problems(id),
  language VARCHAR(20) NOT NULL,
  source_code TEXT NOT NULL,
  mode submission_mode NOT NULL,
  verdict verdict NOT NULL DEFAULT 'PENDING',
  runtime_ms INT,
  memory_kb INT,
  passed INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  error_code VARCHAR(40),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_submissions_user_problem_time
  ON submissions(user_id, problem_id, created_at DESC);

CREATE TABLE submission_results (
  id BIGSERIAL PRIMARY KEY,
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  test_case_id BIGINT REFERENCES test_cases(id),
  verdict verdict NOT NULL,
  actual_output TEXT,
  stderr TEXT,
  runtime_ms INT,
  memory_kb INT,
  failure_category VARCHAR(50)
);

CREATE TABLE user_problem_progress (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id INT NOT NULL REFERENCES problems(id) ON DELETE CASCADE,
  status progress_status NOT NULL DEFAULT 'TODO',
  attempts INT NOT NULL DEFAULT 0,
  hints_used INT NOT NULL DEFAULT 0,
  best_runtime_ms INT,
  mastery JSONB NOT NULL DEFAULT '{}',
  next_review_at TIMESTAMPTZ,
  solved_at TIMESTAMPTZ,
  notes TEXT,
  PRIMARY KEY (user_id, problem_id)
);

CREATE TABLE learning_paths (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(80) UNIQUE NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT,
  level VARCHAR(30) NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE path_nodes (
  id SERIAL PRIMARY KEY,
  path_id INT NOT NULL REFERENCES learning_paths(id) ON DELETE CASCADE,
  position INT NOT NULL,
  node_type VARCHAR(30) NOT NULL,
  problem_id INT REFERENCES problems(id),
  pattern_id INT REFERENCES patterns(id),
  title VARCHAR(180) NOT NULL,
  prerequisite_node_id INT REFERENCES path_nodes(id),
  UNIQUE(path_id, position)
);

CREATE TABLE ai_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  problem_id INT REFERENCES problems(id),
  hint_level SMALLINT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ai_messages (
  id BIGSERIAL PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES ai_sessions(id) ON DELETE CASCADE,
  role VARCHAR(12) NOT NULL,
  content TEXT NOT NULL,
  code_snapshot_hash CHAR(64),
  token_count INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE daily_activity (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  solved INT NOT NULL DEFAULT 0,
  runs INT NOT NULL DEFAULT 0,
  trace_count INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
```

Additional recommendations:

- Keep refresh tokens hashed and revoke them on logout or suspicious rotation.

- Consider encrypting source code at rest or defining a retention policy for old submissions.

- Keep trace frames in object storage or a short-lived cache when they are large; store only metadata and a reference in PostgreSQL.

- Add an audit log for admin content changes and AI policy changes.

- Use separate admin service queries for hidden tests; never serialize hidden inputs in a learner response.

- Add foreign-key indexes for every high-volume relation and test query plans before launch.

Suggested Redis keys:

```
bull:execution
bull:trace
rl:run:{userId}
rl:submit:{userId}
rl:ai:{userId}
ai:quota:{userId}:{yyyy-mm-dd}
submission:status:{submissionId}
trace:{codeHash}:{inputHash}:{engineVersion}
```

## 12. API design

Base path: `/api/v1`.

### Authentication

```
POST   /auth/register
POST   /auth/login
POST   /auth/refresh
POST   /auth/logout
GET    /users/me
PATCH  /users/me/preferences
DELETE /users/me
```

### Content

```
GET    /topics
GET    /patterns
GET    /patterns/:slug
GET    /paths
GET    /paths/:slug
GET    /problems?q=&topic=&pattern=&difficulty=&status=
GET    /problems/:slug
```

### Execution and submissions

```
POST   /problems/:slug/run
POST   /problems/:slug/submit
GET    /submissions/:id
GET    /submissions/:id/status
GET    /submissions?problem=&page=
POST   /submissions/:id/trace
GET    /submissions/:id/trace
```

Example submit request:

```json
{
  "language": "python",
  "sourceCode": "def solve(nums): ...",
  "mode": "SUBMIT"
}
```

Example normalized status response:

```json
{
  "submissionId": "uuid",
  "status": "AC",
  "passed": 8,
  "total": 8,
  "runtimeMs": 42,
  "memoryKb": 18432,
  "failure": null
}
```

### Progress and AI

```
GET    /progress/summary
GET    /progress/review-queue
GET    /progress/activity
PUT    /progress/problems/:problemId/notes
POST   /bookmarks/:problemId
DELETE /bookmarks/:problemId
POST   /ai/sessions
POST   /ai/sessions/:id/messages       # SSE response
POST   /ai/explain-error               # SSE response
POST   /ai/complexity                  # curated/estimated response
```

Use a standard error shape:

```json
{
  "statusCode": 422,
  "code": "TRACE_UNSUPPORTED",
  "message": "This code uses a construct not supported by trace mode.",
  "details": {"fallback": "GENERIC_TRACE"}
}
```

FastAPI publishes the OpenAPI document at `/docs`. All request bodies, query parameters, and response payloads must use Pydantic models and runtime validation. Generate the frontend client from this OpenAPI document so the separate TypeScript frontend stays type-safe.

## 13. Recommended folder structure

```
CubeDSA/
├── package.json
├── pnpm-workspace.yaml
├── docker-compose.yml
├── .env.example
├── README.md
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/                    # router, providers, app shell
│       ├── pages/                  # route-level composition only
│       ├── features/
│       │   ├── auth/
│       │   ├── dashboard/
│       │   ├── learning-path/
│       │   ├── problems/
│       │   ├── workspace/
│       │   ├── submissions/
│       │   ├── profile/
│       │   ├── ai-mentor/
│       │   └── admin/
│       ├── components/
│       │   ├── ui/
│       │   ├── layout/
│       │   └── feedback/
│       ├── visualizer/
│       │   ├── renderers/           # 2D/3D array, list, tree, graph, DP
│       │   ├── controls/
│       │   ├── panels/
│       │   └── VizCanvas.tsx
│       ├── engine/
│       │   ├── algorithms/
│       │   ├── generators/
│       │   ├── adapters/
│       │   ├── detectors/
│       │   └── registry.ts
│       ├── services/                # typed API, SSE, auth client
│       ├── stores/                  # editor, visualizer, preferences
│       ├── hooks/
│       ├── types/
│       ├── utils/
│       └── main.tsx
├── backend/
│   ├── db/
│   │   ├── models.py
│   │   ├── session.py
│   │   ├── migrations/          # Alembic migrations
│   │   └── seed.py
│   ├── workers/
│   │   ├── celery_app.py
│   │   ├── trace_tasks.py
│   │   └── execution_tasks.py
│   ├── app/
│   │   ├── main.py                 # FastAPI application
│   │   ├── config.py               # Pydantic settings
│   │   ├── dependencies.py
│   │   ├── middleware/
│   │   ├── common/                 # auth, errors, rate limits
│   │   ├── api/                    # versioned routers
│   │   ├── schemas/                # Pydantic request/response models
│   │   ├── services/
│   │   └── modules/
│   │       # domain modules below
│   │       ├── auth/
│   │       ├── users/
│   │       ├── content/
│   │       ├── problems/
│   │       ├── paths/
│   │       ├── submissions/
│   │       ├── execution/
│   │       ├── trace/
│   │       ├── ai/
│   │       ├── progress/
│   │       ├── admin/
│   │       └── health/
│   └── tests/
│       ├── api/
│       ├── services/
│       └── workers/
├── shared/
│   ├── openapi/
│   │   └── cube-dsa.openapi.json    # generated from FastAPI
│   └── types/                       # generated TypeScript API client
├── contracts/
│   ├── viz-step.schema.json
│   └── api-errors.md
├── content/
│   ├── topics/
│   ├── patterns/
│   ├── problems/
│   └── paths/
├── runner/
│   ├── harnesses/
│   ├── policies/
│   └── README.md
├── infra/
│   ├── docker/
│   ├── nginx/
│   ├── monitoring/
│   └── ci/
└── docs/
    ├── architecture.md
    ├── content-authoring.md
    ├── trace-support-matrix.md
    └── threat-model.md
```

The current Express backend can be migrated incrementally: move routes into FastAPI routers, request/response DTOs into Pydantic schemas, business logic into Python service modules, background work into Celery tasks, and the current Gemini integration behind an `AiProvider` interface. The frontend can continue consuming the API through generated OpenAPI TypeScript types.

## 14. Website pages and components

### Public pages

**Landing — ****`/`**

Purpose: explain the product and let a visitor try a safe mini-demo without an account.

Components: `Navbar`, `Hero`, `InteractiveDemo`, `FeatureGrid`, `LearningLoop`, `PatternPreview`, `TrustAndSafety`, `Footer`.

The demo should use a deterministic canonical engine, not arbitrary unauthenticated code execution.

**Login/Register — ****`/login`****, ****`/register`**

Components: `AuthForm`, `PasswordRules`, `OAuthButtons` when enabled, `ConsentLinks`, `AuthErrorState`.

**Public visualizer lab — ****`/visualizer`**

Components: `AlgorithmPicker`, `InputEditor`, `VizCanvas`, `PlaybackControls`, `StepExplanation`, `ComplexityCard`, `ViewToggle`, `KeyboardHelp`.

Allow canonical demos without login; require login to save progress.

### Learner pages

**Dashboard — ****`/dashboard`**

Purpose: provide the learner's daily starting point, navigation to the rest of CubeDSA, monthly learning activity, new content, and recently completed work.

Components:

- `DashboardShell` — authenticated page layout and responsive grid.
- `DashboardNavbar` — navigation to Dashboard, Learning Paths, Patterns, Problems, Visualizer, Submissions, Profile, and Settings.
- `SidebarNavigation` — desktop navigation with active-route state and mobile drawer equivalent.
- `ContinueLearningCard` — resumes the last incomplete pattern or problem.
- `ReviewQueueCard` — shows problems due for review and the next recommended action.
- `MonthlyProgressCalendar` — calendar grid showing runs, submissions, solved problems, visualizations, and review activity by day.
- `CalendarDayCell` — accessible day-level activity state with tooltip/details panel.
- `ProgressSummary` — concept mastery, problems solved, patterns covered, and review completion.
- `NewProblemsAndUpdates` — newly published problems, updated explanations, new visualizations, and content notices.
- `RecentlyCompletedProblems` — latest accepted or completed problems with difficulty, pattern, date, and re-open action.
- `SkillMap` — progress by topic and pattern, separate from streaks.
- `DailyPracticeCard` — optional daily recommendation.
- `RecentSubmissions` — latest attempts with verdict and link to submission details.
- `AIUsageCard` — AI usage and remaining quota when AI mode is enabled.
- `NotificationBell` — important account, content, or execution notices.

Do not make streak the main metric. Show mastery and review debt alongside activity.

**Learning path — ****`/paths/:slug`**

Components: `PathHeader`, `PathMap`, `LevelTabs`, `NodeCard`, `PrerequisiteDrawer`, `ReviewBadge`, `ProgressSummary`.

**Pattern detail — ****`/patterns/:slug`**

Components: `PatternIntro`, `WhenToUse`, `InvariantCard`, `WorkedExample`, `PatternVisualizer`, `TemplateCodeTabs`, `ComplexityTable`, `CheckpointQuiz`, `RelatedProblems`.

**Problem list — ****`/problems`**

Components: `SearchBox`, `FilterBar`, `ProblemTable`, `DifficultyBadge`, `StatusBadge`, `PatternBadge`, `ReviewDueBadge`, `Pagination`.

**Problem workspace — ****`/problems/:slug`**

Purpose: provide the complete solve, compile, submit, visualize, debug, and learn workflow in one page.

The main desktop layout is a resizable two-half workspace:

```text
ProblemWorkspace
├── Left half: Problem and Code
│   ├── ProblemHeader
│   ├── ObjectivePanel
│   ├── StatementTabs
│   ├── CodeEditor
│   ├── LanguageSelect
│   ├── DraftAutosave
│   ├── CompileRunSubmitBar
│   ├── CustomInputPanel
│   └── SubmissionHistory
└── Right half: Execution and Learning Feedback
    ├── ConsolePanel
    ├── FailedTestCasesPanel
    ├── CodeVisualizer
    ├── VisualizationFlowControls
    ├── ComplexityPanel
    ├── RuntimeRankingPanel
    ├── HintLadder
    ├── AiMentorPanel
    └── ReflectionForm
```

Components and requirements:

- `ProblemHeader` — problem title, difficulty, topic/pattern tags, estimated time, bookmark, and status.
- `ObjectivePanel` — learning objectives, prerequisite knowledge, and target complexity.
- `StatementTabs` — description, examples, constraints, hints, editorial, and submissions.
- `CodeEditor` — Monaco editor with syntax highlighting, line numbers, starter code, reset, and keyboard shortcuts.
- `LanguageSelect` — initially Python; later languages must have their own supported-execution and tracing status.
- `DraftAutosave` — saves drafts locally and, for authenticated users, optionally to the server.
- `CompileRunSubmitBar` — separate actions for `Compile`, `Run`, `Submit`, and `Visualize`.
- `CompileStatus` — displays compiling, compile success, compile error, timeout, runtime error, and infrastructure error states.
- `CustomInputPanel` — allows safe custom input for Run mode only; it must not expose hidden tests.
- `ConsolePanel` — stdout, stderr, compile messages, runtime messages, and normalized execution metadata.
- `TestResultList` — visible sample results and aggregate hidden-test result.
- `FailedTestCasesPanel` — for sample tests, show input, expected output, actual output, and a diff; for hidden tests, show only safe failure category and synthesized guidance, never the real hidden input or expected output.
- `SubmissionHistory` — previous submissions for the current problem, with verdict, time, memory, and timestamp.
- `CodeVisualizer` — right-side visualization for supported compiled/executed code or a canonical fallback when user-code tracing is unavailable.
- `VisualizationFlowControls` — Forward, Backward, Play, Pause, Restart, End, speed control, timeline scrubber, and current-step indicator.
- `VariablesPanel` — local variables and selected values for the current frame.
- `CallStackPanel` — active function calls and return path.
- `ComplexityPanel` — curated expected complexity, observed operation counters, empirical input-growth result, and learner explanation.
- `RuntimeRankingPanel` — runtime percentile or rank compared with accepted submissions for the same problem and language. It must show sample size and must not present the ranking as proof of code quality.
- `HintLadder` — L1 nudge, L2 error explanation, L3 approach, and explicitly confirmed L4 small fix.
- `AiMentorPanel` — optional AI conversation, error explanation, quota, and report-feedback controls.
- `ReflectionForm` — asks what failed, which invariant applies, and whether the learner can explain the solution independently.
- `ResizableLayout` — supports the left/right split on desktop and stacked tabs/drawers on smaller screens.

The workspace must remain functional when AI is disabled, when visualization is unavailable, and when 3D is replaced by the accessible 2D renderer.

### Problem workspace user flow

```mermaid
flowchart LR
    A[Open Problem] --> B[Read Objectives and Constraints]
    B --> C[Write Code]
    C --> D{Action}
    D -->|Compile| E[CompileStatus]
    E -->|Compile error| F[Error message and line reference]
    F --> C
    E -->|Success| G[Ready to Run or Submit]
    D -->|Run| H[Samples or Custom Input]
    H --> I[Console and Test Results]
    I --> C
    D -->|Submit| J[Hidden Test Execution]
    J --> K{Verdict}
    K -->|Accepted| L[Complexity + Runtime Ranking]
    K -->|Failed| M[FailedTestCasesPanel]
    M --> N[Hint or AI Explanation]
    N --> C
    D -->|Visualize| O[Trace Worker]
    O --> P[Right-side CodeVisualizer]
    P --> Q[Forward / Backward / Play / Pause]
    Q --> R[Variables + Call Stack + Step Explanation]
    R --> C
    L --> S[Reflection and Progress Update]
    S --> T[Dashboard and Review Queue]
```

This is the core product page. It must remain usable with AI hidden and with the 3D panel switched to 2D.

**Submission history — ****`/submissions`**

Components: `SubmissionTable`, `VerdictBadge`, `SubmissionDetail`, `CodeViewer`, `DiffView`, `ReVisualizeButton`, `FailureSummary`.

**Profile — ****`/profile`**

Purpose: combine learning progress, problem statistics, pattern progress, and account controls in a clear profile experience.

Components:

- `ProfileHeader` — avatar, username, email visibility setting, join date, and profile edit action.
- `ProfileEditForm` — editable display name, username, avatar, bio, learning goal, and preferred language.
- `ProgressOverview` — total problems solved, attempts, accepted rate, visualizations completed, review completion, and current streak.
- `MonthlyActivityCalendar` — daily runs, submissions, solved problems, and visualization activity.
- `ProblemsSolvedSummary` — total solved with Easy/Medium/Hard breakdown and links to filtered problem lists.
- `ProblemTypeBreakdown` — solved problems grouped by topic/data structure such as arrays, trees, graphs, hashing, and dynamic programming.
- `PatternsSolvedSummary` — patterns started, patterns completed, and pattern mastery score.
- `CurrentPatternProgress` — current active pattern, completed concepts, solved problems, weak areas, and next recommended problem.
- `MasteryByTopic` — topic-level progress separate from raw solved count.
- `PatternProgress` — progress bars or cards for each learning pattern.
- `ActivityCalendar` — reusable calendar component for profile and dashboard.
- `Badges` — optional achievements based on learning milestones rather than only speed.
- `LearningGoals` — target topics, weekly practice goal, and preferred learning mode.
- `AccountDetailsPanel` — email, password, MFA status, active sessions, and account deletion controls.
- `EmailSettings` — verify/change email and notification preferences.
- `PasswordSettings` — change password with current-password or verified recovery flow.
- `MfaSettings` — enable, verify, rotate recovery codes, and disable MFA after re-authentication.
- `SessionManagement` — list active sessions and revoke individual or all other sessions.
- `PrivacyControls` — source-code retention, AI history, profile visibility, and data export/delete actions.

The profile page may use tabs or sections:

```text
Profile
├── Overview
│   ├── ProgressOverview
│   ├── ProblemsSolvedSummary
│   ├── ProblemTypeBreakdown
│   └── ActivityCalendar
├── Patterns
│   ├── PatternsSolvedSummary
│   ├── CurrentPatternProgress
│   ├── PatternProgress
│   └── MasteryByTopic
└── Account
    ├── AccountDetailsPanel
    ├── ProfileEditForm
    ├── EmailSettings
    ├── PasswordSettings
    ├── MfaSettings
    ├── SessionManagement
    └── PrivacyControls
```

**Settings — ****`/settings`**

Components: `AccountForm`, `ThemeSwitch`, `LanguageSelect`, `AiDefaultToggle`, `ReducedMotionToggle`, `LowPowerToggle`, `PrivacyControls`, `DeleteAccount`.

### Admin pages

**Admin content — ****`/admin/problems`**

Components: `ProblemEditor`, `ObjectiveEditor`, `PatternTagger`, `StarterCodeEditor`, `HintLadderEditor`, `TestCaseGrid`, `ReferenceRunner`, `PublishChecklist`.

**Admin paths — ****`/admin/paths`**

Components: `PathBuilder`, `NodeEditor`, `PrerequisiteGraph`, `PreviewPath`, `PublishToggle`.

**Admin operations — ****`/admin/operations`**

Components: `ExecutionHealth`, `QueueDepth`, `AIQuotaOverview`, `ErrorLog`, `AuditLog`.

**Error routes — ****`/404`****, ****`/error`**

Components: `NotFound`, `ErrorBoundary`, `RetryAction`, `SupportLink`.

Global components: `ProtectedRoute`, `Navbar`, `Sidebar`, `Toast`, `Modal`, `Skeleton`, `ConfirmDialog`, `KeyboardShortcuts`, `AccessibleLiveRegion`.

## 15. Quality, security, and accessibility

### Security

- Never run code in the API process or database host.

- Isolate execution and trace workers from internal services.

- Disable network access from learner code.

- Apply CPU, memory, process, wall-clock, output, and source-size limits.

- Validate and normalize all inputs; never concatenate user input into shell commands.

- Use Helmet, strict CORS, secure cookies where applicable, CSRF protection for cookie-authenticated mutations, and rate limits.

- Protect hidden tests, reference solutions, model keys, admin APIs, and internal worker endpoints.

- Log security-relevant events without storing unnecessary source or personal data.

- Run dependency, container, SAST, and basic sandbox escape testing before launch.

### Accessibility

- Keyboard-accessible editor controls, timeline, and playback.

- Textual step explanations for every visual state.

- Colour plus shape/text for state differences; do not rely on colour alone.

- Reduced-motion mode disables automatic animation and uses explicit step transitions.

- Responsive layouts with an accessible 2D fallback.

- Screen-reader labels for controls and live regions for verdict/status updates.

- Captions/transcripts for any future video content.

### Performance and reliability targets

- p95 simple run result under 3 seconds after the runner is warm.

- First visual frame under 1 second after bounded trace data is available.

- 60 FPS target for ordinary visualizations on a mid-range laptop; gracefully degrade to 2D or reduced detail.

- API availability target of 99.5% for MVP, excluding planned maintenance.

- Queue retries only for infrastructure failures, never for deterministic user-code failures.

- Observability: structured logs, request IDs, queue metrics, runner metrics, error tracking, and health/readiness endpoints.

## 16. Delivery plan for two developers

The original 12-week plan is feasible only if “120 curated problems, multiple languages, full 3D, arbitrary tracing, AI, admin, and advanced analytics” is not treated as a simultaneous MVP. Recommended plan:

### Phase 0 — foundations, weeks 1–2

**Developer A:** monorepo cleanup, routing, design system, Monaco, shared contracts, canonical engine test harness.

**Developer B:** FastAPI scaffold, SQLAlchemy models/Alembic migrations, auth, Docker Compose, Redis/Celery skeleton, health checks.

Exit criteria: login works, a seeded problem can load, shared types compile, CI runs unit tests.

### Phase 1 — canonical learning lab, weeks 3–4

**Developer A:** 2D visualizers, playback, array/list/tree/graph renderers, keyboard and reduced-motion controls.

**Developer B:** topics, patterns, paths, problem/content APIs, seed content, admin-lite import from versioned JSON.

Exit criteria: one complete concept-to-visualization lesson works without code execution.

### Phase 2 — Python judge and workspace, weeks 5–7

**Developer A:** workspace layout, editor, run/submit controls, console, test result UI, drafts.

**Developer B:** isolated runner integration, queue worker, harnesses, verdict normalization, protected tests, submission persistence.

Exit criteria: 10–15 original problems can be run and submitted safely in Python.

### Phase 3 — trace and progress, weeks 8–9

**Developer A:** trace timeline, variables, call stack, DS renderers, 2D/3D toggle.

**Developer B:** bounded Python tracer, adapter, trace cache, progress transactions, dashboard/review queue.

Exit criteria: at least 4 representative problems show a reliable user-code trace or an explicit generic fallback.

### Phase 4 — AI and hardening, weeks 10–11

**Developer A:** hint ladder, AI panel, quota UI, failure explanations, reflection form.

**Developer B:** provider interface, prompt policies, output filters, quotas, observability, security checks, E2E tests.

Exit criteria: AI is optional, rate-limited, tested for leakage, and the product remains complete with AI off.

### Phase 5 — launch readiness, week 12

Accessibility audit, mobile/responsive pass, runner threat review, seed 25–30 problems, performance testing, deployment, privacy/retention documentation, and a small learner pilot.

### MVP cut line

If the schedule slips, remove 3D rendering, OAuth, leaderboard, advanced admin UI, and extra languages before removing the core concept-to-code-to-trace loop. Keep 2D, Python, canonical visualizations, safe submissions, and a small high-quality path.

## 17. Success metrics

Measure learning behavior and product reliability separately:

- activation: percentage of new users who complete a first run or visualization;

- first-session completion: percentage who finish a concept checkpoint and attempt code;

- visual trace usage per eligible attempt;

- retry rate after an explanation or hint;

- review completion rate;

- reduction in repeated error categories;

- independent re-solve rate after hints;

- median and p95 execution latency;

- trace failure and truncation rate;

- AI leakage rate in red-team evaluations;

- D7 and D30 retention;

- accessibility defect count and keyboard-task completion.

Initial targets should be hypotheses, not promises. Suggested pilot targets are: 50% first-session activation, 30% eligible attempts visualized, p95 simple execution below 3 seconds, and 0 complete solutions in L1–L3 AI responses during automated evaluation.

Do not use solved count, streak, acceptance rate, or leaderboard rank as the only learning success metric.

## 18. Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Sandbox escape or resource abuse | Critical | Separate runner, no network, strict limits, threat testing, rate limits |
| Arbitrary-code visualization is unreliable | High | Explicit support matrix, canonical fallback, generic trace mode, truncation UI |
| 3D is slow or inaccessible | High | 2D default/fallback, reduced motion, low-power mode, performance budgets |
| AI gives away answers | High | Hint levels, output filters, confirmation for L4, leakage tests, independent re-solve checks |
| Content quality bottleneck | High | 25–30 original problems, author checklist, reference tests, expand only after pilot |
| Hidden test leakage | High | Separate admin/test queries, protected storage, no hidden test payloads in responses |
| Vendor/API cost or outage | Medium | provider interface, quotas, AI-off operation, cached curated explanations |
| IP or licensing problems | High | Original statements/assets, license review, attribution, pinned source versions |
| Scope overload for two developers | High | MVP cut line, Python-first, 2D-first, staged content and languages |
| Learners optimize for streaks rather than mastery | Medium | separate mastery/review metrics, reflection, spaced retry, optional competition mode |

## 19. Open decisions before implementation

1. Will the first release support guest canonical visualization, or require an account for all pages?

1. Will the runner be hosted, self-managed, or implemented with a dedicated sandbox service? Confirm current security and operational requirements before choosing.

1. Is Python definitely the first language, and what exact subset is trace-supported?

1. Will CubeDSA target individual learners first, or commit to instructor/cohort workflows in the first year?

1. What is the free-tier policy for curriculum, execution, visualization, AI, history, and sync?

1. What content and visual assets are original, adapted, or third-party licensed?

1. What retention period applies to source code, traces, AI chats, and execution logs?

1. Which four representative trace scenarios define “user-code visualization works” for the MVP?

## 20. References

[1]: https://leetcode.com/studyplan/ "LeetCode Study Plans"

[2]: https://www.hackerrank.com/domains/algorithms "HackerRank Algorithms"

[3]: https://neetcode.io/roadmap "NeetCode Roadmap"

[4]: https://algo.monster/problems/roadmap "AlgoMonster Roadmap"

[5]: https://visualgo.net/ "VisuAlgo"

[6]: https://www.cs.usfca.edu/~galles/visualization/Algorithms.html "USFCA Data Structure Visualizations"

[7]: https://pythontutor.com/visualize.html "Python Tutor Visualize Code Execution"

[8]: https://algorithm-visualizer.org/ "Algorithm Visualizer"

[9]: https://support.leetcode.com/hc/en-us/articles/360012067053-LeetCode-QuickStart-Guide "LeetCode QuickStart Guide"

[10]: https://leetcode.com/subscribe/ "LeetCode Subscription Features"

[11]: https://support.leetcode.com/hc/en-us/articles/360011884094-What-will-I-get-with-a-premium-subscription "LeetCode Premium Help Center"

[12]: https://www.hackerrank.com/skills-directory/problem_solving_basic "HackerRank Basic Problem Solving"

[13]: https://www.hackerrank.com/skills-directory/problem_solving_intermediate "HackerRank Intermediate Problem Solving"

[14]: https://support.hackerrank.com/articles/2474669643-coding-question "HackerRank Coding Questions"

[15]: https://visualgo.net/en/sorting "VisuAlgo Sorting Module"

[16]: https://visualgo.net/en/dfsbfs "VisuAlgo DFS/BFS Module"

[17]: https://github.com/algorithm-visualizer/algorithm-visualizer/wiki "Algorithm Visualizer Wiki"

[18]: https://algorithm-visualizer.github.io/tracers.js/ "Algorithm Visualizer Tracers API"

[19]: https://pythontutor.com/articles/python-visualizer.html "Python Tutor Python Visualizer"

[20]: https://neetcode.io/pro "NeetCode Pro"

[21]: https://algo.monster/problems/stats "AlgoMonster Problem Statistics"

[22]: https://www.cs.usfca.edu/~galles/visualization/source.html "USFCA Visualization Source and License"

[23]: https://www.cs.usfca.edu/~galles/visualization/faq.html "USFCA Visualization FAQ"

*End of CubeDSA PRD v2.0*
