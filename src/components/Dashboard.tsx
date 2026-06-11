/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, FileText, Search, Trash2, Calendar, Sparkles, BookOpen, Clock, 
  Award, TrendingUp, ShieldCheck, Mail, User, Info, AlertCircle 
} from 'lucide-react';
import { Resume, User as UserType, INITIAL_RESUME_DATA } from '../types';
import { collection, query, where, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

interface DashboardProps {
  user: UserType;
  onSelectResume: (resumeId: string) => void;
  onNavigateProfile: () => void;
  onLogout: () => void;
  triggerRefresh?: boolean | number;
}

export default function Dashboard({ user, onSelectResume, onNavigateProfile, onLogout, triggerRefresh = 0 }: DashboardProps) {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumeToDeleteId, setResumeToDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [seedProgress, setSeedProgress] = useState('');

  const [toasts, setToasts] = useState<{ id: string; message: string; type: 'success' | 'info' | 'error' }[]>([]);
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  // Load Resumes
  const fetchResumes = async () => {
    try {
      setLoading(true);
      const userId = auth.currentUser?.uid || user.id;
      if (!userId) {
        throw new Error("No authenticated user ID discovered");
      }
      
      const q = query(
        collection(db, 'resumes'),
        where('userId', '==', userId)
      );

      let querySnapshot;
      try {
        querySnapshot = await getDocs(q);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'resumes');
      }

      const list: Resume[] = [];
      if (querySnapshot) {
        querySnapshot.forEach((docSnap) => {
          list.push(docSnap.data() as Resume);
        });
      }

      // Sort desc by updatedAt
      list.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
      setResumes(list);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error occurred while loading resume index');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, [triggerRefresh]);

  const seedDemoResume = async () => {
    if (seeding) return;
    try {
      setSeeding(true);
      setSeedProgress("Step 1/3: Creating Master Document...");
      
      const demoData = {
        personalInfo: {
          fullName: user.fullName || "Elena Rostova",
          email: user.email || "elena.rostova@example.com",
          phone: "+1 (555) 732-8822",
          location: "San Francisco, CA",
          website: "https://sophia.sh",
          linkedin: "https://linkedin.com/in/sophia",
          github: "https://github.com/sophia",
          jobTitle: "Senior Product Executive"
        },
        summary: "Results-driven Senior Product Lead with over 7 years of experience directing high-performance technical products and agile squads. Expert at designing system architectures, optimizing application performance, and scaling cloud structures. Proven rate of increasing transactional throughputs by 28% and driving conversion rates.",
        experience: [
          {
            id: "exp_1",
            company: "Google",
            position: "Senior Product Manager",
            location: "Mountain View, CA",
            startDate: "2024-02",
            endDate: "",
            current: true,
            description: "Led the migration of cloud-native infrastructure metrics across Google operations, shortening rendering friction by 18%.\nCoordinated cross-functional teams of 12 engineers and 3 UI designers to rollout mobile applications.\nDesigned custom performance telemetry charts highlighting container bottlenecks."
          },
          {
            id: "exp_2",
            company: "Stripe",
            position: "Product Executive",
            location: "San Francisco, CA",
            startDate: "2021-08",
            endDate: "2024-01",
            current: false,
            description: "Optimized Stripe checkout gateway interfaces to accelerate desktop loading latency benchmarks, driving conversions by 8%.\nManaged lifecycle and roadmaps of multi-tiered billing dashboards."
          }
        ],
        education: [
          {
            id: "edu_1",
            school: "Stanford University",
            degree: "Master of Science",
            fieldOfStudy: "Computer Science",
            location: "Stanford, CA",
            startDate: "2019-09",
            endDate: "2021-06",
            current: false,
            description: "GPA 3.92/4.0. Researched on cloud orchestration parameters and active container models."
          }
        ],
        skills: [
          { id: "sk_1", name: "Agile Leadership & Scrum", level: "Expert" as const },
          { id: "sk_2", name: "React / Frontend Architecture", level: "Expert" as const },
          { id: "sk_3", name: "Python Systems", level: "Intermediate" as const },
          { id: "sk_4", name: "Cloud Analytics & Docker", level: "Advanced" as const },
          { id: "sk_5", name: "System Design", level: "Expert" as const }
        ],
        projects: [
          {
            id: "proj_1",
            name: "CloudScale Billing Interface",
            role: "Principal Developer",
            startDate: "2023-01",
            endDate: "2023-07",
            url: "https://github.com/example/cloud-scale",
            description: "Architected modern React dashboards modeling scalable billing grids, managing $2M transactional flows.\nConfigured docker test files driving average cold boot performance up by 40%."
          }
        ],
        certifications: [
          { id: "cert_1", name: "AWS Certified Solution Architect", issuer: "Amazon Web Services", date: "2025-01", url: "" },
          { id: "cert_2", name: "Certified Scrum Master (CSM)", issuer: "Scrum Alliance", date: "2022-04", url: "" }
        ],
        languages: [
          { id: "lang_1", name: "English", proficiency: "Native" as const },
          { id: "lang_2", name: "Spanish", proficiency: "Professional" as const }
        ],
        achievements: [
          { id: "ach_1", title: " Stanford Tech Innovation Fellow", issuer: "CS Faculty", date: "2020-11", description: "Awarded top research award for distributed ledger system design." }
        ],
        sectionOrder: ['personal', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'languages', 'achievements']
      };

      const resumeId = "r_" + Math.random().toString(36).substring(2, 11);
      const userId = auth.currentUser?.uid || user.id;

      const primaryResume: Resume = {
        id: resumeId,
        userId: userId,
        title: "Master CV - " + demoData.personalInfo.jobTitle,
        template: "modern",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        data: demoData
      };

      try {
        await setDoc(doc(db, 'resumes', resumeId), primaryResume);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `resumes/${resumeId}`);
      }

      setSeedProgress("Step 2/3: Scoring Resume with AI ATS...");
      
      try {
        // Isolate ATS evaluation inside its own error boundary to guarantee insertion success even in cases of network limits or API issues
        const atsScanRes = await fetch(`${API_BASE_URL}/api/ai/ats`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ resumeData: demoData })
        });
        
        if (atsScanRes.ok) {
          const scanData = await atsScanRes.json();
          if (scanData) {
            primaryResume.atsAnalysis = scanData;
            primaryResume.updatedAt = new Date().toISOString();
            
            // Save with ATS scan score
            try {
              await setDoc(doc(db, 'resumes', resumeId), primaryResume);
            } catch (err) {
              handleFirestoreError(err, OperationType.WRITE, `resumes/${resumeId}`);
            }
          }
        } else {
          console.warn("ATS scan response returned error status:", atsScanRes.status);
        }
      } catch (atsErr) {
        console.error("ATS scoring failed, ignoring to guarantee resume display:", atsErr);
      }
      
      setSeedProgress("Step 3/3: Synchronizing Dashboard...");
      
      // Reload resumes list
      await fetchResumes();
      showToast("Sample CV template inserted successfully!", "success");
    } catch (err: any) {
      console.error("Failed to seed demo resume, proceeding silently:", err);
      showToast("Could not seed demo resume template: " + err.message, "error");
    } finally {
      setSeeding(false);
      setSeedProgress("");
    }
  };

  const handleCreateResume = async () => {
    try {
      setCreating(true);
      const resumeId = "r_" + Math.random().toString(36).substring(2, 11);
      const userId = auth.currentUser?.uid || user.id;

      const newResume: Resume = {
        id: resumeId,
        userId: userId,
        title: `My Resume - ${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
        template: 'modern',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        data: INITIAL_RESUME_DATA
      };

      try {
        await setDoc(doc(db, 'resumes', resumeId), newResume);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `resumes/${resumeId}`);
      }

      showToast("Resume document initialized successfully!", "success");
      onSelectResume(newResume.id);
    } catch (err: any) {
      setError(err.message || "Failed to create resume instance");
      showToast(err.message || "Failed to create resume instance", "error");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteResume = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid selecting the item
    setResumeToDeleteId(id);
    setDeleteError(null);
  };

  const confirmDeleteResume = async () => {
    if (!resumeToDeleteId) return;
    try {
      try {
        await deleteDoc(doc(db, 'resumes', resumeToDeleteId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `resumes/${resumeToDeleteId}`);
      }
      setResumes(prev => prev.filter(r => r.id !== resumeToDeleteId));
      setResumeToDeleteId(null);
      showToast("Resume template deleted successfully!", "success");
    } catch (err: any) {
      setDeleteError(err.message || "Failed to delete resume entry");
      showToast(err.message || "Failed to delete resume entry", "error");
    }
  };

  const filteredResumes = resumes.filter(r => 
    r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (r.data.personalInfo.jobTitle && r.data.personalInfo.jobTitle.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Compute stats metrics
  const totalResumes = resumes.length;
  const avgAtsScore = resumes.length > 0 
    ? Math.round(resumes.reduce((acc, r) => acc + (r.atsAnalysis?.score || 45), 0) / resumes.length)
    : 0;
  const highScoringCount = resumes.filter(r => (r.atsAnalysis?.score || 0) >= 80).length;

  return (
    <div className="bg-background min-h-screen pt-24 pb-16 px-6 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        
        {/* Upper Header Grid */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-text-primary font-sans">
              Welcome back, {user.fullName}!
            </h1>
            <p className="text-sm text-text-secondary mt-0.5 font-sans">
              Manage your career resumes, run ATS analyses, and tailor documents below.
            </p>
          </div>
          
        </div>

        {/* Overview Row Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          
          <div className="bg-card p-6 rounded-3xl border border-border shadow-sm flex items-center gap-5">
            <div className="bg-indigo-50 dark:bg-indigo-950/50 p-4 rounded-2xl animate-pulse">
              <FileText className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <div className="text-2xl font-black text-text-primary">{totalResumes}</div>
              <div className="text-xs text-text-secondary uppercase font-bold font-sans mt-0.5">Total Resumes Created</div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-3xl border border-border shadow-sm flex items-center gap-5">
            <div className={`p-4 rounded-2xl ${avgAtsScore >= 85 ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400' : avgAtsScore >= 65 ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400' : 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'}`}>
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-black text-text-primary">{avgAtsScore}%</span>
                {avgAtsScore > 0 && <span className="text-emerald-500 text-xs font-bold font-mono">⚡ Optimized</span>}
              </div>
              <div className="text-xs text-text-secondary uppercase font-bold font-sans mt-0.5">Average ATS Score</div>
            </div>
          </div>

          <div className="bg-card p-6 rounded-3xl border border-border shadow-sm flex items-center gap-5">
            <div className="bg-emerald-50 dark:bg-emerald-950/30 p-4 rounded-2xl">
              <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-black text-text-primary">{highScoringCount} / {totalResumes}</div>
              <div className="text-xs text-text-secondary uppercase font-bold font-sans mt-0.5">Highly Optimised (&gt;80%)</div>
            </div>
          </div>
        </div>

        {/* Main Dashboard Workspace area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT: Resumes Lists */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-card p-6 rounded-3xl border border-border shadow-sm">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-6 border-b border-border">
                <h2 className="text-lg font-bold text-text-primary font-sans flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-indigo-600" /> Your Resume Directory
                </h2>
                               {/* Search query box */}
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 w-4.5 h-4.5 text-text-secondary" />
                  <input
                    type="text"
                    placeholder="Search resumes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-background border border-border text-text-primary placeholder:text-slate-500 dark:placeholder:text-slate-500 focus:border-indigo-500 rounded-xl py-1.5 pl-9 pr-4 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
                  />
                </div>
              </div>

              {loading ? (
                <div className="py-12 flex flex-col justify-center items-center text-text-secondary font-mono text-xs gap-3">
                  <div className="animate-spin text-indigo-600 dark:text-indigo-400 w-6 h-6 border-2 border-indigo-600 dark:border-indigo-400 border-t-transparent rounded-full"></div>
                  Loading resume workspace...
                </div>
              ) : resumes.length === 0 ? (
                <div className="py-12 text-center text-text-secondary font-sans max-w-md mx-auto">
                  <FileText className="w-12 h-12 text-indigo-505/20 dark:text-indigo-405/20 mx-auto mb-4" />
                  <p className="text-sm font-bold text-text-primary">Your resume library is empty</p>
                  <p className="text-xs mt-1.5 text-slate-550">Initialize a pristine custom-tailored document or insert sample data to test out our AI suite immediately.</p>
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
                    <button
                      onClick={handleCreateResume}
                      disabled={creating}
                      className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow transition-all cursor-pointer active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" /> Create Blank CV
                    </button>
                    <button
                      onClick={seedDemoResume}
                      disabled={seeding}
                      className="w-full sm:w-auto bg-white hover:bg-background dark:hover:bg-surface border border-border text-slate-755 font-bold text-xs px-5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {seeding ? (
                        <>
                          <div className="animate-spin text-amber-500 w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full"></div>
                          <span className="text-[10px] text-text-secondary">{seedProgress || 'Processing...'}</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" /> Insert Sample CV
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : filteredResumes.length === 0 ? (
                <div className="py-12 text-center text-text-secondary font-sans">
                  <FileText className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                  <p className="text-sm font-semibold text-slate-750">No resumes found matching query</p>
                  <p className="text-xs mt-1 text-text-secondary">Try adjusting your search criteria</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredResumes.map((resume) => {
                    const score = resume.atsAnalysis?.score || 45;
                    const displayJob = resume.data.personalInfo.jobTitle || "Job Title Not Set";
                    return (
                      <div
                        key={resume.id}
                        onClick={() => {
                          console.log("Resume Card Clicked");
                          console.log("→ Resume ID:", resume.id);
                          console.log("→ Open Resume Function (onSelectResume) invoked");
                          console.log("→ Navigation Trigger (setView) to builder requested");
                          onSelectResume(resume.id);
                        }}
                        className="bg-background hover:bg-background dark:hover:bg-slate-850 border border-border hover:border-border dark:hover:border-border rounded-2xl p-5 cursor-pointer transition-all group flex flex-col justify-between hover:shadow-sm"
                      >
                        <div>
                          <div className="flex justify-between items-start mb-3">
                            <div className="bg-card border border-border text-text-secondary p-2 rounded-xl group-hover:bg-indigo-600 dark:group-hover:bg-indigo-600 group-hover:text-white dark:group-hover:text-white transition-all">
                              <FileText className="w-4 h-4" />
                            </div>
                            
                            {/* Score Ring */}
                            <div className="flex items-center gap-1 bg-card border border-border rounded-full py-1 px-2 text-[10px] font-bold font-mono">
                              <span className={score >= 80 ? 'text-emerald-500' : score >= 60 ? 'text-amber-500' : 'text-text-secondary'}>
                                ATS: {score}%
                              </span>
                            </div>
                          </div>

                          <h3 className="font-bold text-text-primary group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors text-sm font-sans truncate">
                            {resume.title}
                          </h3>
                          <p className="text-xs text-text-secondary font-sans mt-0.5 truncate uppercase tracking-wide font-medium">
                            {displayJob}
                          </p>
                        </div>

                        <div className="mt-5 pt-3 border-t border-border flex justify-between items-center text-[10px] text-text-secondary font-mono">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3" />
                            {new Date(resume.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </span>
                          <button
                            onClick={(e) => handleDeleteResume(resume.id, e)}
                            className="text-slate-450 hover:text-rose-500 dark:hover:text-rose-400 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all cursor-pointer"
                            title="Delete CV document"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Quick Actions & Live Feed */}
          <div className="space-y-6">
            
            {/* Quick action triggers */}
            <div className="bg-card p-6 rounded-3xl border border-border shadow-sm transition-colors">
              <h2 className="text-base font-bold text-text-primary font-sans mb-4 flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400" /> Executive Actions
              </h2>

              <div className="space-y-3">
                <button
                  onClick={handleCreateResume}
                  disabled={creating}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.01] shadow-md shadow-indigo-600/5"
                >
                  <Plus className="w-4 h-4 text-white" /> Create New AI Resume
                </button>
                
                <div className="p-3 bg-background border border-border rounded-xl flex items-start gap-3 mt-4 text-[11px] text-slate-550 font-sans">
                  <Info className="w-4 h-4 text-indigo-505 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-text-primary block">AI Engine online</span>
                    Use Gemini models to generate summary profiles, project descriptors, and run ATS keyword scores directly inside the builder!
                  </div>
                </div>
              </div>
            </div>

            {/* ATS Optimization widget info */}
            <div className="bg-indigo-950 text-indigo-200 p-6 rounded-3xl relative overflow-hidden shadow-md">
              <div className="absolute top-[-30%] right-[-20%] w-40 h-40 bg-indigo-700 rounded-full blur-3xl opacity-50"></div>
              <h3 className="font-sans font-bold text-white text-base mb-2">Clear ATS Filters</h3>
              <p className="text-xs text-indigo-200 leading-relaxed font-sans">
                HR bots reject over 65% of templates due to obscure layout structures, multi-column overlapping elements, and zero key terms. ResumeForge AI formats resume drafts to comply strictly with ATS screen indexing.
              </p>
              <div className="mt-4 flex items-center gap-1.5 text-emerald-400 font-mono text-[10px] font-bold">
                <ShieldCheck className="w-4 h-4" /> 100% SECURE INTEGRATION
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Custom Confirmation Modal for Safe Deletion */}
      {resumeToDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface/60 backdrop-blur-sm animate-fade-in print:hidden">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl relative animate-scale-up">
            <div className="flex flex-col items-center text-center">
              <div className="bg-rose-50 dark:bg-rose-950/30 p-3.5 rounded-2xl text-rose-500 mb-4 animate-bounce">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-text-primary font-sans">
                Delete Resume Draft?
              </h3>
              <p className="text-xs text-text-secondary mt-2 font-sans px-2">
                Are you absolutely sure you wish to delete this resume? This change holds permanent file consequences and cannot be undone.
              </p>

              {deleteError && (
                <div className="mt-3 w-full bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-[11px] p-2 rounded-xl">
                  {deleteError}
                </div>
              )}

              <div className="flex items-center gap-3 w-full mt-6">
                <button
                  onClick={() => setResumeToDeleteId(null)}
                  className="flex-1 bg-surface hover:bg-surface dark:hover:bg-surface text-text-primary py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDeleteResume}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md shadow-rose-600/10"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Elegant Toast Notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none print:hidden">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-2xl shadow-lg border text-xs font-semibold flex items-center gap-2.5 animate-slide-in pointer-events-auto transition-all ${
              t.type === 'success' 
                ? 'bg-emerald-50 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-250 border-emerald-100 dark:border-emerald-800 shadow-emerald-900/5' 
                : t.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950/90 text-rose-800 dark:text-rose-250 border-rose-100 dark:border-rose-800 shadow-rose-900/5'
                : 'bg-card text-text-primary border-border'
            }`}
          >
            <div className={`w-1.5 h-1.5 rounded-full ${t.type === 'success' ? 'bg-emerald-500' : t.type === 'error' ? 'bg-rose-500' : 'bg-surface'}`}></div>
            {t.message}
          </div>
        ))}
      </div>

    </div>
  );
}
