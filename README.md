# ResumeForge AI

An elite, full-stack AI-powdered Resume Builder and ATS (Applicant Tracking System) Analyzer SaaS platform. ResumeForge AI empowers job seekers to design beautiful, professional resumes, grade their compatibility with real automated recruitment screeners, and instantly optimize every section using advanced Gemini AI services.

---

## 🚀 Vision & Key Features

ResumeForge AI is structurally organized around high-precision candidates suites, combining clean visual templates with native server-side artificial intelligence.

### 1. Interactive Resume Builder
* **Dynamic Forms**: Clean, modular form segments to configure personal information, career summary, work experience, projects, skills, education, and languages.
* **Intelligent Title Updates**: Keeps tracking files organized with dedicated filename control and auto-extensions.
* **Onboarding Guidance**: High-fidelity modal wizard capturing candidate baseline targets during the initial entry flow.

### 2. ATS Analyzer & Matcher
* **Layout Compatibility Inspector**: Grades resume structure elements, styling patterns, and text spacing to verify and comply with screen-indexing trackers.
* **Match Score Analytics**: Compares the user's current resume content with target job descriptions, issuing a percentage score and actionable alignment lists.

### 3. Server-Proxy Gemini AI Services
Leverages the robust `@google/genai` TypeScript SDK on secure Node.js server routes to proxy all generative requests safely without exposing API tokens:
* **Professional Summary Generator**: Drafts optimized executive bios customized to a target industry or background.
* **Experience & Project Enhancer**: Rewrites project bullets using high-impact recruiter-approved action verbs.
* **ATS Compatibility Grading**: Conducts automatic scans on formatting pitfalls and recommends precise keyword additions.
* **Smart Resume Importer**: Integrates file-uploading pipelines to parse raw paragraphs or Word documentation (`.docx`) using the fast parsing library `mammoth.js`, translating them into clean JSON resume schemas.

### 4. Template Engine & High-Fidelity Previews
* **Multiple Layout Modes**: Select and dynamically re-render resumes using tailored styles and typography presets suitable for corporate, contemporary, or minimalist industries.
* **Responsive Visual Previews**: Dual-pane editor interface with real-time synchronized rendering.

### 5. Secure PDF Exporter
* **Client-Side Rendering**: Generates clean `.pdf` logs directly in-app using asynchronous modern scripts (`html2pdf.js`).
* **Blank-Page Prevention & Color Cleaning**: Dynamically sanitizes complex design values (such as `CSS OKLCH` color codes) beforehand to prevent `html2canvas` layout crashes, followed by programmatically detecting and clipping empty trailing pages to keep exports clean.

### 6. User Profiles, Security, & Clean Closures
* **Candidates Settings Control**: Update professional metadata, modify emails/passwords safely, and review account security.
* **Complete Workspace Erasure**: A robust account deletion mechanism that sequentially deletes all of the user's resumes in Firestore, wipes core user documents/subcollections, and destroys the candidate credentials in Firebase Authentication.

---

## 🛠 Tech Stack & Architecture

```
                       ┌──────────────────────┐
                       │   React 19 Frontend  │ (Vite Dev / MPA)
                       └──────────┬───────────┘
                                  │ Direct API Proxy
                                  ▼
                       ┌──────────────────────┐
                       │  Express.js Backend  │ (Node.js REST)
                       └────┬───────────┬─────┘
                            │           │
           Direct auth/sync │           │ Safe Secret SDK
                            ▼           ▼
                      Firebase Suite   Gemini API (1.5 Flash)
```

* **Frontend**: React 19, TypeScript, Vite 6, Tailwind CSS (utilizing global CSS theme bindings), Lucide React Icons, and Framer Motion animations.
* **Backend**: Express 4 serving production assets and running secure REST endpoints for server-only Gemini operations. Hosted on Node with dynamic type compilation handled via `tsx` or CommonJS bundled files.
* **AI Engine**: `@google/genai` model connection accessing optimized model prompts.
* **Auth & Persistence**:
  * **Firebase Authentication**: Secures client session tokens, signup flows, password resets, and account deletion.
  * **Google Cloud Firestore**: Provides durable NoSQL database storage. Keeps resumes segmented at `/resumes/{resumeId}` and profile schemas at `/users/{userId}/profile/info`.
  * **Local Database Mock**: Secure file-based repository backups (`users_db.json`) for local environments.

---

## 📂 Repository Anatomy

```
.
├── firebase-blueprint.json      # Firestore Schema declaration for resumes and user profiles
├── firestore.rules              # Secure security rules asserting database owner checks
├── index.html                   # HTML Entry point
├── metadata.json                # App configuration metadata
├── package.json                 # Dependency manifests & bundle scripts
├── server.ts                    # Full-stack Server Entry point (Express, Vite proxy, API Routes)
├── src/
│   ├── App.tsx                  # Root client-side navigation and routing state
│   ├── index.css                # Global styles and Tailwind imports
│   ├── main.tsx                 # Main browser bootstrap
│   ├── types.ts                 # Shared Type Definitions
│   ├── components/              # Polished UI Components
│   │   ├── Auth.tsx             # Candidate login, signup, and reset forms
│   │   ├── Dashboard.tsx        # Saved resumes page, templates selection, and indexing
│   │   ├── LandingPage.tsx      # Recruiter marketing, roadmaps, and FAQs
│   │   ├── OnboardingModal.tsx  # Initial goal-setting configuration modal
│   │   ├── Profile.tsx          # Settings page with multi-step delete account triggers
│   │   ├── ResumeBuilder.tsx    # Live split-pane builder and PDF export controls
│   │   └── ResumeTemplates.tsx  # Visual design themes generator
│   └── lib/
│       └── firebase.ts          # Safe Firestore and Auth initializer clients
└── tsconfig.json                # TypeScript settings
```

---

## ⚙️ Local Development & Scripts

### 1. Prerequisites
Ensure you have Node.js installed on your machine. You will need a standard Firebase Project and a Google AI Studio API Key.

Configure the development parameters inside `.env` or standard shell exports:
```env
GEMINI_API_KEY=your_gemini_api_key_here
VITE_FIREBASE_API_KEY=your_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_id
VITE_FIREBASE_STORAGE_BUCKET=your_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 2. Available NPM Commands
Run the active workspace scripts from the project root:

* **Install dependencies**:
  ```bash
  npm install
  ```
* **Spin up the full-stack development server**:
  ```bash
  npm run dev
  ```
  Runs the server inside `server.ts` directly on `http://localhost:3000` via `tsx` with simultaneous hot-fused Vite asset proxies.
* **Perform local TypeScript validation**:
  ```bash
  npm run lint
  ```
* **Build application assets for production deployment**:
  ```bash
  npm run build
  ```
  This dual-stage script prepares static assets via `vite build` followed by bundling the clean server module into a fast-loading, highly-optimized, self-contained CommonJS runtime located at `dist/server.cjs` via `esbuild`.
* **Launch static performance execution**:
  ```bash
  npm run start
  ```
  Launches the production-compiled Express server.

---

## 🔒 Hygiene & .gitignore Verification
The repository `.gitignore` configuration has been fully audited and verified as complete and highly secure:

1. **Build Artifacts Excluded**: `dist/`, `build/`, and `coverage/` are properly omitted to avoid committing server builds or minified codebases.
2. **Local DB Safeguards**: Excludes `users_db.json`, SQLite logs (`*.sqlite`), database connections (`*.db`), and general logs (`*.log`) to ensure temporary developer test runs remain transient.
3. **Sensitive Environment Secret Filtering**: Protects environmental secret tokens with universal wildcards (`.env`, `.env.local`, `.env.production`, `.env*` excluding `.env.example`).
4. **Developer Utilities Filtered**: Prevents accidental commits of ad-hoc helper logs or testing assets (`check_*.cjs`, `fix_*.cjs`, `replace_*.cjs`, etc.).
