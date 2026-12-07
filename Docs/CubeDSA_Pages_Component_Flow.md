# CubeDSA — Website Pages and Component Flow

## 1. High-level user flow

```mermaid
flowchart TD
    A[Landing Page /] --> B{User action}
    B -->|Try demo| C[Public Visualizer Lab /visualizer]
    B -->|Create account| D[Register /register]
    B -->|Sign in| E[Login /login]
    C --> F{Save progress?}
    F -->|No| C
    F -->|Yes| E
    D --> G[Dashboard /dashboard]
    E --> G

    G --> H[Learning Path /paths/:slug]
    G --> I[Problem List /problems]
    G --> J[Review Queue]
    G --> K[Recent Submissions /submissions]
    G --> L[Profile /profile]
    G --> M[Settings /settings]

    H --> N[Pattern Detail /patterns/:slug]
    H --> O[Problem Workspace /problems/:slug]
    I --> O
    J --> O
    N --> O

    O --> P[Read concept and objectives]
    P --> Q[Predict state / checkpoint]
    Q --> R[Write code in Monaco]
    R --> S{Choose action}
    S -->|Run samples/custom input| T[Run result / Console]
    S -->|Submit| U[Submission job / Verdict]
    S -->|Visualize| V[Trace and Visualization Panel]
    S -->|Ask for help| W[Hint Ladder / AI Mentor]

    T --> R
    U --> X{Result}
    X -->|Accepted| Y[Reflection and Mastery Check]
    X -->|Wrong/Error| Z[Failure Explanation]
    Z --> W
    W --> R
    V --> AA[Step / Play / Pause / Speed / 2D-3D]
    AA --> R
    Y --> AB[Progress + Review Queue]
    AB --> G

    K --> AC[Submission Detail]
    AC --> V
    AC --> R

    subgraph Admin[Admin area]
      AD[Admin Problems /admin/problems]
      AE[Admin Paths /admin/paths]
      AF[Admin Operations /admin/operations]
      AD --> AG[Publish Problem]
      AE --> AH[Publish Learning Path]
      AF --> AI[Monitor Queues and Errors]
    end
```

## 2. Page map

### Public pages

| Page | Route | Main purpose | Main components |
|---|---|---|---|
| Landing | `/` | Explain CubeDSA and start a safe demo | `Navbar`, `Hero`, `InteractiveDemo`, `FeatureGrid`, `LearningLoop`, `PatternPreview`, `TrustAndSafety`, `Footer` |
| Login | `/login` | Authenticate an existing user | `AuthForm`, `PasswordRules`, `OAuthButtons`, `ConsentLinks`, `AuthErrorState` |
| Register | `/register` | Create an account | `AuthForm`, `PasswordRules`, `OAuthButtons`, `ConsentLinks`, `AuthErrorState` |
| Visualizer Lab | `/visualizer` | Explore canonical DSA visualizations without an account | `AlgorithmPicker`, `InputEditor`, `VizCanvas`, `PlaybackControls`, `StepExplanation`, `ComplexityCard`, `ViewToggle`, `KeyboardHelp` |

### Learner pages

| Page | Route | Main purpose | Main components |
|---|---|---|---|
| Dashboard | `/dashboard` | Show the learner’s next action and progress | `ContinueCard`, `ReviewQueueCard`, `ProgressSummary`, `SkillMap`, `RecentSubmissions`, `ActivityCalendar`, `DailyPracticeCard`, `AIUsageCard` |
| Learning Path | `/paths/:slug` | Show ordered topics, prerequisites, and progress | `PathHeader`, `PathMap`, `LevelTabs`, `NodeCard`, `PrerequisiteDrawer`, `ReviewBadge`, `ProgressSummary` |
| Pattern Detail | `/patterns/:slug` | Teach one reusable DSA pattern | `PatternIntro`, `WhenToUse`, `InvariantCard`, `WorkedExample`, `PatternVisualizer`, `TemplateCodeTabs`, `ComplexityTable`, `CheckpointQuiz`, `RelatedProblems` |
| Problem List | `/problems` | Browse and filter problems | `SearchBox`, `FilterBar`, `ProblemTable`, `DifficultyBadge`, `StatusBadge`, `PatternBadge`, `ReviewDueBadge`, `Pagination` |
| Problem Workspace | `/problems/:slug` | Main code, test, visualization, feedback, and AI workspace | `ProblemHeader`, `ObjectivePanel`, `StatementTabs`, `CodeEditor`, `LanguageSelect`, `DraftAutosave`, `RunSubmitBar`, `CustomInputPanel`, `ConsolePanel`, `TestResultList`, `VizPanel`, `Timeline`, `VariablesPanel`, `CallStackPanel`, `ComplexityPanel`, `HintLadder`, `AiMentorPanel`, `SubmissionHistory`, `ReflectionForm`, `ResizableLayout` |
| Submission History | `/submissions` | Review previous attempts | `SubmissionTable`, `VerdictBadge`, `SubmissionDetail`, `CodeViewer`, `DiffView`, `ReVisualizeButton`, `FailureSummary` |
| Profile | `/profile` | Show identity, activity, and mastery | `ProfileHeader`, `ActivityCalendar`, `MasteryByTopic`, `PatternProgress`, `Badges`, `LearningGoals` |
| Settings | `/settings` | Manage account and learning preferences | `AccountForm`, `ThemeSwitch`, `LanguageSelect`, `AiDefaultToggle`, `ReducedMotionToggle`, `LowPowerToggle`, `PrivacyControls`, `DeleteAccount` |

### Admin pages

| Page | Route | Main purpose | Main components |
|---|---|---|---|
| Problem Management | `/admin/problems` | Create, test, review, and publish problems | `ProblemEditor`, `ObjectiveEditor`, `PatternTagger`, `StarterCodeEditor`, `HintLadderEditor`, `TestCaseGrid`, `ReferenceRunner`, `PublishChecklist` |
| Path Management | `/admin/paths` | Build and publish learning paths | `PathBuilder`, `NodeEditor`, `PrerequisiteGraph`, `PreviewPath`, `PublishToggle` |
| Operations | `/admin/operations` | Monitor execution, AI, queues, and audit events | `ExecutionHealth`, `QueueDepth`, `AIQuotaOverview`, `ErrorLog`, `AuditLog` |
| Error pages | `/404`, `/error` | Recover from invalid routes or unexpected errors | `NotFound`, `ErrorBoundary`, `RetryAction`, `SupportLink` |

## 3. Global application shell

Every authenticated learner page uses the following shell:

```text
AppShell
├── Navbar
│   ├── CubeDSA logo
│   ├── Learning Path link
│   ├── Problems link
│   ├── Visualizer link
│   ├── AI mode status
│   └── Profile menu
├── Sidebar or mobile navigation
├── Main content area
├── Toast / notification layer
├── Modal layer
└── AccessibleLiveRegion
```

Global components:

- `ProtectedRoute` — protects learner and admin routes.
- `Navbar` — global navigation and account actions.
- `Sidebar` — desktop navigation and current-location indicator.
- `Toast` — success, warning, and error feedback.
- `Modal` — confirmation and detail dialogs.
- `Skeleton` — loading state for API-driven content.
- `ConfirmDialog` — destructive-action confirmation.
- `KeyboardShortcuts` — help for editor and visualization controls.
- `AccessibleLiveRegion` — announces verdicts, queue status, and AI responses.
- `ErrorBoundary` — catches unexpected frontend errors.

## 4. Core Problem Workspace flow

```mermaid
flowchart LR
    A[Problem Header] --> B[Objectives and Statement]
    B --> C[Code Editor]
    C --> D{Action Bar}

    D -->|Run| E[Sample or Custom Input]
    E --> F[Console Panel]
    F --> C

    D -->|Submit| G[Submission Queue]
    G --> H[Verdict and Test Results]
    H --> I{Accepted?}
    I -->|No| J[Failure Category]
    I -->|Yes| K[Reflection and Mastery Check]
    J --> L[Hint Ladder / AI Explain Error]
    L --> C
    K --> M[Progress Update and Review Date]

    D -->|Visualize| N[Trace Request]
    N --> O[Trace Frames]
    O --> P[VizPanel]
    P --> Q[Timeline and Playback]
    P --> R[Variables and Call Stack]
    P --> S[2D / 3D Renderer]
    P --> C

    D -->|View history| T[Submission History]
    T --> U[Compare Code / Re-visualize]
    U --> C
```

### Workspace layout

```text
ProblemWorkspace
├── ProblemHeader
│   ├── title
│   ├── difficulty
│   ├── pattern tags
│   ├── estimated time
│   └── bookmark
├── MainResizableLayout
│   ├── LeftPanel: ProblemContent
│   │   ├── ObjectivePanel
│   │   ├── StatementTab
│   │   ├── ExamplesTab
│   │   ├── ConstraintsTab
│   │   ├── HintsTab
│   │   └── EditorialTab
│   ├── CenterPanel: CodeArea
│   │   ├── CodeEditor
│   │   ├── LanguageSelect
│   │   ├── DraftAutosave
│   │   └── RunSubmitBar
│   └── RightPanel: LearningFeedback
│       ├── ConsolePanel
│       ├── TestResultList
│       ├── VizPanel
│       ├── ComplexityPanel
│       ├── HintLadder
│       └── AiMentorPanel
└── BottomPanel
    ├── SubmissionHistory
    └── ReflectionForm
```

The workspace must work when the learner hides the AI panel and when the visualization is switched from 3D to 2D.

## 5. Visualization component flow

```mermaid
flowchart TD
    A[Canonical Demo or User Code] --> B{Visualization source}
    B -->|Canonical engine| C[TypeScript Generator]
    B -->|Supported Python code| D[Trace Worker]
    B -->|Unsupported code| E[Generic Runtime Trace or Clear Fallback]

    C --> F[VizStep Frames]
    D --> G[Line / Locals / Call Stack Events]
    G --> H[Type Detector and DS Adapter]
    H --> F
    E --> I[Fallback Message]
    I --> F

    F --> J[Frame Validation and Limits]
    J --> K[VizStore]
    K --> L[VizCanvas]
    L --> M[2D Renderer]
    L --> N[3D R3F Renderer]
    K --> O[PlaybackControls]
    K --> P[Timeline]
    K --> Q[StepExplanation]
    K --> R[VariablesPanel]
    K --> S[CallStackPanel]
    K --> T[ComplexityPanel]
```

### Visualization components

```text
VizPanel
├── VizToolbar
│   ├── ViewToggle: 2D / 3D
│   ├── ReducedMotionToggle
│   ├── LowPowerToggle
│   └── KeyboardHelp
├── VizCanvas
│   ├── 2DRenderer
│   │   ├── ArrayView
│   │   ├── LinkedListView
│   │   ├── StackQueueView
│   │   ├── TreeView
│   │   ├── GraphView
│   │   ├── HeapView
│   │   ├── HashMapView
│   │   └── DPTableView
│   └── R3FRenderer
│       ├── SceneRoot
│       ├── CameraController
│       ├── Lighting
│       ├── NodeMeshes
│       ├── EdgeMeshes
│       └── LabelLayer
├── PlaybackControls
│   ├── PlayPauseButton
│   ├── PreviousButton
│   ├── NextButton
│   ├── RestartButton
│   ├── EndButton
│   └── SpeedSelect
├── Timeline
├── StepExplanation
├── VariablesPanel
├── CallStackPanel
├── ComplexityPanel
└── TraceStatus
    ├── UserCodeTraceBadge
    ├── CanonicalTraceBadge
    ├── GenericTraceBadge
    └── TruncatedTraceNotice
```

## 6. AI and hint flow

```mermaid
flowchart TD
    A[Learner clicks AI or Hint] --> B{AI mode enabled?}
    B -->|No| C[Show enable-AI explanation or curated hint]
    B -->|Yes| D[Select help level]
    D --> E[L1 Nudge]
    D --> F[L2 Explain Error]
    D --> G[L3 Approach]
    D --> H[L4 Small Fix]
    H --> I{Explicit confirmation?}
    I -->|No| J[Do not reveal snippet]
    I -->|Yes| K[Generate narrowly scoped snippet]

    E --> L[AI Gateway]
    F --> L
    G --> L
    K --> L
    L --> M[Prompt and Input Guardrails]
    M --> N[Gemini Provider]
    N --> O[Output Filter]
    O --> P[AI Mentor Panel]
    P --> Q[Ask follow-up]
    P --> R[Return to Editor]
```

AI components:

- `AiMentorPanel` — conversation surface and current problem context.
- `AiModeToggle` — visible global or workspace-level state.
- `HintLadder` — L1–L4 progression and confirmation gates.
- `ErrorExplainer` — maps verdict/error category to a learner-friendly explanation.
- `QuotaBadge` — shows remaining AI usage without distracting from learning.
- `CodeLeakWarning` — internal safety state when the response is rejected or filtered.
- `AiFeedbackButton` — allows the learner to report an unhelpful answer.

## 7. Backend request flow behind the pages

```mermaid
sequenceDiagram
    participant U as Learner Browser
    participant F as React Frontend
    participant A as FastAPI API
    participant DB as PostgreSQL
    participant Q as Redis/Celery
    participant W as Worker
    participant R as Isolated Runner
    participant AI as AI Provider

    U->>F: Click Run, Submit, Visualize, or Ask AI
    F->>A: Authenticated API request
    A->>A: Validate request and apply rate limit
    A->>DB: Create submission/session/job record
    A->>Q: Enqueue execution/trace task
    A-->>F: Job ID / session ID
    Q->>W: Deliver task
    W->>R: Send bounded code and one test input
    R-->>W: Output, verdict, runtime, trace events
    W->>DB: Persist result and progress signal
    F->>A: Poll status or open SSE stream
    A-->>F: Status, verdict, frames, or AI tokens
    F-->>U: Render console, visualization, hints, and progress

    U->>F: Request AI help
    F->>A: Problem + code + verdict + hint level
    A->>AI: Guarded minimal context
    AI-->>A: Streamed response
    A-->>F: SSE/fetch stream
    F-->>U: Render AI Mentor response
```

## 8. Recommended navigation order for the MVP

Build and test the pages in this order:

1. `/` Landing and `/visualizer` public demo.
2. `/register` and `/login` authentication.
3. `/dashboard` basic learner shell.
4. `/paths/:slug` one learning path.
5. `/patterns/:slug` one complete pattern lesson.
6. `/problems` searchable problem list.
7. `/problems/:slug` core workspace with editor and sample runs.
8. Submission verdicts and `/submissions` history.
9. Visualization inside the workspace.
10. Hint ladder and optional AI panel.
11. `/profile` and `/settings`.
12. Admin problem/path pages.

The most important page is `/problems/:slug`. If the team must cut scope, keep the problem workspace, 2D visualization, safe execution, curated hints, and progress. Defer advanced 3D, leaderboard, OAuth, and complex admin screens.

## 9. Component ownership by developer

### Developer A — frontend and visualization

- App shell, routing, responsive layout.
- Landing, dashboard, path, pattern, problem list, and workspace UI.
- Monaco integration and local editor state.
- 2D renderers and playback controls.
- R3F 3D enhancement after 2D is stable.
- Timeline, variables, call stack, and complexity panels.
- Accessibility, keyboard navigation, reduced motion, and mobile layout.

### Developer B — backend and execution

- FastAPI routes and Pydantic schemas.
- PostgreSQL models and Alembic migrations.
- Auth, progress, content, and submission services.
- Redis/Celery queues and job status.
- Isolated runner integration and Python trace worker.
- AI gateway, hint policy, quota, and output filtering.
- Admin APIs, logging, metrics, and deployment.

### Shared ownership

- `VizStep` contract and OpenAPI-generated frontend types.
- End-to-end test scenarios.
- Problem content and test-case authoring.
- Security review of runner and hidden-test handling.

## 10. MVP acceptance flow

A complete MVP feature is finished only when this journey works:

```text
New user
  -> Register
  -> Dashboard
  -> Open learning path
  -> Open pattern lesson
  -> Complete checkpoint
  -> Open problem
  -> Read objective
  -> Write Python code
  -> Run sample
  -> Submit hidden tests
  -> See safe verdict
  -> Visualize supported trace
  -> Request L1 or L2 help
  -> Retry independently
  -> Complete reflection
  -> See progress and review date on dashboard
```

This is the primary product flow for CubeDSA. Every additional page or feature should improve this journey rather than make the navigation more complex.
