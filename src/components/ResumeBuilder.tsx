/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, Save, Sparkles, FileDown, Eye, RefreshCw, LayoutTemplate, 
  Trash2, Plus, MoveUp, MoveDown, BookOpen, User, Briefcase, Award, 
  GraduationCap, ClipboardList, Laptop, Languages, AlertCircle, CheckCircle2, 
  Lightbulb, Check, Cross, X, Send, Network, Cpu, FileHeart, Copy, FileUp
} from 'lucide-react';
import { 
  Resume, ResumeData, PersonalInfo, Experience, Education, Skill, Project, 
  Certification, Language, Achievement, INITIAL_RESUME_DATA, ATSAnalysis, JobMatchAnalysis 
} from '../types';
import ResumeTemplates from './ResumeTemplates';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType } from '../lib/firebase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const getSectionIcon = (sectionId: string) => {
  switch (sectionId) {
    case 'personal': return <User className="w-3.5 h-3.5 shrink-0" />;
    case 'summary': return <ClipboardList className="w-3.5 h-3.5 shrink-0" />;
    case 'experience': return <Briefcase className="w-3.5 h-3.5 shrink-0" />;
    case 'education': return <GraduationCap className="w-3.5 h-3.5 shrink-0" />;
    case 'skills': return <Laptop className="w-3.5 h-3.5 shrink-0" />;
    case 'projects': return <LayoutTemplate className="w-3.5 h-3.5 shrink-0" />;
    case 'certifications': return <Award className="w-3.5 h-3.5 shrink-0" />;
    case 'languages': return <Languages className="w-3.5 h-3.5 shrink-0" />;
    case 'achievements': return <Sparkles className="w-3.5 h-3.5 shrink-0" />;
    default: return <ClipboardList className="w-3.5 h-3.5 shrink-0" />;
  }
};

interface ResumeBuilderProps {
  user: any;
  resumeId: string;
  onBack: () => void;
}

export default function ResumeBuilder({ user, resumeId, onBack }: ResumeBuilderProps) {
  const [resume, setResume] = useState<Resume | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'content' | 'ats' | 'match'>('content');
  const [activeSection, setActiveSection] = useState<string>('personal');
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [mobileMode, setMobileMode] = useState<'editor' | 'preview'>('editor');
  const [importing, setImporting] = useState(false);

  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImportResume = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validExtensions = ['.pdf', '.docx'];
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (!validExtensions.includes(ext)) {
      showToast("Unsupported document format! Only PDF and DOCX files are allowed.", "error");
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      showToast("Chosen document is too large! Maximum limit is 8MB.", "error");
      return;
    }

    setImporting(true);
    showToast("Reading your document file data...", "info");

    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const result = reader.result as string;
          const base64Data = result.split(',')[1] || result;

          showToast("AI is parsing and restructuring your resume content...", "info");

          const response = await fetch(`${API_BASE_URL}/api/ai/import-resume`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${user.token}`
            },
            body: JSON.stringify({
              fileName: file.name,
              fileType: file.type || (ext === '.pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
              fileData: base64Data
            })
          });

          if (response.ok) {
            const extractedResumeData = await response.json();
            
            if (extractedResumeData && extractedResumeData.personalInfo) {
              handleDataChange(extractedResumeData);
              showToast("Outstanding! Resume parameters imported and parsed successfully.", "success");
            } else {
              showToast("The document could not be structured. Please verify file content and try again.", "error");
            }
          } else {
            const errPayload = await response.json().catch(() => ({}));
            showToast(errPayload.error || "Model server failed to extract structured fields.", "error");
          }
        } catch (innerErr) {
          console.error("Payload process error:", innerErr);
          showToast("Failed to process document file payload.", "error");
        } finally {
          setImporting(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      };

      reader.onerror = () => {
        showToast("Error reading the local document file.", "error");
        setImporting(false);
      };

      reader.readAsDataURL(file);
    } catch (err) {
      console.error("Resume file import failed:", err);
      showToast("Resume file import failed.", "error");
      setImporting(false);
    }
  };

  useEffect(() => {
    if (activeSection) {
      const activeElement = document.getElementById(`section-tab-${activeSection}`);
      if (activeElement && tabsContainerRef.current) {
        const container = tabsContainerRef.current;
        const containerWidth = container.clientWidth;
        const elementLeft = activeElement.offsetLeft;
        const elementWidth = activeElement.clientWidth;
        
        container.scrollTo({
          left: elementLeft - containerWidth / 2 + elementWidth / 2,
          behavior: 'smooth'
        });
      }
    }
  }, [activeSection]);

  // Custom PDF Filename States
  const [showFilenameModal, setShowFilenameModal] = useState(false);
  const [customFilename, setCustomFilename] = useState('');

  // AI Modal States
  const [aiSummaryModal, setAiSummaryModal] = useState(false);
  const [aiSummaryRole, setAiSummaryRole] = useState('');
  const [aiSummaryDetails, setAiSummaryDetails] = useState('');
  const [aiSummaryResults, setAiSummaryResults] = useState<string[]>([]);
  const [generatingSummary, setGeneratingSummary] = useState(false);

  // AI Project Bullet States
  const [aiProjectModal, setAiProjectModal] = useState<{ open: boolean; projId: string }>({ open: false, projId: '' });
  const [aiProjectRole, setAiProjectRole] = useState('');
  const [aiProjectDetails, setAiProjectDetails] = useState('');
  const [aiProjectResults, setAiProjectResults] = useState<string[]>([]);
  const [generatingProject, setGeneratingProject] = useState(false);

  // ATS and Match states
  const [jobDescription, setJobDescription] = useState('');
  const [scanningAts, setScanningAts] = useState(false);
  const [runningMatch, setRunningMatch] = useState(false);
  const [improvementsDone, setImprovementsDone] = useState<Record<string, boolean>>({});
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [appliedSummarySuccess, setAppliedSummarySuccess] = useState(false);

  const [improvingResume, setImprovingResume] = useState(false);
  const [improvementResults, setImprovementResults] = useState<any | null>(null);

  const triggerResumeImprovement = async () => {
    if (!resume) return;
    setImprovingResume(true);
    setImprovementResults(null);
    showToast("AI is generating improvement blueprint...", "info");
    console.time('AI:ImproveResume:Network');
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/improve-resume`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${user.token}`
        },
        body: JSON.stringify({ resumeData: resume.data, jobDescription })
      });
      console.timeEnd('AI:ImproveResume:Network');
      if (res.ok) {
        const data = await res.json();
        setImprovementResults(data);
        showToast("Improvement blueprint generated successfully!", "success");
      } else {
        showToast("Failed to generate improvement blueprint. Server offline.", "error");
      }
    } catch (err) {
      console.timeEnd('AI:ImproveResume:Network');
      console.error("AI Improvement failure:", err);
      showToast("An error occurred during AI improvement evaluation.", "error");
    } finally {
      setImprovingResume(false);
    }
  };

  const applyImprovements = () => {
    if (!resume || !improvementResults) return;

    const currentData = { ...resume.data };
    let appliedSomething = false;

    const sug = improvementResults.suggestedImprovements;

    if (sug) {
      if (sug.summary) {
        currentData.summary = sug.summary;
        appliedSomething = true;
      }

      if (sug.skills && Array.isArray(sug.skills)) {
        const existingNames = new Set(currentData.skills.map(s => s.name.toLowerCase()));
        const addedSkills = sug.skills
          .map((skillName: string) => typeof skillName === 'string' ? skillName.replace(/^(Frontend|Backend|Database|Tools|Cloud|Programming Languages|Other):\s*/i, '').trim() : '')
          .filter((skillName: string) => skillName && !existingNames.has(skillName.toLowerCase()))
          .map((skillName: string) => ({
            id: `ski_${Math.random().toString(36).substr(2, 9)}`,
            name: skillName,
            level: "Intermediate"
          }));
        if (addedSkills.length > 0) {
          currentData.skills = [...currentData.skills, ...addedSkills];
          appliedSomething = true;
        }
      }

      if (sug.experience && Array.isArray(sug.experience)) {
        currentData.experience = currentData.experience.map(exp => {
          const matchingSug = sug.experience.find((e: any) => e.id === exp.id);
          if (matchingSug && matchingSug.improved) {
            appliedSomething = true;
            return { ...exp, description: matchingSug.improved };
          }
          return exp;
        });
      }

      if (sug.projects && Array.isArray(sug.projects)) {
        currentData.projects = currentData.projects.map(proj => {
          const matchingSug = sug.projects.find((p: any) => p.id === proj.id);
          if (matchingSug && matchingSug.improved) {
            appliedSomething = true;
            return { ...proj, description: matchingSug.improved };
          }
          return proj;
        });
      }
    }

    if (appliedSomething) {
      handleDataChange(currentData);
      showToast("AI-improved structures and keywords applied directly!", "success");
      setImprovementResults(null);
    } else {
      showToast("All improvements are already fully integrated in your current draft.", "info");
    }
  };

  const [toasts, setToasts] = useState<{ id: string; message: string; type: 'success' | 'info' | 'error' }[]>([]);
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  // Load resume data
  useEffect(() => {
    const fetchResume = async () => {
      if (!resumeId) return;
      try {
        setLoading(true);
        let docSnap;
        try {
          docSnap = await getDoc(doc(db, 'resumes', resumeId));
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `resumes/${resumeId}`);
        }

        if (docSnap && docSnap.exists()) {
          const target = docSnap.data() as Resume;
          // Security verification in client
          const userId = auth.currentUser?.uid || user.id;
          if (target.userId !== userId) {
            showToast("Unauthorized entry to resume doc", "error");
            onBack();
            return;
          }
          setResume(target);
          setAiSummaryRole(target.data.personalInfo.jobTitle || '');
        } else {
          showToast("No matching resume record discovered", "error");
          onBack();
        }
      } catch (err) {
        console.error("Failed to load resume details:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchResume();
  }, [resumeId]);

  // Debounced auto save
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const handleDataChange = (updatedData: ResumeData) => {
    if (!resume) return;

    const updatedResume = {
      ...resume,
      data: updatedData,
      updatedAt: new Date().toISOString()
    };
    setResume(updatedResume);
    setSaveStatus('saving');

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      syncResumeWithDb(updatedResume);
    }, 1200);
  };

  const syncResumeWithDb = async (currResume: Resume) => {
    console.time(`Resume:Save:FirestoreWrite:${currResume.id}`);
    try {
      try {
        await setDoc(doc(db, 'resumes', currResume.id), currResume);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `resumes/${currResume.id}`);
      }
      console.timeEnd(`Resume:Save:FirestoreWrite:${currResume.id}`);
      setSaveStatus('saved');
    } catch (err) {
      console.timeEnd(`Resume:Save:FirestoreWrite:${currResume.id}`);
      console.error("Auto save failure:", err);
      setSaveStatus('error');
    }
  };

  // Helper trigger explicit save
  const forceManualSave = async () => {
    if (!resume) return;
    setSaving(true);
    console.time('Resume:Save:ManualTotal');
    await syncResumeWithDb(resume);
    console.timeEnd('Resume:Save:ManualTotal');
    setSaving(false);
    showToast("Resume template synchronized! Saved safely to Cloud.", "success");
  };

  const handleTemplateSwitch = (newTemplate: 'modern' | 'professional' | 'minimal' | 'developer') => {
    if (!resume) return;
    const updated = { ...resume, template: newTemplate };
    setResume(updated);
    syncResumeWithDb(updated);
  };

  const handleTitleSwap = (newTitle: string) => {
    if (!resume) return;
    const updated = { ...resume, title: newTitle };
    setResume(updated);
    syncResumeWithDb(updated);
  };

  // --- SUBSECTION MANAGEMENT HELPERS ---

  const updatePersonalInfo = (field: keyof PersonalInfo, value: string) => {
    if (!resume) return;
    const updatedPersonal = { ...resume.data.personalInfo, [field]: value };
    handleDataChange({
      ...resume.data,
      personalInfo: updatedPersonal
    });
    if (field === 'jobTitle') setAiSummaryRole(value);
  };

  const handleSummaryChange = (val: string) => {
    if (!resume) return;
    handleDataChange({
      ...resume.data,
      summary: val
    });
  };

  // Reusable collection dynamic modification methods
  const addListEntry = (sectionKey: 'experience' | 'education' | 'skills' | 'projects' | 'certifications' | 'languages' | 'achievements', defaultItem: any) => {
    if (!resume) return;
    const list = [...(resume.data[sectionKey] || []) as any];
    const itemWithId = { ...defaultItem, id: `${sectionKey.substr(0,3)}_${Math.random().toString(36).substr(2,9)}` };
    list.push(itemWithId);
    handleDataChange({
      ...resume.data,
      [sectionKey]: list
    });

    const sectionNames: Record<string, string> = {
      skills: 'Skill',
      experience: 'Experience position',
      education: 'Education degree',
      certifications: 'Certification'
    };
    if (sectionNames[sectionKey]) {
      showToast(`${sectionNames[sectionKey]} added successfully!`, 'success');
    }
  };

  const updateListEntry = (sectionKey: 'experience' | 'education' | 'skills' | 'projects' | 'certifications' | 'languages' | 'achievements', itemId: string, field: string, value: any) => {
    if (!resume) return;
    const list = [...(resume.data[sectionKey] || []) as any];
    const index = list.findIndex(item => item.id === itemId);
    if (index !== -1) {
      list[index] = { ...list[index], [field]: value };
      handleDataChange({
        ...resume.data,
        [sectionKey]: list
      });
    }
  };

  const deleteListEntry = (sectionKey: 'experience' | 'education' | 'skills' | 'projects' | 'certifications' | 'languages' | 'achievements', itemId: string) => {
    if (!resume) return;
    const list = [...(resume.data[sectionKey] || []) as any].filter(item => item.id !== itemId);
    handleDataChange({
      ...resume.data,
      [sectionKey]: list
    });

    const sectionNames: Record<string, string> = {
      skills: 'Skill',
      experience: 'Experience position',
      education: 'Education degree',
      projects: 'Project details',
      certifications: 'Certification',
      languages: 'Language',
      achievements: 'Achievement'
    };
    const name = sectionNames[sectionKey] || 'Section item';
    showToast(`${name} deleted successfully!`, 'success');
  };

  // Section position up/down mechanics
  const shiftSectionOrder = (idx: number, direction: 'up' | 'down') => {
    if (!resume) return;
    const order = [...resume.data.sectionOrder];
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= order.length) return;

    // Swap elements
    const temp = order[idx];
    order[idx] = order[targetIdx];
    order[targetIdx] = temp;

    handleDataChange({
      ...resume.data,
      sectionOrder: order
    });
  };

  // --- AI ACTIONS HANDLERS ---

  const triggerAiSummaryGeneration = async () => {
    setGeneratingSummary(true);
    setAiSummaryResults([]);
    console.time('AI:GenerateSummary:Network');
    try {
      const activeSkills = resume?.data.skills.map(s => s.name) || [];
      const res = await fetch(`${API_BASE_URL}/api/ai/summary`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: aiSummaryRole,
          details: aiSummaryDetails,
          skills: activeSkills
        })
      });
      console.timeEnd('AI:GenerateSummary:Network');

      if (res.ok) {
        const payload = await res.json();
        setAiSummaryResults(payload.summaries || []);
      } else {
        showToast("Failed to hit AI Summary builder service", "error");
      }
    } catch (err) {
      console.timeEnd('AI:GenerateSummary:Network');
      console.error(err);
      showToast("Model server error during profile summary creation", "error");
    } finally {
      setGeneratingSummary(false);
    }
  };

  const triggerAiProjectDescriptions = async (projId: string) => {
    const proj = resume?.data.projects.find(p => p.id === projId);
    if (!proj) return;

    setAiProjectModal({ open: true, projId });
    setAiProjectRole(proj.role || '');
    setAiProjectDetails('');
    setAiProjectResults([]);
  };

  const executeAiProjectGeneration = async () => {
    const proj = resume?.data.projects.find(p => p.id === aiProjectModal.projId);
    if (!proj) return;

    setGeneratingProject(true);
    console.time('AI:GenerateProject:Network');
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/project`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectName: proj.name,
          role: aiProjectRole,
          roughDetails: aiProjectDetails
        })
      });
      console.timeEnd('AI:GenerateProject:Network');

      if (res.ok) {
        const payload = await res.json();
        setAiProjectResults(payload.descriptions || []);
      }
    } catch (err) {
      console.timeEnd('AI:GenerateProject:Network');
      console.error(err);
    } finally {
      setGeneratingProject(false);
    }
  };

  // Run ATS scans
  const triggerAtsScan = async () => {
    if (!resume) return;
    setScanningAts(true);
    console.time('AI:AtsScan:Network');
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/ats`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData: resume.data, jobDescription })
      });
      console.timeEnd('AI:AtsScan:Network');
      if (res.ok) {
        const scanPayload: ATSAnalysis = await res.json();
        const updatedResume = {
          ...resume,
          atsAnalysis: scanPayload
        };
        setResume(updatedResume);
        syncResumeWithDb(updatedResume);
        showToast("ATS Scan completed successfully!", "success");
      } else {
        showToast("Failed to complete ATS Scan. Server error.", "error");
      }
    } catch (err) {
      console.timeEnd('AI:AtsScan:Network');
      console.error(err);
      showToast("An error occurred during ATS Scan.", "error");
    } finally {
      setScanningAts(false);
    }
  };

  // Run Match job scans
  const triggerJobDescriptionMatch = async () => {
    if (!resume || !jobDescription.trim()) {
      showToast("Please paste the target recruiter Job Description first!", "info");
      return;
    }
    setRunningMatch(true);
    console.time('AI:JobMatch:Network');
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/job-match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData: resume.data, jobDescription })
      });
      console.timeEnd('AI:JobMatch:Network');
      if (res.ok) {
        const matchPayload: JobMatchAnalysis = await res.json();
        const updatedResume = {
          ...resume,
          jobMatch: {
            jobDescription,
            analysis: matchPayload
          }
        };
        setResume(updatedResume);
        syncResumeWithDb(updatedResume);
        showToast("Job Match alignment complete!", "success");
      } else {
        showToast("Failed to run Job Match alignment. Server error.", "error");
      }
    } catch (err) {
      console.timeEnd('AI:JobMatch:Network');
      console.error(err);
      showToast("An error occurred during Job Match processing.", "error");
    } finally {
      setRunningMatch(false);
    }
  };

  const handleCopySummary = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const handleApplySummary = (text: string) => {
    handleSummaryChange(text);
    setAppliedSummarySuccess(true);
    setTimeout(() => setAppliedSummarySuccess(false), 3500);
  };

  const initiatePdfDownload = () => {
    const fullName = ((data && data.personalInfo && data.personalInfo.fullName) || 'Candidate').trim();
    const prefillName = `${fullName.replace(/\s+/g, '_')}_Resume`;
    setCustomFilename(prefillName);
    setShowFilenameModal(true);
  };

  // Direct trigger window print download with advanced HTML2PDF export & sandbox fallback
  const downloadPdfAsPrint = (specifiedFilename?: string) => {
    const resumeElement = document.getElementById('resume-container');
    if (!resumeElement) {
      showToast("Resume preview element not found. Please select a template.", "error");
      return;
    }

    showToast("Preparing document for PDF export...", "info");

    const fallbackToPrint = () => {
      try {
        // Create a temporary hidden print iframe
        const printIframe = document.createElement('iframe');
        printIframe.style.position = 'fixed';
        printIframe.style.right = '0';
        printIframe.style.bottom = '0';
        printIframe.style.width = '0';
        printIframe.style.height = '0';
        printIframe.style.border = '0';
        printIframe.style.visibility = 'hidden';
        document.body.appendChild(printIframe);

        const pri = printIframe.contentWindow;
        if (!pri) {
          showToast("Direct frame print blocked. Proceeding with standard device print.", "info");
          window.focus();
          window.print();
          return;
        }

        // Gather existing document styles, fonts, and stylesheets
        const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
          .map(style => style.outerHTML)
          .join('\n');

        const docTitle = specifiedFilename 
          ? (specifiedFilename.toLowerCase().endsWith('.pdf') ? specifiedFilename.slice(0, -4) : specifiedFilename)
          : `${(data.personalInfo && data.personalInfo.fullName) || 'Resume'}_CV`;

        pri.document.open();
        pri.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>${docTitle}</title>
              <meta charset="utf-8" />
              ${styles}
              <style>
                /* Core print resets to guarantee pristine paper aesthetics */
                body {
                  background: #ffffff !important;
                  background-color: #ffffff !important;
                  color: #111827 !important;
                  margin: 0 !important;
                  padding: 0 !important;
                  width: 100% !important;
                  font-family: "Inter", system-ui, sans-serif;
                }
                #resume-container {
                  border: none !important;
                  box-shadow: none !important;
                  padding: 0 !important;
                  margin: 0 !important;
                  width: 100% !important;
                  max-width: 100% !important;
                  min-height: 0 !important;
                }
                /* For templates with dark backgrounds, print nicely */
                .bg-emerald-950 {
                  background-color: #064e3b !important;
                  -webkit-print-color-adjust: exact !important;
                  print-color-adjust: exact !important;
                }
                .text-emerald-400 {
                  color: #34d399 !important;
                }
                /* Custom print sizing margin */
                @page {
                  size: A4 portrait;
                  margin: 15mm 15mm 15mm 15mm;
                }
              </style>
            </head>
            <body>
              <div id="resume-container">
                ${resumeElement.innerHTML}
              </div>
              <script>
                window.onload = function() {
                  setTimeout(function() {
                    window.focus();
                    window.print();
                    setTimeout(function() {
                      window.frameElement.remove();
                    }, 500);
                  }, 350);
                };
              </script>
            </body>
          </html>
        `);
        pri.document.close();
      } catch (e) {
        console.error("Advanced template print failed, falling back to standard print:", e);
        window.focus();
        window.print();
      }
    };

    const triggerHtml2Pdf = () => {
      const element = document.getElementById('resume-container');
      if (!element) {
        fallbackToPrint();
        return;
      }

      let cleanFileName = '';
      if (specifiedFilename) {
        cleanFileName = specifiedFilename.trim();
        if (!cleanFileName.toLowerCase().endsWith('.pdf')) {
          cleanFileName += '.pdf';
        }
      } else {
        const fullName = (data.personalInfo && data.personalInfo.fullName) || 'Resume';
        cleanFileName = `${fullName.replace(/\s+/g, '_')}_CV.pdf`;
      }

      // Optimize page sizing, margins, and page-break rules
      const options = {
        margin: [10, 10, 10, 10], // Balanced A4 margin
        filename: cleanFileName,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2.2, 
          useCORS: true, 
          letterRendering: true,
          logging: false,
          scrollY: 0,
          scrollX: 0
        },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { 
          mode: ['css', 'legacy'], 
          avoid: ['.break-inside-avoid', 'h1', 'h2', 'h3'] 
        }
      };

      // Cache original styles of the container on screen
      const originalMinHeight = element.style.minHeight;
      const originalHeight = element.style.height;
      const originalBoxShadow = element.style.boxShadow;
      const originalBorder = element.style.border;
      const originalWidth = element.style.width;
      const originalMaxWidth = element.style.maxWidth;
      const originalMinWidth = element.style.minWidth;
      const originalPaddingTop = element.style.paddingTop;
      const originalPaddingBottom = element.style.paddingBottom;
      const originalPaddingLeft = element.style.paddingLeft;
      const originalPaddingRight = element.style.paddingRight;
      const originalOverflow = element.style.overflow;
      const elementsToRestore: { el: HTMLElement; originalMarginBottom: string }[] = [];

      // Apply temporary print-optimized screen styles before capturing
      // This allows the container height to fit naturally on a single A4 page if the content is short.
      element.style.setProperty('min-height', '0px', 'important');
      element.style.setProperty('height', 'auto', 'important');
      element.style.setProperty('box-shadow', 'none', 'important');
      element.style.setProperty('border', 'none', 'important');
      element.style.setProperty('width', '800px', 'important');
      element.style.setProperty('max-width', '800px', 'important');
      element.style.setProperty('min-width', '800px', 'important');

      // Set elegant initial print padding to frame content beautifully on standard A4 page width
      element.style.setProperty('padding-top', '24px', 'important');
      element.style.setProperty('padding-bottom', '24px', 'important');
      element.style.setProperty('padding-left', '32px', 'important');
      element.style.setProperty('padding-right', '32px', 'important');

      // Calculate initial layout metrics
      const usablePageHeight = 800 * (277 / 190); // ~1166.3 pixels based on A4 ratio and [10,10,10,10] margins
      let currentHeight = element.scrollHeight || element.clientHeight;
      let pageCount = Math.ceil(currentHeight / usablePageHeight);
      let overflow = currentHeight % usablePageHeight;

      console.log(`[PDF Initial Measurement] Measured height: ${currentHeight}px (usable page height: ${usablePageHeight.toFixed(1)}px), page count: ${pageCount}, overflow: ${overflow.toFixed(1)}px`);

      // Prevent blank final page caused by tiny overflows (padding, margins, subpixel rounding)
      // Apply safe spacing adjustments only if the overflow is small (<100px) and consists of trailing spacing
      const overflowThreshold = 100;
      if (pageCount > 1 && overflow > 0 && overflow < overflowThreshold) {
        console.log(`[PDF Export Optimization] Tiny trailing overflow of ${overflow.toFixed(1)}px detected (< ${overflowThreshold}px). Applying safe spacing override...`);
        
        // 1. Temporarily reduce bottom padding of #resume-container
        element.style.setProperty('padding-bottom', '4px', 'important');
        
        // 2. Temporarily remove the margin-bottom from the last visible section inside columns or containers
        const trailingDivs = Array.from(element.querySelectorAll('div'))
          .filter(div => (div.classList.contains('mb-6') || div.classList.contains('print:mb-4')) && !div.nextElementSibling) as HTMLElement[];
        
        trailingDivs.forEach(div => {
          elementsToRestore.push({ el: div, originalMarginBottom: div.style.marginBottom });
          div.style.setProperty('margin-bottom', '0', 'important');
        });
        
        // Re-measure final layout height and update metrics
        currentHeight = element.scrollHeight || element.clientHeight;
        overflow = currentHeight % usablePageHeight;
        pageCount = Math.ceil(currentHeight / usablePageHeight);
      }

      // Explicit logs required by specifications: final scrollHeight, usable page height, overflow amount
      console.log(`[PDF Export Metrics] final scrollHeight: ${currentHeight}px`);
      console.log(`[PDF Export Metrics] usable page height: ${usablePageHeight.toFixed(1)}px`);
      console.log(`[PDF Export Metrics] overflow amount: ${overflow.toFixed(1)}px`);
      console.log(`[PDF Export Metrics] calculated page count: ${pageCount}`);

      // Sanitize OKLCH colors in stylesheets before running html2pdf to prevent html2canvas crashes
      const originalDisabledStates = new Map();
      const styleBackups = new Map();
      const inlineStyleElementsToRestore = new Map();

      // Helper function to precisely convert oklch to rgb in JS
      const oklchToRgb = (l: number, c: number, h: number, a?: number) => {
        try {
          const hueRad = (h * Math.PI) / 180;
          const L_val = l;
          const a_val = c * Math.cos(hueRad);
          const b_val = c * Math.sin(hueRad);
          
          const l_lms = L_val + 0.3963377774 * a_val + 0.2158037573 * b_val;
          const m_lms = L_val - 0.1055613458 * a_val - 0.0638541728 * b_val;
          const s_lms = L_val - 0.0894841775 * a_val - 1.2914855480 * b_val;
          
          const l_cube = l_lms * l_lms * l_lms;
          const m_cube = m_lms * m_lms * m_lms;
          const s_cube = s_lms * s_lms * s_lms;
          
          let r_lin =  4.0767416621 * l_cube - 3.3077115913 * m_cube + 0.2309699292 * s_cube;
          let g_lin = -1.2684380046 * l_cube + 2.6097574011 * m_cube - 0.3413193965 * s_cube;
          let b_lin = -0.0041960863 * l_cube - 0.7034186147 * m_cube + 1.7076147010 * s_cube;
          
          const gamma = (val: number) => {
            const absVal = Math.abs(val);
            const result = absVal <= 0.0031308 ? 12.92 * absVal : 1.055 * Math.pow(absVal, 1 / 2.4) - 0.055;
            return val < 0 ? -result : result;
          };
          
          const r = Math.max(0, Math.min(255, Math.round(gamma(r_lin) * 255)));
          const g = Math.max(0, Math.min(255, Math.round(gamma(g_lin) * 255)));
          const b = Math.max(0, Math.min(255, Math.round(gamma(b_lin) * 255)));
          
          if (a !== undefined && !isNaN(a)) {
            return `rgba(${r}, ${g}, ${b}, ${a})`;
          }
          return `rgb(${r}, ${g}, ${b})`;
        } catch {
          return 'rgb(100, 116, 139)';
        }
      };

      const restoreStyles = () => {
        // Restore style tags or link disabled states
        originalDisabledStates.forEach((disabledState, el) => {
          try {
            el.disabled = disabledState;
            const backup = styleBackups.get(el);
            if (backup !== null && backup !== undefined) {
              el.textContent = backup;
            }
          } catch {}
        });

        // Remove temporary sanitized style tags
        const tempElements = document.querySelectorAll('style[data-pdf-temp-style]');
        tempElements.forEach(item => item.remove());

        // Restore inline element styles
        inlineStyleElementsToRestore.forEach((originalCss, childEl) => {
          try {
            childEl.style.cssText = originalCss;
          } catch {}
        });

        // Restore original margins of any adjusted last-child section elements
        elementsToRestore.forEach(({ el, originalMarginBottom }) => {
          if (originalMarginBottom) {
            el.style.marginBottom = originalMarginBottom;
          } else {
            el.style.removeProperty('margin-bottom');
          }
        });

        // Safe restore of original on-screen styling
        if (originalMinHeight) {
          element.style.minHeight = originalMinHeight;
        } else {
          element.style.removeProperty('min-height');
        }
        if (originalHeight) {
          element.style.height = originalHeight;
        } else {
          element.style.removeProperty('height');
        }
        if (originalBoxShadow) {
          element.style.boxShadow = originalBoxShadow;
        } else {
          element.style.removeProperty('box-shadow');
        }
        if (originalBorder) {
          element.style.border = originalBorder;
        } else {
          element.style.removeProperty('border');
        }
        if (originalWidth) {
          element.style.width = originalWidth;
        } else {
          element.style.removeProperty('width');
        }
        if (originalMaxWidth) {
          element.style.maxWidth = originalMaxWidth;
        } else {
          element.style.removeProperty('max-width');
        }
        if (originalMinWidth) {
          element.style.minWidth = originalMinWidth;
        } else {
          element.style.removeProperty('min-width');
        }
        if (originalPaddingTop) {
          element.style.paddingTop = originalPaddingTop;
        } else {
          element.style.removeProperty('padding-top');
        }
        if (originalPaddingBottom) {
          element.style.paddingBottom = originalPaddingBottom;
        } else {
          element.style.removeProperty('padding-bottom');
        }
        if (originalPaddingLeft) {
          element.style.paddingLeft = originalPaddingLeft;
        } else {
          element.style.removeProperty('padding-left');
        }
        if (originalPaddingRight) {
          element.style.paddingRight = originalPaddingRight;
        } else {
          element.style.removeProperty('padding-right');
        }
        if (originalOverflow) {
          element.style.overflow = originalOverflow;
        } else {
          element.style.removeProperty('overflow');
        }
      };

      let stylesRestored = false;
      const restoreStylesWrapper = () => {
        if (!stylesRestored) {
          restoreStyles();
          stylesRestored = true;
        }
      };

      try {
        // Find all stylesheets (style and link tags) representing CSS rules
        const stylesheetElements = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')) as (HTMLStyleElement | HTMLLinkElement)[];

        stylesheetElements.forEach((el, index) => {
          let cssText = '';
          
          try {
            // If it is a style tag, check textContent first for speed and cross-origin avoidance
            if (el.tagName.toLowerCase() === 'style') {
              cssText = el.textContent || '';
            } else {
              // Check sheet rules
              const sheet = el.sheet as CSSStyleSheet | null;
              if (sheet) {
                const rules = Array.from(sheet.cssRules || sheet.rules);
                rules.forEach(rule => {
                  cssText += rule.cssText + '\n';
                });
              }
            }
          } catch (err) {
            console.warn(`[PDF Sanitizer] Could not read CSS rules directly from sheet ${index}:`, err);
            if (el.tagName.toLowerCase() === 'style') {
              cssText = el.textContent || '';
            }
          }

          if (cssText && cssText.includes('oklch')) {
            // Store the original backup & disabled state of this element
            originalDisabledStates.set(el, el.disabled);
            styleBackups.set(el, el.tagName.toLowerCase() === 'style' ? el.textContent : null);

            // Replace all oklch() color declarations in the rules with standard rgb/rgba formulas
            const sanitizedCss = cssText.replace(/oklch\(([^)]+)\)/g, (match, content) => {
              try {
                const parts = content.trim().split(/[\s/]+/);
                if (parts.length >= 3) {
                  let lStr = parts[0];
                  let cStr = parts[1];
                  let hStr = parts[2];
                  let aStr = parts[3];

                  let l = lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
                  let c = parseFloat(cStr);
                  let h = parseFloat(hStr);
                  let a = aStr ? (aStr.endsWith('%') ? parseFloat(aStr) / 100 : parseFloat(aStr)) : undefined;

                  if (!isNaN(l) && !isNaN(c) && !isNaN(h)) {
                    return oklchToRgb(l, c, h, a);
                  }
                }
                return 'rgb(100, 116, 139)';
              } catch {
                return 'rgb(100, 116, 139)';
              }
            });

            // Disable the original stylesheet
            el.disabled = true;

            // Inject a temporary, fully sanitized style element with rgb colors
            const tempStyle = document.createElement('style');
            tempStyle.setAttribute('data-pdf-temp-style', 'true');
            tempStyle.textContent = sanitizedCss;
            document.head.appendChild(tempStyle);
          }
        });

        // Traversal sanitation of inline element style attributes that might contain oklch
        try {
          const allChildren = element.querySelectorAll('*');
          allChildren.forEach((childEl: any) => {
            if (childEl && childEl.style && childEl.style.cssText && childEl.style.cssText.includes('oklch')) {
              inlineStyleElementsToRestore.set(childEl, childEl.style.cssText);
              const originalInlineCss = childEl.style.cssText;
              const sanitizedInlineCss = originalInlineCss.replace(/oklch\(([^)]+)\)/g, (match: string, content: string) => {
                try {
                  const parts = content.trim().split(/[\s/]+/);
                  if (parts.length >= 3) {
                    let lStr = parts[0];
                    let cStr = parts[1];
                    let hStr = parts[2];
                    let aStr = parts[3];

                    let l = lStr.endsWith('%') ? parseFloat(lStr) / 100 : parseFloat(lStr);
                    let c = parseFloat(cStr);
                    let h = parseFloat(hStr);
                    let a = aStr ? (aStr.endsWith('%') ? parseFloat(aStr) / 100 : parseFloat(aStr)) : undefined;

                    if (!isNaN(l) && !isNaN(c) && !isNaN(h)) {
                      return oklchToRgb(l, c, h, a);
                    }
                  }
                  return 'rgb(100, 116, 139)';
                } catch {
                  return 'rgb(100, 116, 139)';
                }
              });
              childEl.style.cssText = sanitizedInlineCss;
            }
          });
        } catch (e) {
          console.warn("[PDF Sanitizer] Inline element traversal error handled safely:", e);
        }

        let canvasRef: any = null;
        (window as any).html2pdf()
          .set(options)
          .from(element)
          .toPdf()
          .get('canvas')
          .then((canvas: any) => {
            canvasRef = canvas;
          })
          .get('pdf')
          .then((pdf: any) => {
            if (!canvasRef) return;
            const canvasWidth = canvasRef.width;
            const canvasHeight = canvasRef.height;
            
            const pageWidth = 190; // A4 width in mm minus margins (210 - 20)
            const pageHeight = 277; // A4 height in mm minus margins (297 - 20)
            
            const imgWidth = pageWidth;
            const imgHeight = imgWidth * (canvasHeight / canvasWidth);
            const pageCount = Math.ceil(imgHeight / pageHeight);
            
            const numberOfPagesActuallyAdded = pdf.internal.getNumberOfPages();
            const heightLeft = imgHeight - pageHeight;
            
            // Remaining image height on the last page in mm
            const remainingHeight = imgHeight % pageHeight;
            
            // Requirements: Log the exact metrics for forensic logging
            console.log(`[PDF Forensic Metrics] canvas width: ${canvasWidth}`);
            console.log(`[PDF Forensic Metrics] canvas height: ${canvasHeight}`);
            console.log(`[PDF Forensic Metrics] image width: ${imgWidth}`);
            console.log(`[PDF Forensic Metrics] image height: ${imgHeight}`);
            console.log(`[PDF Forensic Metrics] page height: ${pageHeight}`);
            console.log(`[PDF Forensic Metrics] remaining height: ${remainingHeight}`);
            console.log(`[PDF Forensic Metrics] page count: ${pageCount}`);
            
            // Additional required metrics structure
            console.log(`[PDF Forensic Metrics] canvas.height: ${canvasHeight}`);
            console.log(`[PDF Forensic Metrics] imgHeight: ${imgHeight}`);
            console.log(`[PDF Forensic Metrics] pageHeight: ${pageHeight}`);
            console.log(`[PDF Forensic Metrics] heightLeft: ${heightLeft}`);
            console.log(`[PDF Forensic Metrics] pageCount: ${pageCount}`);
            console.log(`[PDF Forensic Metrics] number of pages actually added: ${numberOfPagesActuallyAdded}`);
            
            // Determine if trailing height is less than 50px (At 1px = 190/800 = 0.2375mm, 50px maps to 11.875mm)
            const thresholdPx = 50;
            const thresholdMm = thresholdPx * (pageWidth / 800);
            
            if (numberOfPagesActuallyAdded > 1 && remainingHeight > 0 && remainingHeight < thresholdMm) {
              console.log(`[PDF Blank Page Prevention] Remaining height (${remainingHeight.toFixed(3)}mm) is less than 50px equivalent (${thresholdMm.toFixed(3)}mm). Deleting final blank page added by standard loop...`);
              pdf.deletePage(numberOfPagesActuallyAdded);
              console.log(`[PDF Blank Page Prevention] Final page removed successfully. Actual page count: ${pdf.internal.getNumberOfPages()}`);
            }
          })
          .save()
          .then(() => {
            restoreStylesWrapper();
            showToast("PDF downloaded successfully!", "success");
          })
          .catch((err: any) => {
            restoreStylesWrapper();
            console.error("html2pdf generation error:", err);
            showToast("Direct download failed. Initializing standard system print...", "info");
            fallbackToPrint();
          });
      } catch (err: any) {
        restoreStylesWrapper();
        console.error("html2pdf generation setup error:", err);
        showToast("Direct download failed. Initializing standard system print...", "info");
        fallbackToPrint();
      }
    };

    // @ts-ignore
    if (window.html2pdf) {
      triggerHtml2Pdf();
    } else {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.onload = () => {
        triggerHtml2Pdf();
      };
      script.onerror = () => {
        console.warn("Could not load html2pdf from CDN, calling standard iframe print fallback instead.");
        fallbackToPrint();
      };
      document.body.appendChild(script);
    }
  };

  if (loading) {
    return (
      <div className="bg-background min-h-screen pt-24 pb-16 px-6 flex flex-col justify-center items-center text-xs text-text-secondary font-mono gap-3">
        <RefreshCw className="w-6 h-6 text-indigo-600 animate-spin" />
        Configuring full-stack AI Resume editor workbench...
      </div>
    );
  }

  if (!resume) return null;

  const data = resume.data;

  return (
    <div className="bg-surface min-h-screen pt-20 pb-12 print:p-0 transition-colors duration-200">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 print:p-0">
        
        {/* Sticky Mobile View Selector (Editor / Preview) */}
        <div className="sticky top-[52px] z-30 lg:hidden print:hidden bg-surface/95 backdrop-blur-md py-3 -mx-4 px-4 border-b border-border/60 dark:border-border/60 transition-colors mb-6 shadow-sm">
          <div className="bg-card border border-border p-1 rounded-2xl flex max-w-md mx-auto">
            <button
              onClick={() => setMobileMode('editor')}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px] ${
                mobileMode === 'editor' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-text-secondary hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" /> Editor
            </button>
            <button
              onClick={() => setMobileMode('preview')}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px] ${
                mobileMode === 'preview' 
                  ? 'bg-indigo-600 text-white shadow-sm' 
                  : 'text-text-secondary hover:text-slate-700 dark:hover:text-slate-200'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" /> Preview
            </button>
          </div>
        </div>

        {/* Floating Configuration bar */}
        <div className="bg-card/85 backdrop-blur-md border border-border/80 dark:border-border p-4 rounded-3xl mb-6 flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-4 shadow-sm print:hidden transition-colors">
          <div className="flex items-center gap-4 w-full xl:w-auto">
            <button
              onClick={onBack}
              className="bg-background hover:bg-surface dark:hover:bg-surface text-text-secondary p-2.5 rounded-xl cursor-pointer transition-all active:scale-[0.98] min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0"
              title="Return to list dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="shrink min-w-0">
              <input
                type="text"
                value={resume.title}
                onChange={(e) => handleTitleSwap(e.target.value)}
                className="font-bold text-text-primary bg-transparent hover:bg-background dark:hover:bg-surface max-w-xs md:max-w-md px-1.5 py-0.5 rounded focus:outline-none focus:ring-1 focus:ring-indigo-505 font-sans transition-colors text-sm sm:text-base placeholder:text-slate-500 dark:placeholder:text-slate-500"
              />
              <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-text-secondary font-mono">
                {saveStatus === 'saving' && <span className="text-amber-500 animate-pulse flex items-center gap-1"><RefreshCw className="w-3 animate-spin shrink-0" /> Saving changes...</span>}
                {saveStatus === 'saved' && <span className="text-emerald-500 flex items-center gap-1">✓ Saved securely</span>}
                {saveStatus === 'error' && <span className="text-rose-500 flex items-center gap-1">✕ Sync failure</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full xl:w-auto">
            
            {/* Simple Template Switching dropdown - Segmented Grid on Mobile, Flex on Desktop */}
            <div className="grid grid-cols-4 sm:flex bg-surface border border-border p-1 rounded-2xl w-full sm:w-auto shrink-0">
              {(['modern', 'professional', 'minimal', 'developer'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => handleTemplateSwitch(t)}
                  className={`py-2 px-1 sm:px-3.5 sm:py-1.5 rounded-xl text-[10px] sm:text-xs font-bold font-mono tracking-wide uppercase transition-all whitespace-nowrap cursor-pointer text-center ${
                    resume.template === t 
                      ? 'bg-indigo-600 text-white shadow-sm' 
                      : 'text-text-secondary hover:text-slate-850 dark:hover:text-slate-205'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Document Actions - Balanced Grid on Mobile, Flex on Desktop */}
            <div className="grid grid-cols-[1.4fr_0.8fr_1fr] sm:flex sm:items-center gap-2 w-full sm:w-auto">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleImportResume}
                accept=".pdf,.docx"
                className="hidden"
              />
              
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                className="bg-card border border-border text-text-primary hover:bg-background dark:hover:bg-surface focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 font-bold text-[10px] sm:text-xs py-3 px-1.5 sm:py-2.5 sm:px-4 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer shadow-sm active:scale-[0.98] transition-all min-h-[44px] sm:min-h-0 disabled:opacity-50"
              >
                {importing ? (
                  <RefreshCw className="w-3.5 h-3.5 text-text-primary shrink-0 animate-spin" />
                ) : (
                  <FileUp className="w-3.5 h-3.5 text-text-primary shrink-0" />
                )}
                <span className="whitespace-nowrap">{importing ? 'Importing...' : 'Import Resume'}</span>
              </button>

              <button
                onClick={forceManualSave}
                className="bg-card border border-border text-text-primary hover:bg-background dark:hover:bg-surface focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 font-bold text-[10px] sm:text-xs py-3 px-1.5 sm:py-2.5 sm:px-4 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer shadow-sm active:scale-[0.98] transition-all min-h-[44px] sm:min-h-0"
              >
                <Save className="w-3.5 h-3.5 text-text-primary shrink-0" /> <span className="whitespace-nowrap">Save</span>
              </button>
              
              <button
                onClick={initiatePdfDownload}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] sm:text-xs py-3 px-1.5 sm:py-2.5 sm:px-4 rounded-xl flex items-center justify-center gap-1 sm:gap-1.5 cursor-pointer shadow-md shadow-indigo-600/20 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 active:scale-[0.98] transition-all min-h-[44px] sm:min-h-0"
              >
                <FileDown className="w-3.5 h-3.5 text-white shrink-0" /> <span className="whitespace-nowrap">Download</span>
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Splitscreen Columns Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start print:block print:p-0">
          
          {/* LEFT COLUMN: Input form editors and AI hubs */}
          <div className={`lg:col-span-2 space-y-6 print:hidden ${mobileMode === 'editor' ? 'block' : 'hidden lg:block'}`}>
            
            {/* Active Sub Tabs - Compact Grid Layout on Mobile, Stacked flex on Desktop */}
            <div className="bg-card border border-border p-1.5 rounded-2xl grid grid-cols-3 gap-1">
              <button
                onClick={() => setActiveTab('content')}
                className={`py-3 px-1 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold font-sans transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center min-h-[44px] ${
                  activeTab === 'content' 
                    ? 'bg-indigo-50 dark:bg-indigo-900 text-indigo-700 dark:text-accent shadow-sm' 
                    : 'text-text-secondary hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full">Content</span>
              </button>
              <button
                onClick={() => setActiveTab('ats')}
                className={`py-3 px-1 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold font-sans transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center min-h-[44px] ${
                  activeTab === 'ats' 
                    ? 'bg-indigo-50 dark:bg-indigo-900 text-indigo-700 dark:text-accent shadow-sm' 
                    : 'text-text-secondary hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Cpu className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full">ATS Scan</span>
              </button>
              <button
                onClick={() => setActiveTab('match')}
                className={`py-3 px-1 sm:py-2 rounded-xl text-[10px] sm:text-xs font-bold font-sans transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 cursor-pointer text-center min-h-[44px] ${
                  activeTab === 'match' 
                    ? 'bg-indigo-50 dark:bg-indigo-900 text-indigo-700 dark:text-accent shadow-sm' 
                    : 'text-text-secondary hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Network className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full">Job Match</span>
              </button>
            </div>

            {/* TAB CONTENT: Content Configuration Forms */}
            {activeTab === 'content' && (
              <div className="bg-card rounded-3xl border border-border p-4 sm:p-6 space-y-6">
                
                {/* Accordions control buttons list - Horizontal Native Scroll on mobile, Wrap on Desktop */}
                <div className="relative -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-border">
                  {/* Left-right fade indicators on mobile to hint scrollability */}
                  <div className="absolute left-0 top-0 bottom-3 w-6 bg-gradient-to-r from-white dark:from-slate-900 to-transparent pointer-events-none z-10 sm:hidden"></div>
                  <div className="absolute right-0 top-0 bottom-3 w-6 bg-gradient-to-l from-white dark:from-slate-900 to-transparent pointer-events-none z-10 sm:hidden"></div>
                  
                  <div 
                    ref={tabsContainerRef}
                    className="flex flex-nowrap sm:flex-wrap gap-2 pb-3 overflow-x-auto sm:overflow-visible no-scrollbar scroll-smooth snap-x snap-mandatory"
                  >
                    {data.sectionOrder.map(s => {
                      const active = activeSection === s;
                      return (
                        <button
                          key={s}
                          id={`section-tab-${s}`}
                          onClick={() => setActiveSection(s)}
                          className={`text-[10px] sm:text-xs font-bold font-mono tracking-wide px-3 sm:px-3.5 py-2 rounded-xl cursor-pointer capitalize transition-all shrink-0 min-h-[38px] flex items-center gap-1.5 snap-center ${
                            active 
                              ? 'bg-slate-900 dark:bg-indigo-600 text-white shadow-sm' 
                              : 'bg-surface text-text-secondary hover:bg-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          {getSectionIcon(s)}
                          <span>{s}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* DYNAMIC FORMS SECTION */}
                
                {/* 1. Personal Information */}
                {activeSection === 'personal' && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Personal Information</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">FULL NAME</label>
                        <input
                          type="text"
                          value={data.personalInfo.fullName}
                          onChange={(e) => updatePersonalInfo('fullName', e.target.value)}
                          placeholder="Elena Rostova"
                          className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2 px-3 text-xs font-sans text-text-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">TARGET JOB TITLE</label>
                        <input
                          type="text"
                          value={data.personalInfo.jobTitle}
                          onChange={(e) => updatePersonalInfo('jobTitle', e.target.value)}
                          placeholder="Senior Product Manager"
                          className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2 px-3 text-xs font-sans text-text-primary font-semibold"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">EMAIL ADDRESS</label>
                        <input
                          type="email"
                          value={data.personalInfo.email}
                          onChange={(e) => updatePersonalInfo('email', e.target.value)}
                          placeholder="elena.rostova@example.com"
                          className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2 px-3 text-xs font-sans text-text-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">PHONE NUMBER</label>
                        <input
                          type="text"
                          value={data.personalInfo.phone}
                          onChange={(e) => updatePersonalInfo('phone', e.target.value)}
                          placeholder="+1 (555) 723-8323"
                          className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2 px-3 text-xs font-sans text-text-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">LOCATION (CITY, STATE)</label>
                        <input
                          type="text"
                          value={data.personalInfo.location}
                          onChange={(e) => updatePersonalInfo('location', e.target.value)}
                          placeholder="San Francisco, CA"
                          className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2 px-3 text-xs font-sans text-text-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">PORTFOLIO WEBSITE</label>
                        <input
                          type="text"
                          value={data.personalInfo.website}
                          onChange={(e) => updatePersonalInfo('website', e.target.value)}
                          placeholder="https://elena.sh"
                          className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2 px-3 text-xs font-sans text-text-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">LINKEDIN URL</label>
                        <input
                          type="text"
                          value={data.personalInfo.linkedin}
                          onChange={(e) => updatePersonalInfo('linkedin', e.target.value)}
                          placeholder="https://linkedin.com/in/elena"
                          className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2 px-3 text-xs font-sans text-text-primary"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">GITHUB URL</label>
                        <input
                          type="text"
                          value={data.personalInfo.github}
                          onChange={(e) => updatePersonalInfo('github', e.target.value)}
                          placeholder="https://github.com/elena"
                          className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2 px-3 text-xs font-sans text-text-primary"
                        />
                      </div>

                    </div>
                  </div>
                )}

                {/* 2. Professional Summary */}
                {activeSection === 'summary' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Professional Summary</h3>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-2 mb-1.5">
                        <label className="text-[10px] font-bold text-text-secondary font-mono">SUMMARY OVERVIEW</label>
                        <button
                          onClick={() => {
                            setAiSummaryModal(true);
                            setAiSummaryResults([]);
                          }}
                          className="w-full sm:w-auto bg-indigo-50 dark:bg-indigo-900 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-accent font-bold text-[10px] px-3 py-1.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors border border-indigo-200 dark:border-indigo-800 shadow-sm"
                        >
                          <Sparkles className="w-3.5 h-3.5" /> Generate Summary
                        </button>
                      </div>
                      <textarea
                        value={data.summary}
                        onChange={(e) => handleSummaryChange(e.target.value)}
                        placeholder="Detail your professional value, key technical methodologies, and most impactful targets..."
                        rows={6}
                        className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-505 rounded-xl py-2.5 px-3.5 text-xs font-sans text-text-primary leading-relaxed"
                      />
                    </div>
                  </div>
                )}

                {/* 3. Experience */}
                {activeSection === 'experience' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Professional Experience</h3>
                      <button
                        onClick={() => addListEntry('experience', { company: '', position: '', location: '', startDate: '', endDate: '', current: false, description: '' })}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3 py-2 rounded-xl flex items-center gap-1 hover:translate-y-[-1px] transition-all cursor-pointer shadow-sm shadow-indigo-600/5"
                      >
                        <Plus className="w-3.5" /> Add Experience Position
                      </button>
                    </div>

                    {data.experience.length === 0 ? (
                      <p className="text-text-secondary text-center text-xs py-4">No work history added yet</p>
                    ) : (
                      <div className="space-y-6">
                        {data.experience.map((exp, idx) => (
                          <div key={exp.id} className="p-4 rounded-2xl bg-background border border-border relative space-y-3">
                            <button
                              onClick={() => deleteListEntry('experience', exp.id)}
                              className="absolute top-4 right-4 text-text-secondary hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 dark:bg-rose-950 dark:hover:bg-rose-950 transition-all cursor-pointer"
                              title="Delete experience"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="font-bold text-text-primary font-mono text-[10px] border-b pb-1 pr-8">EXPERIENCE POSITION #{idx + 1}</div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">COMPANY NAME</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Google"
                                  value={exp.company}
                                  onChange={(e) => updateListEntry('experience', exp.id, 'company', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">POSITION TITLE</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Senior PM"
                                  value={exp.position}
                                  onChange={(e) => updateListEntry('experience', exp.id, 'position', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-semibold text-slate-850"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">LOCATION</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Mountain View, CA"
                                  value={exp.location}
                                  onChange={(e) => updateListEntry('experience', exp.id, 'location', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-text-secondary font-mono">START MONTH/YEAR</label>
                                  <input
                                    type="text"
                                    placeholder="YYYY-MM"
                                    value={exp.startDate}
                                    onChange={(e) => updateListEntry('experience', exp.id, 'startDate', e.target.value)}
                                    className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-text-secondary font-mono">END MONTH/YEAR</label>
                                  <input
                                    type="text"
                                    placeholder={exp.current ? 'Present' : 'YYYY-MM'}
                                    disabled={exp.current}
                                    value={exp.endDate}
                                    onChange={(e) => updateListEntry('experience', exp.id, 'endDate', e.target.value)}
                                    className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs disabled:opacity-50"
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 mt-2">
                              <input
                                type="checkbox"
                                id={`current_${exp.id}`}
                                checked={exp.current}
                                onChange={(e) => {
                                  updateListEntry('experience', exp.id, 'current', e.target.checked);
                                  if (e.target.checked) updateListEntry('experience', exp.id, 'endDate', '');
                                }}
                                className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer placeholder:text-slate-500 dark:placeholder:text-slate-500"
                              />
                              <label htmlFor={`current_${exp.id}`} className="text-[10px] text-text-secondary font-semibold font-mono cursor-pointer select-none">I CURRENTLY WORK HERE</label>
                            </div>

                            <div className="space-y-1.5 mt-1">
                              <label className="text-[9px] font-bold text-text-secondary font-mono block mb-1.5">BULLET DESCRIPTION (ONE BULLET PER LINE)</label>
                              <textarea
                                placeholder="• Developed scalable payment modules decreasing friction by 25%..."
                                value={exp.description}
                                onChange={(e) => updateListEntry('experience', exp.id, 'description', e.target.value)}
                                rows={4}
                                className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-2 px-3 text-xs font-sans text-text-primary leading-relaxed"
                              />
                            </div>

                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Education */}
                {activeSection === 'education' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Education History</h3>
                      <button
                        onClick={() => addListEntry('education', { school: '', degree: '', fieldOfStudy: '', location: '', startDate: '', endDate: '', current: false, description: '' })}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3 py-2 rounded-xl flex items-center gap-1 hover:translate-y-[-1px] transition-all cursor-pointer shadow-sm shadow-indigo-600/5"
                      >
                        <Plus className="w-3.5" /> Add Degree Study
                      </button>
                    </div>

                    {data.education.length === 0 ? (
                      <p className="text-text-secondary text-center text-xs py-4">No degree added yet</p>
                    ) : (
                      <div className="space-y-6">
                        {data.education.map((edu, idx) => (
                          <div key={edu.id} className="p-4 rounded-2xl bg-background border border-border relative space-y-3">
                            <button
                              onClick={() => deleteListEntry('education', edu.id)}
                              className="absolute top-4 right-4 text-text-secondary hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 dark:bg-rose-950 dark:hover:bg-rose-950 transition-all cursor-pointer"
                              title="Delete education"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="font-bold text-text-primary font-mono text-[10px] border-b pb-1 pr-8">STUDY ACQUISITION #{idx + 1}</div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">SCHOOL NAME</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Stanford University"
                                  value={edu.school}
                                  onChange={(e) => updateListEntry('education', edu.id, 'school', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">DEGREE GRANTED</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Master of Science"
                                  value={edu.degree}
                                  onChange={(e) => updateListEntry('education', edu.id, 'degree', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-semibold"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">FIELD OF STUDY</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Computer Science"
                                  value={edu.fieldOfStudy}
                                  onChange={(e) => updateListEntry('education', edu.id, 'fieldOfStudy', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-text-secondary font-mono">START YEAR</label>
                                  <input
                                    type="text"
                                    placeholder="2019"
                                    value={edu.startDate}
                                    onChange={(e) => updateListEntry('education', edu.id, 'startDate', e.target.value)}
                                    className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-text-secondary font-mono">END YEAR</label>
                                  <input
                                    type="text"
                                    placeholder={edu.current ? 'Present' : '2021'}
                                    disabled={edu.current}
                                    value={edu.endDate}
                                    onChange={(e) => updateListEntry('education', edu.id, 'endDate', e.target.value)}
                                    className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs disabled:opacity-50"
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 mt-2">
                              <input
                                type="checkbox"
                                id={`cur_edu_${edu.id}`}
                                checked={edu.current}
                                onChange={(e) => {
                                  updateListEntry('education', edu.id, 'current', e.target.checked);
                                  if (e.target.checked) updateListEntry('education', edu.id, 'endDate', '');
                                }}
                                className="rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer placeholder:text-slate-500 dark:placeholder:text-slate-500"
                              />
                              <label htmlFor={`cur_edu_${edu.id}`} className="text-[10px] text-text-secondary font-semibold font-mono cursor-pointer select-none">I AM IN-SESSION CURRENTLY</label>
                            </div>

                            <div className="space-y-1.5 mt-1">
                              <label className="text-[9px] font-bold text-text-secondary font-mono block mb-1.5">ADDITIONAL DESCRIPTION (GPA, RELEVANT COURSES, AWARDS)</label>
                              <textarea
                                value={edu.description}
                                onChange={(e) => updateListEntry('education', edu.id, 'description', e.target.value)}
                                rows={2}
                                className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-2 px-3 text-xs font-sans text-text-primary placeholder:text-slate-500 dark:placeholder:text-slate-500"
                              />
                            </div>

                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 5. Skills */}
                {activeSection === 'skills' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Technical Skills</h3>
                      <div className="flex gap-2">
                        <button
                          onClick={() => addListEntry('skills', { name: '', level: 'Frontend' })}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3 py-2 rounded-xl flex items-center gap-1 cursor-pointer shadow-sm shadow-indigo-600/5 hover:translate-y-[-1px] transition-all"
                        >
                          <Plus className="w-3.5" /> Append Skill
                        </button>
                      </div>
                    </div>

                    {data.skills.length === 0 ? (
                      <p className="text-text-secondary text-center text-xs py-4">No skills entered. Click Append Skill or add skills manually.</p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {data.skills.map((sk, idx) => (
                          <div key={sk.id} className="p-4 rounded-2xl bg-background border border-border relative space-y-3">
                            <button
                              onClick={() => deleteListEntry('skills', sk.id)}
                              className="absolute top-4 right-4 text-text-secondary hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 dark:bg-rose-950 dark:hover:bg-rose-950 transition-all cursor-pointer"
                              title="Delete skill"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="font-bold text-text-primary font-mono text-[10px] border-b pb-1 pr-8">TECHNICAL SKILL #{idx + 1}</div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">SKILL NAME</label>
                                <input
                                  type="text"
                                  placeholder="Skill term (e.g. React)"
                                  value={sk.name}
                                  onChange={(e) => updateListEntry('skills', sk.id, 'name', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-semibold text-text-primary"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">CATEGORY</label>
                                <select
                                  value={sk.level}
                                  onChange={(e) => updateListEntry('skills', sk.id, 'level', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-mono text-text-secondary cursor-pointer"
                                >
                                  <option value="Frontend">Frontend</option>
                                  <option value="Backend">Backend</option>
                                  <option value="Database">Database</option>
                                  <option value="Programming Languages">Programming Languages</option>
                                  <option value="Tools & Platforms">Tools & Platforms</option>
                                  <option value="Soft Skills">Soft Skills</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 6. Projects */}
                {activeSection === 'projects' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Project Showcase</h3>
                      <button
                        onClick={() => addListEntry('projects', { name: '', role: '', startDate: '', endDate: '', url: '', description: '' })}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3 py-2 rounded-xl flex items-center gap-1 cursor-pointer hover:translate-y-[-1px] transition-all shadow-sm"
                      >
                        <Plus className="w-3.5" /> Add Project Details
                      </button>
                    </div>

                    {data.projects.length === 0 ? (
                      <p className="text-text-secondary text-center text-xs py-4">No portfolio project entries added yet</p>
                    ) : (
                      <div className="space-y-6">
                        {data.projects.map((proj, idx) => (
                          <div key={proj.id} className="p-4 rounded-2xl bg-background border border-border relative space-y-3">
                            <button
                              onClick={() => deleteListEntry('projects', proj.id)}
                              className="absolute top-4 right-4 text-text-secondary hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 dark:bg-rose-950 dark:hover:bg-rose-950 transition-all cursor-pointer"
                              title="Delete position"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="font-bold text-text-primary font-mono text-[10px] border-b pb-1 pr-8">PROJECT TARGET EXPERIMENTS #{idx + 1}</div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">PROJECT NAME</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Billing Core platform"
                                  value={proj.name}
                                  onChange={(e) => updateListEntry('projects', proj.id, 'name', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-semibold"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">YOUR ROLE / INVOLVEMENT</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Lead Architect"
                                  value={proj.role}
                                  onChange={(e) => updateListEntry('projects', proj.id, 'role', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">PROJECT LINK URL</label>
                                <input
                                  type="text"
                                  placeholder="https://github.com/example/billing"
                                  value={proj.url}
                                  onChange={(e) => updateListEntry('projects', proj.id, 'url', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-mono text-indigo-600"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-text-secondary font-mono">START MONTH/YEAR</label>
                                  <input
                                    type="text"
                                    placeholder="YYYY-MM"
                                    value={proj.startDate}
                                    onChange={(e) => updateListEntry('projects', proj.id, 'startDate', e.target.value)}
                                    className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[9px] font-bold text-text-secondary font-mono">END MONTH/YEAR</label>
                                  <input
                                    type="text"
                                    placeholder="YYYY-MM"
                                    value={proj.endDate}
                                    onChange={(e) => updateListEntry('projects', proj.id, 'endDate', e.target.value)}
                                    className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-2 mb-1.5">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">PROJECT DETAILS ACTIONS SUMMARY (ONE POINT PER LINE)</label>
                                <button
                                  onClick={() => triggerAiProjectDescriptions(proj.id)}
                                  className="w-full sm:w-auto bg-indigo-50 dark:bg-indigo-900 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-accent font-bold text-[10px] px-3 py-1.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors border border-indigo-200 dark:border-indigo-800 shadow-sm"
                                  title="Draft bullets with AI"
                                >
                                  <Sparkles className="w-3 h-3" /> Generate Bullets
                                </button>
                              </div>
                              <textarea
                                value={proj.description}
                                onChange={(e) => updateListEntry('projects', proj.id, 'description', e.target.value)}
                                rows={4}
                                className="w-full bg-card border border-border focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl py-2 px-3 text-xs leading-relaxed font-sans placeholder:text-slate-500 dark:placeholder:text-slate-500"
                                placeholder="• Orchestrated development of Billing system, driving core speed..."
                              />
                            </div>

                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 7. Certifications */}
                {activeSection === 'certifications' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Certifications</h3>
                      <button
                        onClick={() => addListEntry('certifications', { name: '', issuer: '', date: '', url: '' })}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3 py-2 rounded-xl flex items-center gap-1 cursor-pointer shadow-sm hover:translate-y-[-1px] transition-colors"
                      >
                        <Plus className="w-3.5" /> Add Certification
                      </button>
                    </div>

                    {data.certifications.length === 0 ? (
                      <p className="text-text-secondary text-center text-xs py-4">No certifications registered yet</p>
                    ) : (
                      <div className="space-y-6">
                        {data.certifications.map((cert, idx) => (
                          <div key={cert.id} className="p-4 rounded-2xl bg-background border border-border relative space-y-3">
                            <button
                              onClick={() => deleteListEntry('certifications', cert.id)}
                              className="absolute top-4 right-4 text-text-secondary hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 dark:bg-rose-950 dark:hover:bg-rose-950 transition-all cursor-pointer"
                              title="Delete certification"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="font-bold text-text-primary font-mono text-[10px] border-b pb-1 pr-8">CERTIFICATION #{idx + 1}</div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">CERTIFICATION NAME</label>
                                <input
                                  type="text"
                                  placeholder="Certification Name"
                                  value={cert.name}
                                  onChange={(e) => updateListEntry('certifications', cert.id, 'name', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-semibold"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">ISSUER AUTHORITY</label>
                                <input
                                  type="text"
                                  placeholder="Issuer Authority"
                                  value={cert.issuer}
                                  onChange={(e) => updateListEntry('certifications', cert.id, 'issuer', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs text-text-secondary"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">DATE ISSUED</label>
                                <input
                                  type="text"
                                  placeholder="Date (e.g. 2026-01)"
                                  value={cert.date}
                                  onChange={(e) => updateListEntry('certifications', cert.id, 'date', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs text-text-secondary"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">VALIDATION LINK</label>
                                <input
                                  type="text"
                                  placeholder="Validation Certificate Link"
                                  value={cert.url}
                                  onChange={(e) => updateListEntry('certifications', cert.id, 'url', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-mono text-indigo-600"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 8. Languages */}
                {activeSection === 'languages' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Languages</h3>
                      <button
                        onClick={() => addListEntry('languages', { name: '', proficiency: 'Native' })}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3 py-2 rounded-xl flex items-center gap-1 cursor-pointer shadow-sm hover:translate-y-[-1px] transition-colors"
                      >
                        <Plus className="w-3.5" /> Add Language
                      </button>
                    </div>

                    {data.languages.length === 0 ? (
                      <p className="text-text-secondary text-center text-xs py-4">No languages entered</p>
                    ) : (
                      <div className="space-y-6">
                        {data.languages.map((lang, idx) => (
                          <div key={lang.id} className="p-4 rounded-2xl bg-background border border-border relative space-y-3">
                            <button
                              onClick={() => deleteListEntry('languages', lang.id)}
                              className="absolute top-4 right-4 text-text-secondary hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 dark:bg-rose-950 dark:hover:bg-rose-950 transition-all cursor-pointer"
                              title="Delete language"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="font-bold text-text-primary font-mono text-[10px] border-b pb-1 pr-8">LANGUAGE ENTRY #{idx + 1}</div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">LANGUAGE</label>
                                <input
                                  type="text"
                                  placeholder="Language (e.g. English)"
                                  value={lang.name}
                                  onChange={(e) => updateListEntry('languages', lang.id, 'name', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-semibold"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">PROFICIENCY</label>
                                <select
                                  value={lang.proficiency}
                                  onChange={(e) => updateListEntry('languages', lang.id, 'proficiency', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs text-text-secondary cursor-pointer"
                                >
                                  <option value="Native">Native</option>
                                  <option value="Fluent">Fluent</option>
                                  <option value="Professional">Professional</option>
                                  <option value="Conversational">Conversational</option>
                                  <option value="">No level tag</option>
                                </select>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 9. Achievements */}
                {activeSection === 'achievements' && (
                  <div className="space-y-6">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <h3 className="text-sm font-bold text-text-primary font-sans border-l-3 border-indigo-600 pl-2">Key Achievements</h3>
                      <button
                        onClick={() => addListEntry('achievements', { title: '', issuer: '', date: '', description: '' })}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] px-3 py-2 rounded-xl flex items-center gap-1 cursor-pointer shadow-sm hover:translate-y-[-1px] transition-colors"
                      >
                        <Plus className="w-3.5" /> Add Achievement
                      </button>
                    </div>

                    {data.achievements.length === 0 ? (
                      <p className="text-text-secondary text-center text-xs py-4">No key achievements appended yet</p>
                    ) : (
                      <div className="space-y-6">
                        {data.achievements.map((ach, idx) => (
                          <div key={ach.id} className="p-4 rounded-2xl bg-background border border-border relative space-y-3">
                            <button
                              onClick={() => deleteListEntry('achievements', ach.id)}
                              className="absolute top-4 right-4 text-text-secondary hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 dark:bg-rose-950 dark:hover:bg-rose-950 transition-all cursor-pointer"
                              title="Delete achievement"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                            <div className="font-bold text-text-primary font-mono text-[10px] border-b pb-1 pr-8">ACHIEVEMENT REGISTER #{idx + 1}</div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">ACHIEVEMENT / HONOR TITLE</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Stanford Innovation Award"
                                  value={ach.title}
                                  onChange={(e) => updateListEntry('achievements', ach.id, 'title', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs font-semibold"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">ISSUED BY AUTHORITY</label>
                                <input
                                  type="text"
                                  placeholder="e.g. Science Board"
                                  value={ach.issuer}
                                  onChange={(e) => updateListEntry('achievements', ach.id, 'issuer', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                />
                              </div>

                              <div className="space-y-1">
                                <label className="text-[9px] font-bold text-text-secondary font-mono">DATES ACCORDED</label>
                                <input
                                  type="text"
                                  placeholder="e.g. 2026-03"
                                  value={ach.date}
                                  onChange={(e) => updateListEntry('achievements', ach.id, 'date', e.target.value)}
                                  className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-1.5 px-3 text-xs"
                                />
                              </div>
                            </div>

                            <div className="space-y-1.5 mt-1">
                              <label className="text-[9px] font-bold text-text-secondary font-mono block mb-1.5">HONOR DETAILS / DESCRIPTION</label>
                              <textarea
                                value={ach.description}
                                onChange={(e) => updateListEntry('achievements', ach.id, 'description', e.target.value)}
                                rows={3}
                                className="w-full bg-card border border-border focus:border-indigo-500 focus:outline-none rounded-xl py-2 px-3 text-xs leading-relaxed font-sans placeholder:text-slate-500 dark:placeholder:text-slate-500"
                                placeholder="Explain key selection standard metrics or scope..."
                              />
                            </div>

                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Rearrange overall Sections order */}
                <div className="border-t border-border pt-6">
                  <h4 className="text-xs font-bold text-text-primary font-mono uppercase tracking-widest mb-4 text-indigo-600 flex items-center gap-1">
                    <LayoutTemplate className="w-4 h-4" /> // CUSTOM SECTION ORDERING
                  </h4>
                  <div className="space-y-2">
                    {data.sectionOrder.map((sectionId, idx) => {
                      if (sectionId === 'personal') return null;
                      return (
                        <div key={sectionId} className="flex justify-between items-center bg-background border border-border px-4 py-2.5 rounded-2xl text-[11px] font-mono capitalize">
                          <span className="font-bold text-text-primary">{sectionId} Section</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              disabled={idx <= 1} // First index is 'personal' so we don't shift above 'personal'
                              onClick={() => shiftSectionOrder(idx, 'up')}
                              className="p-1 px-2 text-text-secondary hover:text-indigo-600 hover:bg-card rounded-lg disabled:opacity-30 border transition-all cursor-pointer bg-background"
                            >
                              <MoveUp className="w-3 h-3" />
                            </button>
                            <button
                              disabled={idx === data.sectionOrder.length - 1}
                              onClick={() => shiftSectionOrder(idx, 'down')}
                              className="p-1 px-2 text-text-secondary hover:text-indigo-600 hover:bg-card rounded-lg disabled:opacity-30 border transition-all cursor-pointer bg-background"
                            >
                              <MoveDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            )}

            {/* TAB CONTENT: ATS Smart Analyzer SCAN */}
            {activeTab === 'ats' && (
              <div id="ats-assessment-container" className="bg-card rounded-3xl border border-border p-6 space-y-6">
                <div className="border-b pb-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-md font-extrabold text-text-primary font-sans flex items-center gap-2">
                      <Cpu className="w-5 h-5 text-indigo-600 animate-pulse" /> Upgrade-ATS™ Assessment Core
                    </h3>
                    <p className="text-xs text-text-secondary font-sans mt-0.5">Evaluate section-wise scores, missing keywords, strengths, and smart actionable blueprints.</p>
                  </div>
                  {resume.atsAnalysis && (
                    <button
                      onClick={triggerAtsScan}
                      disabled={scanningAts}
                      className="bg-indigo-50 dark:bg-indigo-900 border border-indigo-100 dark:border-indigo-900 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-700 dark:text-accent font-semibold text-xs py-2 px-3 rounded-xl cursor-pointer transition-all flex items-center gap-1.5 shrink-0"
                    >
                      {scanningAts ? <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-600" /> : <RefreshCw className="w-3.5 h-3.5 text-indigo-500" />}
                      Re-scan Profile
                    </button>
                  )}
                </div>

                {!resume.atsAnalysis && (
                  <button
                    onClick={triggerAtsScan}
                    disabled={scanningAts}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs py-3.5 px-4 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-sm"
                  >
                    {scanningAts ? <RefreshCw className="w-4 h-4 animate-spin text-white" /> : <Sparkles className="w-4 h-4 text-indigo-400 fill-indigo-400" />}
                    {scanningAts ? "Evaluating scoring modules..." : "Scan & Score My Resume Now"}
                  </button>
                )}

                {scanningAts && !resume.atsAnalysis && (
                  <div className="py-12 text-center space-y-3 animate-pulse">
                    <RefreshCw className="w-10 h-10 text-indigo-500 animate-spin mx-auto" />
                    <div className="text-xs font-semibold text-text-secondary font-sans">Engaging ATS parser scoring algorithm...</div>
                    <p className="text-[11px] text-text-secondary max-w-sm mx-auto">Calculating weights for experience, keyword matching, and certified records against 100 benchmark points.</p>
                  </div>
                )}

                {resume.atsAnalysis ? (
                  <div className="space-y-6 animate-fade-in">
                    
                    {/* BENTO GRID HERO CHANNELS */}
                    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                      
                      {/* Left Side: Score & Core Gauges */}
                      <div className="lg:col-span-2 bg-background border border-border p-6 rounded-2xl flex flex-col justify-between space-y-4">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-indigo-600 font-mono tracking-widest uppercase">OVERALL ASSESSMENT</span>
                          <h4 className="text-sm font-extrabold text-text-primary">Review Matrix Score</h4>
                        </div>

                        {/* Circular Progress Indicator with Rings and glow */}
                        <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
                          <svg className="w-full h-full transform -rotate-90">
                            {/* Track circle */}
                            <circle cx="72" cy="72" r="58" stroke="#e2e8f0" strokeWidth="8" fill="transparent" />
                            {/* Active value circle */}
                            <circle 
                              cx="72" 
                              cy="72" 
                              r="58" 
                              stroke={
                                resume.atsAnalysis.score >= 80 ? "#10b981" : 
                                resume.atsAnalysis.score >= 60 ? "#fbbf24" : 
                                "#6366f1"
                              } 
                              strokeWidth="8" 
                              fill="transparent" 
                              strokeDasharray="364.4" 
                              strokeDashoffset={364.4 - (364.4 * resume.atsAnalysis.score) / 100}
                              strokeLinecap="round"
                              className="transition-all duration-1005 ease-out" 
                            />
                          </svg>
                          <div className="absolute text-center">
                            <span className="text-3xl font-black text-text-primary font-mono tracking-tight">{resume.atsAnalysis.score}%</span>
                            <div className="text-[10px] uppercase font-bold text-text-secondary font-mono mt-0.5">
                              {resume.atsAnalysis.score >= 80 ? "Optimal Fit" : resume.atsAnalysis.score >= 60 ? "Good Fit" : "Under-Optimized"}
                            </div>
                          </div>
                        </div>

                        <div className="text-center">
                          <p className="text-[11px] text-text-secondary leading-relaxed max-w-xs mx-auto">
                            {resume.atsAnalysis.score >= 80 
                              ? "Superb score! Your resume follows optimal structures and keyword volumes with a high chance of success." 
                              : "Some sections require refinement or are thin. Adding quantifiable milestones and missing skills is highly recommended."}
                          </p>
                        </div>
                      </div>

                      {/* Right Side: Section-wise Score Breakdown */}
                      <div className="lg:col-span-3 bg-background border border-border p-6 rounded-2xl flex flex-col justify-between">
                        <div className="space-y-1 mb-4 flex justify-between items-center">
                          <div>
                            <span className="text-[10px] font-bold text-indigo-600 font-mono tracking-widest uppercase">SECTIONAL WEIGHTS</span>
                            <h4 className="text-sm font-extrabold text-text-primary">Points Breakdown</h4>
                          </div>
                          <span className="text-[10px] font-bold text-text-secondary font-mono">Max: 100 pts</span>
                        </div>

                        {/* Progress Indicators of each section */}
                        <div id="ats-section-score-breakdown" className="space-y-3">
                          {(resume.atsAnalysis.sectionScores || [
                            { section: "Personal Info", score: resume.data.personalInfo.fullName ? 10 : 0, maxScore: 10 },
                            { section: "Professional Summary", score: resume.data.summary && resume.data.summary.trim().length > 50 ? 15 : (resume.data.summary ? 8 : 0), maxScore: 15 },
                            { section: "Skills", score: Math.min(15, (resume.data.skills?.length || 0) * 1.5), maxScore: 15 },
                            { section: "Education", score: Math.min(15, (resume.data.education?.length || 0) * 7.5), maxScore: 15 },
                            { section: "Experience", score: Math.min(20, (resume.data.experience?.length || 0) * 6.5), maxScore: 20 },
                            { section: "Projects", score: Math.min(15, (resume.data.projects?.length || 0) * 7.5), maxScore: 15 },
                            { section: "Certifications", score: Math.min(10, (resume.data.certifications?.length || 0) * 5), maxScore: 10 }
                          ]).map((item, index) => {
                            const percent = (item.score / item.maxScore) * 100;
                            const barColor = percent >= 80 ? "bg-emerald-500" : percent >= 50 ? "bg-amber-400" : "bg-indigo-500";
                            return (
                              <div key={index} className="space-y-1">
                                <div className="flex items-center justify-between text-[11px] font-sans">
                                  <div className="flex items-center gap-1.5 font-medium text-text-secondary">
                                    {item.section?.toLowerCase().includes("personal") && <User className="w-3.5 h-3.5 text-indigo-500 shrink-0" />}
                                    {item.section?.toLowerCase().includes("summary") && <BookOpen className="w-3.5 h-3.5 text-pink-500 shrink-0" />}
                                    {item.section?.toLowerCase().includes("skills") && <ClipboardList className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                                    {item.section?.toLowerCase().includes("education") && <GraduationCap className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
                                    {item.section?.toLowerCase().includes("experience") && <Briefcase className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                                    {item.section?.toLowerCase().includes("projects") && <Laptop className="w-3.5 h-3.5 text-cyan-500 shrink-0" />}
                                    {item.section?.toLowerCase().includes("certifications") && <Award className="w-3.5 h-3.5 text-purple-500 shrink-0" />}
                                    <span className="truncate">{item.section}</span>
                                  </div>
                                  <span className="font-mono font-bold text-text-primary">{item.score} / {item.maxScore}</span>
                                </div>
                                <div className="w-full bg-surface/70 h-2 rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full ${barColor} rounded-full transition-all duration-1000`} 
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                    </div>

                    {/* Missing Sections warning if any exist */}
                    {resume.atsAnalysis.missingSections && resume.atsAnalysis.missingSections.length > 0 && (
                      <div className="bg-amber-50 p-4 border border-amber-100 rounded-2xl space-y-2">
                        <div className="text-[10px] font-bold text-amber-800 font-mono uppercase tracking-wide flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4 text-amber-500" /> Missing Structural Sections
                        </div>
                        <p className="text-[11px] text-text-secondary">Recruiter filters or parsing engines might downvote resumes with missing sections:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {resume.atsAnalysis.missingSections.map((s, i) => (
                            <span key={i} className="bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-1 rounded-lg text-[10px] font-mono flex items-center gap-1 font-semibold">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Keyword scan checklist split beautifully into found vs missing */}
                    {resume.atsAnalysis.keywordAnalysis && resume.atsAnalysis.keywordAnalysis.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <div className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wide">Dynamic Keyword Matrix Analysis</div>
                          <div className="text-[10px] text-text-secondary font-mono">
                            Found: {resume.atsAnalysis.keywordAnalysis.filter(k => k.found).length} / {resume.atsAnalysis.keywordAnalysis.length}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Found keyword panel */}
                          <div id="ats-found-keywords" className="bg-emerald-50 dark:bg-emerald-950 border border-emerald-100 dark:border-emerald-900 p-4 rounded-2xl space-y-2.5">
                            <div className="text-[10px] font-black text-emerald-600 font-mono uppercase tracking-widest flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Detected Keywords ({resume.atsAnalysis.keywordAnalysis.filter(k => k.found).length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {resume.atsAnalysis.keywordAnalysis.filter(k => k.found).map((k, i) => (
                                <span key={i} className="bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900 px-2 py-0.5 rounded-lg text-[10px] font-mono font-medium flex items-center gap-1">
                                  <Check className="w-3 text-emerald-500" /> {k.keyword}
                                </span>
                              ))}
                              {resume.atsAnalysis.keywordAnalysis.filter(k => k.found).length === 0 && (
                                <span className="text-[11px] text-text-secondary italic">No pre-defined tech keywords matched. Use the resume text editor to add them.</span>
                              )}
                            </div>
                          </div>

                          {/* Missing keyword panel */}
                          <div id="ats-missing-keywords" className="bg-rose-50 dark:bg-rose-950 border border-rose-100 dark:border-rose-900 p-4 rounded-2xl space-y-2.5">
                            <div className="text-[10px] font-black text-rose-600 dark:text-rose-400 font-mono uppercase tracking-widest flex items-center gap-1.5">
                              <AlertCircle className="w-3.5 h-3.5 text-rose-500" /> Missing Hot Keywords ({resume.atsAnalysis.keywordAnalysis.filter(k => !k.found).length})
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {resume.atsAnalysis.keywordAnalysis.filter(k => !k.found).map((k, i) => (
                                <span key={i} className="bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-100 dark:border-rose-900 px-2 py-0.5 rounded-lg text-[10px] font-mono font-medium flex items-center gap-1">
                                  <X className="w-3 text-rose-400" /> {k.keyword}
                                </span>
                              ))}
                              {resume.atsAnalysis.keywordAnalysis.filter(k => !k.found).length === 0 && (
                                <span className="text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-lg font-mono">Awesome! Clean sweep, all index keywords match.</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Strengths & Weaknesses Grid */}
                    <div id="ats-strengths-weaknesses" className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Strengths */}
                      <div className="space-y-2.5">
                        <div className="text-[10px] font-black text-emerald-600 font-mono uppercase tracking-widest flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Verified Hard Credentials
                        </div>
                        {resume.atsAnalysis.strengths && resume.atsAnalysis.strengths.length > 0 ? (
                          <ul className="space-y-2">
                            {resume.atsAnalysis.strengths.map((str, i) => (
                              <li key={i} className="bg-emerald-50 dark:bg-emerald-950 p-3 rounded-xl text-[11px] leading-relaxed text-text-primary border border-emerald-100 dark:border-emerald-900 flex items-start gap-1.5">
                                <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>{str}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="text-[11px] text-text-secondary italic p-3 bg-background border border-dashed rounded-xl">
                            None identified yet. Add details under Experience and Skills tabs to unlock strengths assets.
                          </div>
                        )}
                      </div>

                      {/* Weaknesses */}
                      <div className="space-y-2.5">
                        <div className="text-[10px] font-black text-rose-600 dark:text-rose-400 font-mono uppercase tracking-widest flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-500" /> Compliance Risks & Gaps
                        </div>
                        {resume.atsAnalysis.weaknesses && resume.atsAnalysis.weaknesses.length > 0 ? (
                          <ul className="space-y-2">
                            {resume.atsAnalysis.weaknesses.map((weak, i) => (
                              <li key={i} className="bg-rose-50 dark:bg-rose-950 p-3 rounded-xl text-[11px] leading-relaxed text-text-primary border border-rose-100 dark:border-rose-900 flex items-start gap-1.5">
                                <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                                <span>{weak}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="text-[11px] text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900 italic font-medium">
                            Perfect compliance! No critical weaknesses flagged.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Recommendations Lists */}
                    {resume.atsAnalysis.recommendations && resume.atsAnalysis.recommendations.length > 0 && (
                      <div id="ats-recommendations" className="space-y-2.5">
                        <div className="text-[10px] font-black text-indigo-600 font-mono uppercase tracking-widest">Actionable Strategic Advice</div>
                        <ul className="space-y-2">
                          {resume.atsAnalysis.recommendations.map((rec, i) => (
                            <li key={i} className="bg-indigo-50 dark:bg-indigo-950 p-3 rounded-2xl text-[11px] leading-relaxed text-text-primary flex items-start gap-2.5 border border-indigo-100">
                              <Lightbulb className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5 animate-pulse" />
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* AI RESUME IMPROVER BANNER / ACTION */}
                    <div className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/40 dark:to-purple-950/40 border border-indigo-100 dark:border-indigo-900/50 p-6 rounded-2xl space-y-4">
                      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                        <div className="space-y-1 text-center md:text-left">
                          <h4 className="text-sm font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-2 justify-center md:justify-start">
                            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 fill-indigo-600/20" /> AI Resume Content Improver
                          </h4>
                          <p className="text-xs text-indigo-700/80 dark:text-indigo-300/80 max-w-xl">
                            Automatically refine your professional summary, experience bullet points, project highlights, and add trending ATS-friendly skills and keywords.
                          </p>
                        </div>
                        <button
                          onClick={triggerResumeImprovement}
                          disabled={improvingResume}
                          id="btn-improve-resume"
                          className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs py-3 px-5 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5 shadow-sm shrink-0"
                        >
                          {improvingResume ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                              Generating suggestions...
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5 text-indigo-200 fill-indigo-200/20" />
                              Improve My Resume
                            </>
                          )}
                        </button>
                      </div>

                      {/* Organized Suggestions Cards */}
                      {improvementResults && (
                        <div id="ai-improver-suggestions" className="pt-4 space-y-6 animate-fade-in border-t border-indigo-100/50 dark:border-indigo-900/30">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Card 1: Resume Strengths */}
                            <div className="bg-card dark:bg-background border border-border rounded-xl p-5 space-y-3 shadow-xs">
                              <h5 className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 font-mono uppercase tracking-wider flex items-center gap-1.5 font-sans">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Resume Strengths
                              </h5>
                              <ul className="space-y-2">
                                {(improvementResults.strengths || []).map((item: string, idx: number) => (
                                  <li key={idx} className="text-xs text-text-primary flex items-start gap-2">
                                    <span className="text-emerald-500 shrink-0 mt-0.5">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Card 2: Missing Keywords */}
                            <div className="bg-card dark:bg-background border border-border rounded-xl p-5 space-y-3 shadow-xs font-sans">
                              <h5 className="text-[11px] font-bold text-rose-600 dark:text-rose-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                                <AlertCircle className="w-4 h-4 text-rose-500" /> Missing Keywords
                              </h5>
                              <div className="flex flex-wrap gap-1.5">
                                {(improvementResults.missingKeywords || []).map((keyword: string, idx: number) => (
                                  <span key={idx} className="bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-100 dark:border-rose-900/40 px-2 py-0.5 rounded-md text-[10px] font-mono">
                                    {keyword}
                                  </span>
                                ))}
                                {(!improvementResults.missingKeywords || improvementResults.missingKeywords.length === 0) && (
                                  <span className="text-xs text-text-secondary italic">None detected! Your keyword profile matches fully.</span>
                                )}
                              </div>
                            </div>

                            {/* Card 3: Suggested Improvements */}
                            <div className="bg-card dark:bg-background border border-border rounded-xl p-5 space-y-4 shadow-xs md:col-span-2 font-sans">
                              <h5 className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4 text-indigo-500" /> Suggested Improvements
                              </h5>
                              <div className="space-y-4 font-sans">
                                {improvementResults.suggestedImprovements?.summary && (
                                  <div className="space-y-1.5 p-3.5 bg-surface/50 rounded-lg border border-border">
                                    <div className="text-[10px] font-extrabold text-text-secondary tracking-wide uppercase">Proposed Professional Summary</div>
                                    <p className="text-xs text-text-primary leading-relaxed italic">"{improvementResults.suggestedImprovements.summary}"</p>
                                  </div>
                                )}
                                
                                {improvementResults.suggestedImprovements?.skills && improvementResults.suggestedImprovements.skills.length > 0 && (
                                  <div className="space-y-1.5">
                                    <div className="text-[10px] font-extrabold text-text-secondary tracking-wide uppercase">Core Skills to Append</div>
                                    <div className="flex flex-wrap gap-1.5">
                                      {improvementResults.suggestedImprovements.skills.map((skill: string, idx: number) => (
                                        <span key={idx} className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/40 px-2.5 py-1 rounded-lg text-xs font-semibold">
                                          + {typeof skill === 'string' ? skill.replace(/^(Frontend|Backend|Database|Tools|Cloud|Programming Languages|Other):\s*/i, '').trim() : skill}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {improvementResults.suggestedImprovements?.experience && improvementResults.suggestedImprovements.experience.length > 0 && (
                                  <div className="space-y-3 pt-2">
                                    <div className="text-[10px] font-extrabold text-text-secondary tracking-wide uppercase border-b pb-1">Experience Bullet Enhancements</div>
                                    <div className="space-y-3">
                                      {improvementResults.suggestedImprovements.experience.map((exp: any, idx: number) => (
                                        <div key={idx} className="space-y-1 text-xs">
                                          <div className="font-semibold text-text-primary flex items-center gap-1">{exp.position} — <span className="text-text-secondary">{exp.company}</span></div>
                                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 text-[11px]">
                                            <div className="p-2.5 bg-rose-50/50 dark:bg-rose-950/10 border border-rose-150/40 dark:border-rose-900/20 text-text-secondary rounded-lg line-through">
                                              {exp.original || "No original text offered"}
                                            </div>
                                            <div className="p-2.5 bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-150/45 dark:border-emerald-900/20 text-text-primary rounded-lg font-medium">
                                              {exp.improved}
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                {improvementResults.suggestedImprovements?.projects && improvementResults.suggestedImprovements.projects.length > 0 && (
                                  <div className="space-y-3 pt-2">
                                    <div className="text-[10px] font-extrabold text-text-secondary tracking-wide uppercase border-b pb-1">Project Highlights Enhancements</div>
                                    <div className="space-y-3">
                                      {improvementResults.suggestedImprovements.projects.map((proj: any, idx: number) => (
                                        <div key={idx} className="space-y-1 text-xs">
                                          <div className="font-semibold text-text-primary">{proj.name}</div>
                                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 text-[11px]">
                                            <div className="p-2.5 bg-rose-50/50 dark:bg-rose-950/10 border border-rose-150/40 dark:border-rose-900/20 text-text-secondary rounded-lg line-through">
                                              {proj.original || "No original text offered"}
                                            </div>
                                            <div className="p-2.5 bg-emerald-50/50 dark:bg-emerald-950/10 border border-emerald-150/45 dark:border-emerald-900/20 text-text-primary rounded-lg font-medium">
                                              {proj.improved}
                                            </div>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Card 4: ATS Optimization Tips */}
                            <div className="bg-card dark:bg-background border border-border rounded-xl p-5 space-y-3 shadow-xs md:col-span-2 font-sans">
                              <h5 className="text-[11px] font-bold text-amber-600 dark:text-amber-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                                <Lightbulb className="w-4 h-4 text-amber-500 fill-amber-500/10" /> ATS Optimization Tips
                              </h5>
                              <ul className="space-y-2">
                                {(improvementResults.atsTips || []).map((item: string, idx: number) => (
                                  <li key={idx} className="text-xs text-text-primary flex items-start gap-2.5">
                                    <span className="text-amber-500 shrink-0 mt-0.5">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* Action Button 5: Apply Improvements */}
                          <div className="flex justify-end pt-4 font-sans">
                            <button
                              onClick={applyImprovements}
                              id="btn-apply-improvements"
                              className="w-full md:w-auto bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs py-3 px-6 rounded-xl cursor-pointer shadow-md transition-all flex items-center justify-center gap-2 hover:scale-[1.01]"
                            >
                              <Check className="w-4 h-4 text-emerald-100" />
                              Apply Improvements Directly
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                ) : (
                  <div className="py-12 text-center text-text-secondary text-xs font-sans">
                    <FileHeart className="w-12 h-12 text-slate-150 mx-auto mb-3 animate-bounce" />
                    Bypass automated ATS screenings completely. Execute a deep profile scan now!
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT: JOB GAPS MATCH DESCRIPTIONS COMPARATOR */}
            {activeTab === 'match' && (
              <div className="bg-surface/40 rounded-3xl border border-border p-6 space-y-6 transition-colors">
                {/* Upper Title Description */}
                <div className="bg-card p-5 rounded-2xl border border-border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors">
                  <div className="space-y-1">
                    <h3 className="text-md font-extrabold text-text-primary font-sans flex items-center gap-2">
                      <Network className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-pulse" /> MatchEngine™ Pro Analyzer
                    </h3>
                    <p className="text-xs text-text-secondary font-sans">
                      Paste target recruiter job criteria to discover overall compatibility percentage, keyword breakdowns, skills gap maps, and tailored suggestions.
                    </p>
                  </div>
                  <div className="shrink-0 bg-indigo-50 dark:bg-indigo-900 text-indigo-700 dark:text-accent px-3 py-1.5 rounded-xl text-[10px] font-mono font-bold flex items-center gap-1.5 border border-indigo-100 dark:border-indigo-900 self-start md:self-auto">
                    <Cpu className="w-3.5 h-3.5 animate-bounce" /> Deep Fit Verification
                  </div>
                </div>

                {/* Paste target job description panel */}
                <div className="bg-card p-5 rounded-2xl border border-border space-y-3.5 transition-colors">
                  <div className="flex justify-between items-center">
                    <label className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider flex items-center gap-1.5">
                      <ClipboardList className="w-4 h-4 text-text-secondary" /> Target Job Description Text
                    </label>
                    <span className="text-[9px] font-mono text-text-secondary">
                      {jobDescription ? `${jobDescription.split(/\s+/).filter(Boolean).length} words` : "Empty"}
                    </span>
                  </div>
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the full job post requirements, tech expectations, or recruiters details here..."
                    rows={6}
                    className="w-full bg-surface border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none rounded-xl p-3 text-xs font-sans text-text-primary leading-relaxed transition-colors"
                  />
                  <button
                    onClick={triggerJobDescriptionMatch}
                    disabled={runningMatch || !jobDescription}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs py-3.5 px-4 rounded-xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/5"
                  >
                    {runningMatch ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin text-white" />
                        <span>Running Gaps match assessment...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 text-indigo-400 dark:text-indigo-205" />
                        <span>Compare & Calculate Fit</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Match Results or Empty Slate State */}
                {resume.jobMatch ? (
                  <div className="space-y-6 animate-fade-in">
                    {/* Match Scoring Cards Bento Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      {/* Radial animated Gauge card */}
                      <div className="lg:col-span-5 bg-card p-5 rounded-2xl border border-border flex flex-col items-center justify-center text-center space-y-4 shadow-sm min-h-[250px] transition-colors">
                        <div className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider">Overall Role Match Score</div>
                        
                        <div className="relative flex items-center justify-center">
                          {/* Radial SVG Progress chart */}
                          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
                            <circle cx="50" cy="50" r="40" stroke="#f1f5f9" className="stroke-slate-100 dark:stroke-slate-800" strokeWidth="8" fill="transparent" />
                            <circle 
                              cx="50" 
                              cy="50" 
                              r="40" 
                              stroke={
                                resume.jobMatch.analysis.matchPercentage >= 80 ? "#10b981" :
                                resume.jobMatch.analysis.matchPercentage >= 60 ? "#4f46e5" :
                                resume.jobMatch.analysis.matchPercentage >= 40 ? "#f59e0b" : "#f43f5e"
                              } 
                              strokeWidth="8" 
                              fill="transparent" 
                              strokeDasharray="251.2" 
                              strokeDashoffset={251.2 - (251.2 * (resume.jobMatch.analysis.matchPercentage || 0)) / 100}
                              strokeLinecap="round" 
                              className="transition-all duration-1000 ease-out" 
                            />
                          </svg>
                          <div className="absolute flex flex-col items-center justify-center">
                            <span className="text-3xl font-black font-mono tracking-tighter text-text-primary">
                              {resume.jobMatch.analysis.matchPercentage}%
                            </span>
                            <span className="text-[8px] font-mono font-bold uppercase tracking-widest text-text-secondary">Match Index</span>
                          </div>
                        </div>

                        {/* Dynamic Status badge */}
                        <div>
                          {resume.jobMatch.analysis.matchPercentage >= 80 ? (
                            <span className="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 dark:text-emerald-300 px-3 py-1 rounded-full text-[10px] font-mono font-bold border border-emerald-100 dark:border-emerald-900 dark:border-emerald-800">
                              ★ STRONG CONGRUENCE
                            </span>
                          ) : resume.jobMatch.analysis.matchPercentage >= 60 ? (
                            <span className="bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-accent px-3 py-1 rounded-full text-[10px] font-mono font-bold border border-indigo-100 dark:border-indigo-900">
                              ▲ WORKABLE MATCH
                            </span>
                          ) : resume.jobMatch.analysis.matchPercentage >= 40 ? (
                            <span className="bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 px-3 py-1 rounded-full text-[10px] font-mono font-bold border border-amber-100 dark:border-amber-900">
                              ◆ PARTIAL RELEVANCE
                            </span>
                          ) : (
                            <span className="bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 px-3 py-1 rounded-full text-[10px] font-mono font-bold border border-rose-100 dark:border-rose-900">
                              ▼ SUBSTANTIAL GAP
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Categorical Breakdown metrics list */}
                      <div className="lg:col-span-7 bg-card p-5 rounded-2xl border border-border flex flex-col justify-between space-y-4.5 shadow-sm min-h-[250px] transition-colors">
                        <div className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider">Target Domain Fit Breakdown</div>
                        
                        <div className="space-y-3.5">
                          {[
                            { 
                              name: 'Technical Stack Harmony', 
                              score: resume.jobMatch.analysis.categoryScores?.technical ?? Math.max(15, Math.min(100, Math.round((resume.jobMatch.analysis.matchPercentage ?? 60) * 0.95))), 
                              color: 'bg-violet-600 dark:bg-violet-500', 
                              icon: <Cpu className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />,
                              desc: 'Programming languages, framework codebases, and toolset configurations.'
                            },
                            { 
                              name: 'Experience & Scope Alignment', 
                              score: resume.jobMatch.analysis.categoryScores?.experience ?? Math.max(15, Math.min(100, Math.round((resume.jobMatch.analysis.matchPercentage ?? 60) * 0.9))), 
                              color: 'bg-emerald-600 dark:bg-emerald-500', 
                              icon: <Briefcase className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />,
                              desc: 'Employment seniorities, job roles, and landmark responsibilities.'
                            },
                            { 
                              name: 'Operational Methodology', 
                              score: resume.jobMatch.analysis.categoryScores?.methodology ?? Math.max(15, Math.min(100, Math.round((resume.jobMatch.analysis.matchPercentage ?? 60) * 1.05))), 
                              color: 'bg-indigo-600 dark:bg-indigo-500', 
                              icon: <Network className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />,
                              desc: 'Agile development, deployment pipelines, test levels, and system setups.'
                            },
                            { 
                              name: 'Interpersonal Soft Competency', 
                              score: resume.jobMatch.analysis.categoryScores?.softSkills ?? Math.max(15, Math.min(100, Math.round((resume.jobMatch.analysis.matchPercentage ?? 60) * 1.1))), 
                              color: 'bg-rose-600 dark:bg-rose-500', 
                              icon: <User className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />,
                              desc: 'Cross-functional delivery, communication habits, and organizational metrics.'
                            }
                          ].map((c, idx) => (
                            <div key={idx} className="space-y-1">
                              <div className="flex justify-between items-center text-[10px] font-sans font-bold text-text-primary">
                                <div className="flex items-center gap-1.5">
                                  {c.icon}
                                  <span>{c.name}</span>
                                </div>
                                <span className="font-mono text-text-secondary">{c.score}%</span>
                              </div>
                              <div className="w-full bg-surface rounded-full h-1.5 relative overflow-hidden">
                                <div className={`${c.color} h-1.5 rounded-full transition-all duration-1000`} style={{ width: `${c.score}%` }}></div>
                              </div>
                              <div className="text-[9px] text-text-secondary truncate leading-tight">{c.desc}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Keywords Analytical Matrix */}
                    <div className="bg-card p-5 rounded-2xl border border-border space-y-4 shadow-sm transition-colors">
                      <div className="border-b dark:border-border pb-2 flex justify-between items-center">
                        <span className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-widest">Industry Terminology Keyword Analysis</span>
                        <span className="text-[9px] text-text-secondary font-sans">Verified matching weights</span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Found overlapping keywords */}
                        <div className="space-y-2 bg-emerald-50 dark:bg-emerald-950 p-4 rounded-xl border border-emerald-100 dark:border-emerald-900">
                          <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 font-mono uppercase tracking-wide flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 animate-pulse" /> Matching Keywords Matches ({resume.jobMatch.analysis.matchingKeywords?.length || 0})
                          </div>
                          {resume.jobMatch.analysis.matchingKeywords && resume.jobMatch.analysis.matchingKeywords.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 min-h-[80px] content-start">
                              {resume.jobMatch.analysis.matchingKeywords.map((k, i) => (
                                <span key={i} className="bg-emerald-100 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-300 px-2.5 py-1 rounded-lg text-[10px] font-mono font-medium flex items-center gap-1 transition-all hover:bg-emerald-200 dark:hover:bg-emerald-900">
                                  ✓ {k}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[10px] text-text-secondary italic py-4 font-sans">No matching keywords detected. Optimize your skills section list.</p>
                          )}
                        </div>

                        {/* Missing Keywords analysis list */}
                        <div className="space-y-2 bg-rose-50 dark:bg-rose-950 p-4 rounded-xl border border-rose-100 dark:border-rose-900 dark:border-rose-950">
                          <div className="text-[10px] font-bold text-rose-700 dark:text-rose-400 font-mono uppercase tracking-wide flex items-center gap-1.5">
                            <X className="w-4 h-4 text-rose-500" /> Missing Target Keywords ({resume.jobMatch.analysis.missingKeywords?.length || 0})
                          </div>
                          {resume.jobMatch.analysis.missingKeywords && resume.jobMatch.analysis.missingKeywords.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 min-h-[80px] content-start">
                              {resume.jobMatch.analysis.missingKeywords.map((k, i) => {
                                const isHighImp = k.length >= 6 || ["react", "typescript", "node.js", "aws", "docker", "kubernetes", "ci/cd", "agile"].includes(k.toLowerCase());
                                const isMedImp = k.length >= 4;
                                return (
                                  <span key={i} className="bg-rose-100 dark:bg-rose-950 border border-rose-200 dark:border-rose-900 text-rose-950 dark:text-rose-300 px-2.5 py-1 rounded-lg text-[10px] font-mono font-medium flex items-center gap-1.5 transition-all hover:bg-rose-200 dark:hover:bg-rose-900">
                                    ✕ {k}
                                    <span className={`text-[8px] px-1 rounded uppercase font-bold ${
                                      isHighImp ? "bg-rose-200 dark:bg-rose-900 text-rose-800 dark:text-rose-300 dark:text-rose-100" :
                                      isMedImp ? "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-100" :
                                      "bg-slate-150 text-text-secondary"
                                    }`}>
                                      {isHighImp ? "High" : isMedImp ? "Med" : "Low"}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[10px] text-emerald-700 dark:text-emerald-400 italic py-4 bg-emerald-50 dark:bg-emerald-950 border border-dashed rounded-xl font-sans">Excellent! No missing standard keywords identified.</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Strengths & Skills Gaps detailed evaluation card */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* Key Strengths */}
                      <div className="bg-card p-5 rounded-2xl border border-border space-y-3.5 shadow-sm transition-colors">
                        <div className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Key Strengths
                        </div>
                        <ul className="space-y-2">
                          {resume.jobMatch.analysis.keyStrengths && resume.jobMatch.analysis.keyStrengths.map((str, i) => (
                            <li key={i} className="text-[11px] leading-relaxed text-text-secondary bg-background p-3 rounded-xl border border-border flex items-start gap-2.5 transition-colors">
                              <span className="bg-emerald-500 text-white rounded-full p-0.5 mt-0.5 flex items-center justify-center shrink-0">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                              <span>{str}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Major Gaps Detected list */}
                      <div className="bg-card p-5 rounded-2xl border border-border space-y-3.5 shadow-sm transition-colors">
                        <div className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider flex items-center gap-1.5">
                          <AlertCircle className="w-4 h-4 text-amber-500" /> Major Gaps Detected
                        </div>
                        <ul className="space-y-2">
                          {resume.jobMatch.analysis.skillsGap && resume.jobMatch.analysis.skillsGap.map((gap, i) => (
                            <li key={i} className="text-[11px] leading-relaxed text-text-secondary bg-background p-3 rounded-xl border border-border flex items-start gap-2.5 transition-colors">
                              <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                              <div className="space-y-0.5">
                                <span>{gap}</span>
                                <div className="text-[8px] text-amber-600 dark:text-amber-400 font-mono uppercase font-black tracking-wide">Significant impact gap</div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Actionable Improvement Blueprint checklist */}
                    {resume.jobMatch.analysis.improvementSuggestions && resume.jobMatch.analysis.improvementSuggestions.length > 0 && (
                      <div className="bg-card p-5 rounded-2xl border border-border space-y-4 shadow-sm transition-colors">
                        <div className="border-b dark:border-border pb-2 flex justify-between items-center">
                          <span className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-widest flex items-center gap-1.5">
                            <Lightbulb className="w-4 h-4 text-amber-500" /> Actionable Improvement suggestions
                          </span>
                          <span className="text-[9px] text-text-secondary font-sans">Check off completed steps</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {resume.jobMatch.analysis.improvementSuggestions.map((suggestion, i) => {
                            const isChecked = !!improvementsDone[suggestion];
                            return (
                              <div 
                                key={i} 
                                onClick={() => setImprovementsDone(prev => ({ ...prev, [suggestion]: !prev[suggestion] }))}
                                className={`p-3 rounded-xl border cursor-pointer select-none transition-all flex items-start gap-2.5 ${
                                  isChecked 
                                    ? 'bg-indigo-50 dark:bg-indigo-950 border-indigo-200 dark:border-indigo-900 text-text-secondary line-through opacity-70' 
                                    : 'bg-background hover:bg-surface dark:hover:bg-surface border-border text-text-primary hover:border-slate-350 dark:hover:border-slate-705'
                                }`}
                              >
                                <div className={`w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 mt-0.5 transition-all ${
                                  isChecked ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-border bg-card'
                                }`}>
                                  {isChecked && <Check className="w-3.5 h-3.5 stroke-[3px]" />}
                                </div>
                                <div className="space-y-0.5">
                                  <span className="text-[11px] leading-relaxed block">{suggestion}</span>
                                  <span className={`text-[8.5px] font-bold uppercase ${isChecked ? 'text-indigo-600 dark:text-indigo-400' : 'text-text-secondary'}`}>
                                    {isChecked ? '✓ Applied' : 'Pending Action'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Tailored Profile Summary Banner Accent */}
                    {resume.jobMatch.analysis.tailoredSummaryRecommendation && (
                      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 p-6 rounded-2xl text-white space-y-4 shadow-md relative overflow-hidden">
                        {/* Background absolute decor circle */}
                        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-indigo-500 rounded-full filter blur-3xl opacity-20 pointer-events-none"></div>
                        
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 relative z-10 border-b border-white/5 pb-3">
                          <span className="text-[10px] font-black font-mono uppercase tracking-widest text-accent flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-accent" /> Suggested Tailored Summary
                          </span>
                          <div className="flex gap-2 shrink-0">
                            <button
                              onClick={() => handleCopySummary(resume.jobMatch!.analysis.tailoredSummaryRecommendation)}
                              className="bg-background hover:bg-surface border border-border text-text-secondary hover:text-text-primary text-text-primary font-mono font-bold text-[9px] px-3 py-1.5 rounded-xl uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all active:scale-95"
                            >
                              <Copy className="w-3 h-3" />
                              {copiedSummary ? "Copied" : "Copy"}
                            </button>
                            <button
                              onClick={() => handleApplySummary(resume.jobMatch!.analysis.tailoredSummaryRecommendation)}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-[9px] px-3 py-1.5 rounded-xl uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow-lg border border-indigo-400"
                            >
                              <Sparkles className="w-3 h-3" />
                              Apply summary
                            </button>
                          </div>
                        </div>

                        <p className="text-[11px] leading-relaxed text-slate-200 italic font-medium relative z-10 pl-3 border-l-2 border-indigo-500 bg-card/5 p-3.5 rounded-xl">
                          "{resume.jobMatch.analysis.tailoredSummaryRecommendation}"
                        </p>

                        {/* Sandbox-compliant customized HTML banners to represent action highlights */}
                        <AnimatePresence>
                          {copiedSummary && (
                            <motion.div 
                              initial={{ opacity: 1, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="absolute bottom-3 right-3 bg-emerald-600 text-white px-3 py-1 text-[9px] font-mono font-bold rounded-lg uppercase tracking-wider z-20 flex items-center gap-1 shadow"
                            >
                              <Check className="w-3 h-3" /> Summary Copied!
                            </motion.div>
                          )}
                          {appliedSummarySuccess && (
                            <motion.div 
                              initial={{ opacity: 1, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="absolute bottom-3 right-3 bg-indigo-600 text-white px-4 py-2 text-[10px] font-mono font-bold rounded-lg uppercase tracking-wider z-20 flex items-center gap-1.5 shadow"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Target summary applied successfully!
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-8 text-center text-text-secondary text-xs font-sans">
                    Paste the company's job posting criteria to instantly generate exact keyword fits and gaps checklists!
                  </div>
                )}
              </div>
            )}

          </div>

          {/* RIGHT COLUMN: Live rendered Resume sheet preview */}
          <div className={`lg:col-span-3 sticky top-24 max-h-[calc(100vh-140px)] overflow-y-auto bg-surface border border-border rounded-3xl p-1.5 xs:p-3 sm:p-5 shadow-inner select-all no-scrollbar print:relative print:top-0 print:max-h-none print:overflow-visible print:bg-white print:p-0 print:border-none print:shadow-none print:w-full print:block ${mobileMode === 'preview' ? 'block' : 'hidden lg:block'}`}>
            <div className="absolute top-4 right-4 bg-surface text-white font-mono text-[9px] px-2 py-1.5 rounded-xl flex items-center gap-1 select-none z-10 opacity-70 print:hidden">
              <Eye className="w-3" /> Live preview
            </div>
            
            {/* Template dynamic layout renderer */}
            <div className="print:p-0 print:m-0">
              <ResumeTemplates data={data} template={resume.template} />
            </div>
          </div>

        </div>

      </div>

      {/* --- AI MODALS      {/* 1. AI Summary suggestion options Modal popup */}
      <AnimatePresence>
        {aiSummaryModal && (
          <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 1 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-3xl w-full max-w-2xl p-6 shadow-2xl relative space-y-4"
            >
              <button
                onClick={() => setAiSummaryModal(false)}
                className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1.5 rounded-xl hover:bg-surface dark:hover:bg-background cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 border-b border-border pb-3.5">
                <Sparkles className="w-5 h-5 text-indigo-650 dark:text-indigo-400" />
                <h3 className="font-sans font-bold text-text-primary text-base">Gemini Professional Summary Generator</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider">TARGET ROLE TITLE</label>
                  <input
                    type="text"
                    value={aiSummaryRole}
                    onChange={(e) => setAiSummaryRole(e.target.value)}
                    placeholder="Senior Product Manager"
                    className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-xl py-2 px-3 text-xs font-sans text-text-primary font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider">CASUAL KEY PROJECTS / ADJECTIVES DETAILS</label>
                  <input
                    type="text"
                    value={aiSummaryDetails}
                    onChange={(e) => setAiSummaryDetails(e.target.value)}
                    placeholder="e.g. led Stanford billing, optimized latency by 18%"
                    className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-xl py-2 px-3 text-xs font-sans text-text-primary font-medium"
                  />
                </div>
              </div>

              <button
                onClick={triggerAiSummaryGeneration}
                disabled={generatingSummary || !aiSummaryRole}
                className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-650 dark:hover:bg-indigo-750 disabled:opacity-50 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer transition-colors shadow-sm"
              >
                {generatingSummary ? "Running Gemini Draft Generator..." : "Generate 3 Custom Draft Templates"}
              </button>

              {aiSummaryResults.length > 0 && (
                <div className="space-y-3.5 pt-4 border-t border-border max-h-72 overflow-y-auto pr-1 no-scrollbar">
                  <div className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-widest">// AI OPTIONS SELECTION</div>
                  {aiSummaryResults.map((opt, i) => (
                    <div
                      key={i}
                      onClick={() => {
                        handleSummaryChange(opt);
                        setAiSummaryModal(false);
                        showToast("Selected profile summary applied successfully!", "success");
                      }}
                      className="bg-surface hover:bg-indigo-50/50 dark:bg-indigo-950/20 hover:dark:bg-indigo-950/45 border border-border hover:border-indigo-200 dark:hover:border-indigo-800 p-4 rounded-2xl cursor-pointer text-xs text-text-primary leading-relaxed font-sans transition-all text-justify"
                    >
                      <div className="font-mono text-[9px] text-indigo-600 dark:text-indigo-400 font-bold mb-1">[OPTION #{i + 1}]</div>
                      "{opt}"
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. AI Project Bullets Suggestion Popup */}
      <AnimatePresence>
        {aiProjectModal.open && (
          <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 1 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-3xl w-full max-w-2xl p-6 shadow-2xl relative space-y-4"
            >
              <button
                onClick={() => setAiProjectModal({ open: false, projId: '' })}
                className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1.5 rounded-xl hover:bg-surface dark:hover:bg-background cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 border-b border-border pb-3.5">
                <Sparkles className="w-5 h-5 text-indigo-650 dark:text-indigo-400" />
                <h3 className="font-sans font-bold text-text-primary text-base">Gemini AI Project Bullet Writer</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider">YOUR ROLE / CAPACITY</label>
                  <input
                    type="text"
                    value={aiProjectRole}
                    onChange={(e) => setAiProjectRole(e.target.value)}
                    placeholder="e.g. Principal Innovator"
                    className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-xl py-2 px-3 text-xs font-sans text-text-primary font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider">CASUAL ROUGH PERFORMANCE GAINS / EXECUTIONS</label>
                  <input
                    type="text"
                    value={aiProjectDetails}
                    onChange={(e) => setAiProjectDetails(e.target.value)}
                    placeholder="e.g. made payment modules, solved latency issues"
                    className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-xl py-2 px-3 text-xs font-sans text-text-primary font-medium"
                  />
                </div>
              </div>

              <button
                onClick={executeAiProjectGeneration}
                disabled={generatingProject || !aiProjectRole}
                className="w-full bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-650 dark:hover:bg-indigo-750 disabled:opacity-50 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer transition-colors shadow-sm"
              >
                {generatingProject ? "Whispering command details to Gemini..." : "Generate 4 Recruiter-Style Bullets"}
              </button>

              {aiProjectResults.length > 0 && (
                <div className="space-y-3.5 pt-4 border-t border-border">
                  <div className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-widest flex justify-between items-center">// TARGET BULLET COMBINATIONS LIST
                    <button
                      onClick={() => {
                        const formattedBullets = aiProjectResults.map(b => `• ${b}`).join("\n");
                        updateListEntry('projects', aiProjectModal.projId, 'description', formattedBullets);
                        setAiProjectModal({ open: false, projId: '' });
                        showToast("Written bullets mapped directly to the selected project configuration!", "success");
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-650 dark:hover:bg-indigo-750 text-white text-[8px] font-bold py-1 px-2.5 rounded uppercase cursor-pointer"
                    >
                      Apply All Bullets
                    </button>
                  </div>
                  <div className="space-y-2 bg-surface p-4 rounded-2xl max-h-60 overflow-y-auto no-scrollbar font-sans text-xs text-text-primary border border-border leading-relaxed">
                    {aiProjectResults.map((bullet, i) => (
                      <div key={i} className="flex gap-1.5 items-start">
                        <span className="text-indigo-650 dark:text-indigo-400 font-bold shrink-0">•</span>
                        <span>{bullet}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. Custom PDF Filename Modal */}
      <AnimatePresence>
        {showFilenameModal && (
          <div className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-3xl w-full max-w-md p-6 shadow-2xl relative space-y-4"
            >
              <button
                onClick={() => setShowFilenameModal(false)}
                className="absolute top-4 right-4 text-text-secondary hover:text-text-primary p-1.5 rounded-xl hover:bg-surface dark:hover:bg-background cursor-pointer transition-colors"
                id="btn-close-filename-modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 border-b border-border pb-3.5">
                <FileDown className="w-5 h-5 text-indigo-650 dark:text-indigo-400" />
                <h3 className="font-sans font-bold text-text-primary text-base">Download PDF</h3>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-text-secondary font-mono uppercase tracking-wider block">
                  PDF Filename
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={customFilename}
                    onChange={(e) => setCustomFilename(e.target.value)}
                    placeholder="Enter custom filename"
                    className="w-full bg-background border border-border placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-xl py-3 px-3.5 text-sm font-sans text-text-primary font-medium pr-12"
                    id="input-pdf-filename"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (customFilename.trim()) {
                          setShowFilenameModal(false);
                          downloadPdfAsPrint(customFilename.trim());
                        }
                      }
                    }}
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono text-text-secondary font-bold pointer-events-none select-none">
                    .pdf
                  </span>
                </div>
                <p className="text-[10px] text-text-secondary font-sans">
                  The extension ".pdf" will be appended automatically if omitted.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowFilenameModal(false)}
                  className="flex-1 bg-surface hover:bg-background dark:bg-background/20 dark:hover:bg-background/50 border border-border text-text-primary font-bold text-xs py-2.5 rounded-xl cursor-pointer transition-colors"
                  id="btn-cancel-filename-download"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (customFilename.trim()) {
                      setShowFilenameModal(false);
                      downloadPdfAsPrint(customFilename.trim());
                    }
                  }}
                  disabled={!customFilename.trim()}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-650 dark:hover:bg-indigo-750 disabled:opacity-50 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer transition-colors shadow-sm"
                  id="btn-confirm-filename-download"
                >
                  Download
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating Elegant Toast Notifications */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none print:hidden">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-2xl shadow-lg border text-xs font-semibold flex items-center gap-2.5 animate-slide-in pointer-events-auto transition-all ${
              t.type === 'success' 
                ? 'bg-emerald-50 dark:bg-emerald-950 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 dark:text-emerald-250 border-emerald-100 dark:border-emerald-900 dark:border-emerald-800 shadow-emerald-900/5' 
                : t.type === 'error'
                ? 'bg-rose-50 dark:bg-rose-950 dark:bg-rose-950 text-rose-800 dark:text-rose-300 dark:text-rose-250 border-rose-100 dark:border-rose-900 dark:border-rose-800 shadow-rose-900/5'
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
