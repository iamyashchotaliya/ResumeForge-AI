/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, FileText, Cpu, Eye, ArrowRight, CheckCircle2, ChevronDown, Award, Star, ShieldCheck, HelpCircle, Sun, Moon, LogIn } from 'lucide-react';

interface LandingPageProps {
  onStart: () => void;
  onLogin: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export default function LandingPage({ onStart, onLogin, darkMode, onToggleDarkMode }: LandingPageProps) {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [showcaseTemplate, setShowcaseTemplate] = useState<'modern' | 'professional' | 'minimal' | 'developer'>('modern');

  const features = [
    {
      icon: <Sparkles className="w-5 h-5 text-indigo-500" />,
      title: "AI Professional Summaries",
      desc: "Instantly draft highly impactful profiles optimized with dynamic action terms relevant for recruiters."
    },
    {
      icon: <Cpu className="w-5 h-5 text-indigo-500" />,
      title: "ATS Smart Analyzer",
      desc: "Get an immediate score with exact list of missing key sections, quality issues, and structural advice."
    },
    {
      icon: <CheckCircle2 className="w-5 h-5 text-indigo-500" />,
      title: "Tailored Job Matching",
      desc: "Compare your resume to target job posts to extract missing keywords, skills gap, and recommendations."
    },
    {
      icon: <FileText className="w-5 h-5 text-indigo-500" />,
      title: "Industry Proven Templates",
      desc: "Switch between modern, formal, minimal and engineering layouts approved by HR experts with one click."
    }
  ];

  const faqs = [
    {
      q: "What is an ATS and how does ResumeForge AI resolve compatibility?",
      a: "An ATS (Applicant Tracking System) is automated software recruiters use to filter applications. Our analyzer scans your files for essential section layouts, text formats, and industry keywords to score compatibility and verify you bypass standard automated screen barriers."
    },
    {
      q: "Can I switch templates after filling out my details?",
      a: "Absolutely. All resume contents are secured safely. You can toggle between modern, developer, minimal, and professional designs on the fly in the builder without losing any data."
    },
    {
      q: "Is the Gemini AI model safe to handle personal information?",
      a: "Yes. All AI generations are orchestrated safely server-side without releasing data for public indexing. Our infrastructure maintains high-security parameters so your information is private."
    },
    {
      q: "How can I export my finished resume?",
      a: "The suite has built-in print configurations designed specifically to export resumes to high-fidelity PDF formats or trigger local print operations seamlessly with exact pagination matches."
    }
  ];

  const steps = [
    { step: "01", title: "Select Template & Enter Details", desc: "Choose a baseline design and enter your roles, education, and bullet-points through our intuitive builder." },
    { step: "02", title: "Optimize with Gemini AI", desc: "Generate professional summaries, technical bullet points, and suggested skill terms with a single click." },
    { step: "03", title: "Scan with ATS & Tailor Job", desc: "Review structural gaps, keyword counts, and paste target descriptions to ensure high matching scores." },
    { step: "04", title: "Download Flawless PDF", desc: "Print directly or download perfectly calibrated PDFs ready to submit to recruiters." }
  ];

  const templatesList = [
    { id: 'modern', name: 'Modern Style', badge: 'Popular', desc: 'Sleek asymmetric structure with custom coloring.', bg: 'bg-indigo-50' },
    { id: 'professional', name: 'Professional Form Highlight', badge: 'Traditional', desc: 'Refined serif titles and neat borders.', bg: 'bg-surface' },
    { id: 'minimal', name: 'Minimal Swiss Alignment', badge: 'Modernist', desc: 'Pure typography focused on extreme content hierarchy.', bg: 'bg-zinc-100' },
    { id: 'developer', name: 'Developer Terminal Blueprint', badge: 'Technical', desc: 'Monospace code tabs and tech stack highlights.', bg: 'bg-emerald-50' }
  ];

  return (
    <div className="bg-background min-h-screen text-text-primary selection:bg-indigo-500 selection:text-white transition-colors duration-200">
      {/* Header / Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-card/80 backdrop-blur-md border-b border-border px-3 py-2.5 sm:px-6 sm:py-4 transition-colors duration-200">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 select-none">
            <div className="bg-indigo-600 text-white p-1 sm:p-1.5 rounded-lg sm:rounded-xl flex items-center justify-center">
              <Sparkles className="w-4 h-4 sm:w-5 h-5 text-white" />
            </div>
            <span className="font-sans font-extrabold text-sm xs:text-base sm:text-xl tracking-tight text-text-primary whitespace-nowrap">
              ResumeForge <span className="text-indigo-650 dark:text-indigo-400">AI</span>
            </span>
          </div>
          <div className="flex items-center gap-1 sm:gap-3.5">
            <button
              onClick={onToggleDarkMode}
              className="p-1.5 sm:p-2 rounded-xl text-text-secondary hover:text-slate-850 dark:hover:text-slate-100 hover:bg-surface dark:hover:bg-surface transition-all cursor-pointer min-w-[36px] min-h-[36px] sm:min-w-[40px] sm:min-h-[40px] flex items-center justify-center shrink-0"
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {darkMode ? <Sun className="w-4 h-4 sm:w-4.5 h-4.5 text-amber-500" /> : <Moon className="w-4 h-4 sm:w-4.5 h-4.5" />}
            </button>
            <button
              onClick={onLogin}
              className="text-xs sm:text-sm font-semibold text-text-secondary hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-surface dark:hover:bg-surface transition-all cursor-pointer px-1.5 sm:px-3 py-1.5 rounded-xl flex items-center gap-1 min-w-[36px] min-h-[36px] sm:min-h-[40px] justify-center shrink-0"
              title="Log In"
            >
              <LogIn className="w-4 h-4 sm:w-4.5 h-4.5 text-text-secondary" />
              <span className="hidden xs:inline">Log In</span>
            </button>
            <button
              onClick={onStart}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] sm:text-xs md:text-sm font-semibold px-2.5 py-1.5 sm:px-4.5 sm:py-2.5 rounded-xl shadow-md cursor-pointer transition-all hover:scale-[1.02] whitespace-nowrap flex items-center gap-1 min-w-[36px] min-h-[36px] sm:min-h-[40px] justify-center shrink-0"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 hidden sm:inline" />
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 md:pt-40 max-w-7xl mx-auto text-center relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-1/4 left-10 w-48 h-48 sm:w-72 sm:h-72 bg-indigo-200 dark:bg-indigo-950/45 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -z-10 animate-pulse pointer-events-none"></div>
        <div className="absolute top-1/3 right-10 w-48 h-48 sm:w-72 sm:h-72 bg-emerald-200 dark:bg-emerald-950/20 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -z-10 animate-pulse delay-75 pointer-events-none"></div>

        <motion.div
          initial={{ opacity: 1, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold mb-6">
            <Award className="w-3.5 h-3.5" /> Next-Gen AI Resume & ATS Suites
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-text-primary max-w-4xl mx-auto leading-tight md:leading-[1.12]">
            Build Recruiter-Approved Resumes<br />with <span className="text-indigo-600">AI Assistance</span>
          </h1>
          <p className="mt-6 text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            Craft beautiful professional resumes, optimize for ATS systems, and tailor sections for your target roles in seconds.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row justify-center items-center gap-4">
            <button
              onClick={onStart}
              className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-base px-8 py-4 rounded-2xl shadow-lg shadow-indigo-600/10 cursor-pointer transition-all hover:scale-[1.03] flex items-center justify-center gap-2"
            >
              Create My Resume <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={onLogin}
              className="w-full sm:w-auto bg-card border border-border hover:border-border text-text-primary font-semibold text-base px-8 py-4 rounded-2xl shadow-sm cursor-pointer transition-all hover:scale-[1.03]"
            >
              Explore AI Features
            </button>
          </div>

          <div className="mt-12 flex justify-center items-center gap-8 text-xs text-text-secondary font-mono">
            <span className="flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-emerald-500" /> SECURED DATA STORAGE</span>
            <span className="flex items-center gap-1"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> 100% ATS-COMPLIANT</span>
            <span className="flex items-center gap-1"><Star className="w-4 h-4 text-emerald-500" /> 4.9/5 USER RATING</span>
          </div>
        </motion.div>
      </section>

      {/* Landing Template Switcher Case Study */}
      <section className="py-20 bg-surface text-text-primary dark:text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-text-primary dark:text-white">Interactive Layout Showcase</h2>
            <p className="mt-4 text-text-secondary">
              Pick the template engineered to fit your target industry sectors. Toggle to see how details conform in real-time.
            </p>

            {/* Selector list */}
            <div className="flex flex-wrap justify-center gap-2 mt-8">
              {templatesList.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setShowcaseTemplate(t.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs font-mono transition-all cursor-pointer ${
                    showcaseTemplate === t.id
                      ? 'bg-indigo-600 text-white shadow-lg'
                      : 'bg-card text-text-secondary border border-border dark:border-transparent hover:bg-background/50 dark:hover:bg-slate-850'
                  }`}
                >
                  {t.name} <span className="text-[10px] opacity-70 ml-1">({t.badge})</span>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive display */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 items-center">
            <div className="lg:col-span-2 space-y-6">
              <span className="text-emerald-600 dark:text-emerald-400 font-mono text-sm uppercase tracking-widest">// CUSTOM DESIGNS</span>
              <h3 className="text-3xl font-bold text-text-primary dark:text-white">
                {templatesList.find(t => t.id === showcaseTemplate)?.name}
              </h3>
              <p className="text-text-secondary leading-relaxed text-sm">
                {templatesList.find(t => t.id === showcaseTemplate)?.desc} Crafted using optimal white space percentages to maintain strict ATS parsing readability without compromising on visual elegance.
              </p>
              <ul className="space-y-3.5">
                <li className="flex items-center gap-2 text-sm text-text-secondary dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Automated grid spacing
                </li>
                <li className="flex items-center gap-2 text-sm text-text-secondary dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Print-tailored styling guidelines
                </li>
                <li className="flex items-center gap-2 text-sm text-text-secondary dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" /> Dynamic layout swapping
                </li>
              </ul>
              <button
                onClick={onStart}
                className="inline-flex items-center gap-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 text-sm font-semibold group cursor-pointer"
              >
                Draft resume with this layout <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>

            {/* Visual representation */}
            <div className="lg:col-span-3 bg-surface rounded-3xl p-4 md:p-8 border border-border/60 shadow-2xl relative">
              {/* Fake Resume Preview */}
              <div className="bg-card text-text-primary rounded-xl p-6 shadow-lg min-h-[420px] relative overflow-hidden transition-all duration-300">
                {showcaseTemplate === 'modern' && (
                  <div>
                    <div className="border-l-4 border-indigo-600 pl-4 mb-6">
                      <h4 className="text-lg font-bold text-text-primary">Sophia Martinez</h4>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400">SENIOR PRODUCT EXECUTIVE</p>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="col-span-2 space-y-4">
                        <div className="space-y-1">
                          <div className="h-2 w-full bg-surface rounded"></div>
                          <div className="h-2 w-full bg-surface rounded"></div>
                          <div className="h-2 w-5/6 bg-surface rounded"></div>
                        </div>
                        <h5 className="text-[10px] font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-300 border-b pb-1 border-border">EXPERIENCE</h5>
                        <div className="space-y-2">
                          <div className="flex justify-between text-[10px] font-bold"><span className="text-text-primary">Lead PM @ Google</span><span className="text-text-secondary">2024 - Present</span></div>
                          <div className="h-2 w-full bg-surface rounded"></div>
                          <div className="h-2 w-3/4 bg-surface rounded"></div>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <h5 className="text-[10px] font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-300 border-b pb-1 border-border">CORE SKILLS</h5>
                        <div className="flex flex-wrap gap-1">
                          <span className="bg-surface text-[8px] px-1.5 py-0.5 rounded text-indigo-950 dark:text-indigo-200 font-mono">Agile Scrum</span>
                          <span className="bg-surface text-[8px] px-1.5 py-0.5 rounded text-indigo-950 dark:text-indigo-200 font-mono">KPI Track</span>
                          <span className="bg-surface text-[8px] px-1.5 py-0.5 rounded text-indigo-950 dark:text-indigo-200 font-mono">Roadmaps</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {showcaseTemplate === 'professional' && (
                  <div className="text-center">
                    <div className="border-b-2 border-border pb-3 mb-4">
                      <h4 className="text-xl font-bold text-text-primary">Sophia Martinez</h4>
                      <p className="text-[10px] text-text-secondary font-mono uppercase tracking-widest">SENIOR PRODUCT EXECUTIVE</p>
                    </div>
                    <div className="space-y-3 text-left">
                      <div className="space-y-1">
                        <div className="h-2 w-full bg-surface rounded"></div>
                        <div className="h-2 w-4/5 bg-surface rounded"></div>
                      </div>
                      <h5 className="text-[10px] font-bold uppercase tracking-widest text-text-primary border-b pb-1 border-border">PROFESSIONAL WORK</h5>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[10px] font-bold"><span className="text-text-primary">SENIOR PM, GOOGLE</span><span className="text-text-secondary">2024 – PRESENT</span></div>
                        <div className="h-2 w-full bg-surface rounded"></div>
                      </div>
                    </div>
                  </div>
                )}
                {showcaseTemplate === 'minimal' && (
                  <div>
                    <div className="flex justify-between border-b pb-3 mb-4">
                      <div>
                        <h4 className="text-lg font-light text-zinc-900 dark:text-zinc-100">Sophia Martinez</h4>
                        <p className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono uppercase">Senior Product Executive</p>
                      </div>
                      <div className="text-right text-[8px] text-zinc-400 dark:text-zinc-500 font-mono">sophia@example.com</div>
                    </div>
                    <div className="space-y-4">
                      <div className="h-2 w-5/6 bg-zinc-100 dark:bg-slate-700 rounded"></div>
                      <div className="h-2 w-full bg-zinc-100 dark:bg-slate-700 rounded"></div>
                      <h5 className="text-[10px] font-bold tracking-widest text-zinc-800 dark:text-zinc-200 uppercase">EXPERIENCE</h5>
                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px] font-semibold"><span className="text-zinc-800 dark:text-zinc-200">PM Google</span><span className="text-zinc-500 dark:text-zinc-400">2024 - Present</span></div>
                        <div className="h-2 w-full bg-zinc-100 dark:bg-slate-700 rounded"></div>
                      </div>
                    </div>
                  </div>
                )}
                {showcaseTemplate === 'developer' && (
                  <div>
                    <div className="bg-emerald-950 text-emerald-400 p-3 rounded font-mono text-[9px] mb-4">
                      <div>$ cat dev_profile.sh</div>
                      <div className="text-white mt-1">SOPHIA MARTINEZ // SENIOR ARCHITECT</div>
                    </div>
                    <div className="space-y-3 font-mono text-[9px]">
                      <div className="text-emerald-800 dark:text-emerald-400">// EXPERTISE STACKS</div>
                      <div className="flex gap-1">
                        <span className="bg-emerald-50 dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 border border-emerald-100 dark:border-slate-700 px-1 py-0.5 rounded">Docker</span>
                        <span className="bg-emerald-50 dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 border border-emerald-100 dark:border-slate-700 px-1 py-0.5 rounded">React</span>
                        <span className="bg-emerald-50 dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 border border-emerald-100 dark:border-slate-700 px-1 py-0.5 rounded">Go</span>
                      </div>
                      <div className="text-emerald-800 dark:text-emerald-400">// PAST PROJECTS</div>
                      <div className="h-2 w-full bg-surface rounded"></div>
                      <div className="h-2 w-3/4 bg-surface rounded"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-indigo-600 font-mono text-xs font-bold uppercase tracking-widest">PRODUCT ACCELERATORS</span>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-text-primary mt-2">
            AI-Engineered to Fast-Track Your Applications
          </h2>
          <p className="mt-4 text-text-secondary">
            Ditch hours of writing blocks. Create structured descriptions and scan keywords to land more job invite links automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((f, idx) => (
            <div
              key={idx}
              className="bg-card p-6 rounded-2xl border border-border shadow-sm relative group hover:shadow-md transition-all hover:translate-y-[-2px]"
            >
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center mb-5 group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-200">
                {f.icon}
              </div>
              <h3 className="font-sans font-bold text-text-primary text-lg mb-2">{f.title}</h3>
              <p className="text-text-secondary text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it Works */}
      <section className="py-20 bg-indigo-550 bg-indigo-900 text-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-indigo-400 font-mono text-sm uppercase">GUIDED ROADMAP</span>
            <h2 className="text-3xl font-bold mt-2">How ResumeForge AI Works</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, idx) => (
              <div key={idx} className="relative">
                <div className="text-5xl font-mono font-extrabold text-indigo-700/60 mb-4">{s.step}</div>
                <h3 className="text-lg font-bold mb-2">{s.title}</h3>
                <p className="text-indigo-200 text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-20">
          <span className="text-indigo-600 font-mono text-xs font-bold uppercase tracking-widest">SUCCESS STORIES</span>
          <h2 className="text-3xl font-extrabold text-text-primary mt-2">Drove career jumps across tech teams</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
            <div className="flex gap-0.5 text-yellow-400 mb-4">
              {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
            </div>
            <p className="text-text-secondary text-sm leading-relaxed italic mb-6">
              "The ATS analyzer pinpointed exact missing criteria in my software developer CV. I applied the recommendations, raised my score to 92%, and secured Google interview invitation within four days!"
            </p>
            <div>
              <div className="font-bold text-text-primary text-sm">Marcus Vance</div>
              <div className="text-xs text-text-secondary font-mono">Senior Engineer @ Google</div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
            <div className="flex gap-0.5 text-yellow-400 mb-4">
              {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
            </div>
            <p className="text-text-secondary text-sm leading-relaxed italic mb-6">
              "Felt completely stuck drafting professional descriptions. The click project generation drafting bullets instantly, presenting quantitative outcomes that felt written by elite executives."
            </p>
            <div>
              <div className="font-bold text-text-primary text-sm">Avery Thorne</div>
              <div className="text-xs text-text-secondary font-mono">Product Lead @ Stripe</div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
            <div className="flex gap-0.5 text-yellow-400 mb-4">
              {[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
            </div>
            <p className="text-text-secondary text-sm leading-relaxed italic mb-6">
              "Creating standard templates inside normal processors takes forever. The easy dynamic switching layouts inside builder is spectacular. It prints flawless PDF results perfectly tailored."
            </p>
            <div>
              <div className="font-bold text-text-primary text-sm">Elena Rostova</div>
              <div className="text-xs text-text-secondary font-mono">UX Lead @ Airbnb</div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-24 bg-card px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-indigo-600 font-mono text-sm uppercase tracking-wider flex items-center justify-center gap-1">
              <HelpCircle className="w-4 h-4" /> RECURRING CONCERNS
            </span>
            <h2 className="text-3xl font-extrabold text-text-primary mt-2">Frequently Asked Questions</h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => {
              const active = activeFaq === idx;
              return (
                <div
                  key={idx}
                  className="border border-border rounded-2xl overflow-hidden transition-all duration-200"
                >
                  <button
                    onClick={() => setActiveFaq(active ? null : idx)}
                    className="w-full flex justify-between items-center px-6 py-5.5 text-left text-text-primary font-semibold font-sans hover:bg-background cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-5 h-5 text-text-secondary transition-transform ${active ? 'rotate-180' : ''}`} />
                  </button>
                  {active && (
                    <div className="px-6 pb-6 text-sm text-text-secondary leading-relaxed font-sans bg-background">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-indigo-600 text-white relative overflow-hidden text-center scale-95 rounded-3xl max-w-7xl mx-auto mb-20 px-6">
        <div className="absolute top-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-505/50 rounded-full mix-blend-multiply filter blur-3xl opacity-50 -z-10 pointer-events-none"></div>
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight">Boost your career callback rates today</h2>
          <p className="mt-4 text-indigo-100 text-base">
            Equip yourself with the tools required to clear recruitment ATS gates safely. Build, design and analyze resumes in minutes.
          </p>
          <div className="mt-8 flex justify-center">
            <button
              onClick={onStart}
              className="bg-card hover:bg-surface text-indigo-700 font-bold px-8 py-4.5 rounded-2xl shadow-xl transition-all hover:scale-[1.03] cursor-pointer flex items-center gap-2"
            >
              Get Started Free <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-12 px-6 text-center text-text-secondary text-xs font-mono">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-1.5 font-bold text-text-primary text-sm">
            <Sparkles className="w-4 h-4 text-indigo-600" /> ResumeForge AI
          </div>
          <div>&copy; 2026 ResumeForge AI SaaS platform. Built securely for career success.</div>
          <div className="flex gap-4">
            <span className="hover:underline cursor-pointer">Security Protocol</span>
            <span className="hover:underline cursor-pointer">Cookie Details</span>
            <span className="hover:underline cursor-pointer">Contact Support</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
