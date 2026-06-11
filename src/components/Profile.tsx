/**
 * @license
 * SPDX-License-Identifier: Apache-2.5
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, 
  User, 
  Mail, 
  Loader2, 
  CheckCircle2, 
  ShieldCheck, 
  Palette, 
  Moon, 
  Sun, 
  LogOut,
  Sparkles,
  MapPin,
  KeyRound,
  Lock,
  Trash2,
  Monitor,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Eye,
  EyeOff
} from 'lucide-react';
import { User as UserType } from '../types';
import { auth, db } from '../lib/firebase';
import { signOut, deleteUser, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

interface ProfileProps {
  user: UserType;
  onUpdateUser: (user: UserType) => void;
  onBack: () => void;
}

type TabType = 'profile' | 'security' | 'appearance' | 'danger';

export default function Profile({ user, onUpdateUser, onBack }: ProfileProps) {
  // --- Section 1: Profile State ---
  const [fullName, setFullName] = useState(user.fullName);
  const [email] = useState(user.email);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [professionalTitle, setProfessionalTitle] = useState(() => {
    return localStorage.getItem('rc_prof_title') || '';
  });

  const [location, setLocation] = useState(() => {
    return localStorage.getItem('rc_location') || '';
  });

  const [aboutMe, setAboutMe] = useState(() => {
    return localStorage.getItem('rc_about_me') || '';
  });

  useEffect(() => {
    const loadProfileData = async () => {
      const userId = auth.currentUser?.uid || user.id;
      if (!userId) return;

      try {
        let titleVal = '';
        let locationVal = '';
        let aboutMeVal = '';
        let found = false;

        // Try load from main path users/{userId} directly first (Allowed by security rules)
        try {
          const directDocRef = doc(db, 'users', userId);
          const directSnap = await getDoc(directDocRef);
          if (directSnap.exists()) {
            const d = directSnap.data();
            titleVal = d.professionalTitle || '';
            locationVal = d.location || '';
            aboutMeVal = d.aboutMe || '';
            found = true;
          }
        } catch (directErr) {
          console.warn("Direct path load error:", directErr);
        }

        // Try load from subcollection users/{userId}/profile/info only if not found directly
        if (!found) {
          try {
            const subDocRef = doc(db, 'users', userId, 'profile', 'info');
            const subSnap = await getDoc(subDocRef);
            if (subSnap.exists()) {
              const d = subSnap.data();
              titleVal = d.professionalTitle || '';
              locationVal = d.location || '';
              aboutMeVal = d.aboutMe || '';
              found = true;
            }
          } catch (subErr) {
            console.log("Subcollection read failed or denied, using local cached value:", subErr);
          }
        }

        if (found) {
          setProfessionalTitle(titleVal);
          setLocation(locationVal);
          setAboutMe(aboutMeVal);

          // Update local caches
          localStorage.setItem('rc_prof_title', titleVal);
          localStorage.setItem('rc_location', locationVal);
          localStorage.setItem('rc_about_me', aboutMeVal);
        }
      } catch (err) {
        console.error("Failed to load profile from Firestore:", err);
      }
    };

    loadProfileData();
  }, [user.id]);

  // --- Section 2: Security State ---
  const [pwdResetLoading, setPwdResetLoading] = useState(false);
  const [pwdResetMessage, setPwdResetMessage] = useState<string | null>(null);

  // --- Section 3: Appearance State ---
  const [, setLocalDarkMode] = useState(() => {
    try {
      return document.documentElement.classList.contains('dark');
    } catch {
      return false;
    }
  });

  const [appearanceMode, setAppearanceMode] = useState<'light' | 'dark' | 'system'>(() => {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  });



  // --- Tab Settings (Desktop / Sidebar Navigation) ---
  const [activeTab, setActiveTab] = useState<TabType>('profile');

  // --- Collapsible Accordions (Mobile View state) ---
  const [openMobileSections, setOpenMobileSections] = useState<Record<TabType, boolean>>({
    profile: true,      // default open
    security: false,
    appearance: false,
    danger: false
  });

  // --- Section 5: Real UI Deletion State (Danger Zone Modal Context) ---
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteSimulateLoading, setDeleteSimulateLoading] = useState(false);
  const [deleteSimulateSuccess, setDeleteSimulateSuccess] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);

  useEffect(() => {
    if (!isDeleteModalOpen) {
      setShowDeletePassword(false);
    }
  }, [isDeleteModalOpen]);

  const toggleMobileSection = (section: TabType) => {
    setOpenMobileSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const toggleLocalDarkMode = (isDark: boolean) => {
    setLocalDarkMode(isDark);
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('rc_theme', 'dark');
      setAppearanceMode('dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('rc_theme', 'light');
      setAppearanceMode('light');
    }
    window.dispatchEvent(new Event('storage'));
  };

  const handlePasswordReset = async () => {
    if (!auth.currentUser?.email) {
      setPwdResetMessage("No active credential session found.");
      return;
    }
    setPwdResetLoading(true);
    setPwdResetMessage(null);
    try {
      const { sendPasswordResetEmail } = await import('firebase/auth');
      await sendPasswordResetEmail(auth, auth.currentUser.email);
      setPwdResetMessage("A security password reset verification link was sent to your inbox successfully.");
    } catch (err: any) {
      setPwdResetMessage("Password reset request failed: " + (err.message || err));
    } finally {
      setPwdResetLoading(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    console.time('Profile:Save:Total');
    try {
      console.time('Profile:Save:BackendUpdate');
      const res = await fetch(`${API_BASE_URL}/api/user/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${user.token}`
        },
        body: JSON.stringify({
          fullName,
          email
        })
      });

      const data = await res.json();
      console.timeEnd('Profile:Save:BackendUpdate');
      if (!res.ok) {
        throw new Error(data.error || "Failed to finalize profile save");
      }

      // Persist user preference attributes local cache and sync to Firestore
      localStorage.setItem('rc_prof_title', professionalTitle);
      localStorage.setItem('rc_location', location);
      localStorage.setItem('rc_about_me', aboutMe);

      const userId = auth.currentUser?.uid || user.id;
      if (userId) {
        try {
          // Direct document path (Primary)
          const directDocRef = doc(db, 'users', userId);
          console.time('Profile:Save:FirestoreDirectWrite');
          await setDoc(directDocRef, {
            professionalTitle,
            location,
            aboutMe,
            profileCompleted: true
          }, { merge: true });
          console.timeEnd('Profile:Save:FirestoreDirectWrite');
          console.log("Firestore write to direct user path succeeded in Profile");

          // Subcollection path (Attempt, wrapped safely to avoid any crash/abort)
          try {
            const subDocRef = doc(db, 'users', userId, 'profile', 'info');
            console.time('Profile:Save:FirestoreSubcollectionWrite');
            await setDoc(subDocRef, {
              professionalTitle,
              location,
              aboutMe,
              profileCompleted: true
            }, { merge: true });
            console.timeEnd('Profile:Save:FirestoreSubcollectionWrite');
            console.log("Firestore write to subcollection path succeeded in Profile");
          } catch (subErr) {
            console.timeEnd('Profile:Save:FirestoreSubcollectionWrite');
            console.warn("Soft warning - subcollection sync failed but direct path succeeded:", subErr);
          }
        } catch (dbErr) {
          console.error("Failed to sync profile update to Firestore:", dbErr);
        }
      }

      console.timeEnd('Profile:Save:Total');
      onUpdateUser({
        id: data.id,
        email: data.email,
        fullName: data.fullName,
        token: user.token,
        photoURL: user.photoURL
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 4000);
    } catch (err: any) {
      console.timeEnd('Profile:Save:Total');
      setError(err.message || 'Error occurred while updating settings data');
    } finally {
      setLoading(false);
    }
  };

  const providerId = auth.currentUser?.providerData?.[0]?.providerId || 'password';

  const handleLogout = async () => {
    try {
      await signOut(auth);
      onBack();
    } catch (err) {
      console.error("Authentication exit signal failed", err);
    }
  };

  const handleDeleteAccount = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setDeleteError("Authentication session not found.");
      return;
    }

    if (!currentUser.email) {
      setDeleteError("Email address missing from the authenticated user.");
      return;
    }

    if (!deletePassword) {
      setDeleteError("Please enter your current password to continue.");
      return;
    }

    const userId = currentUser.uid;
    setDeleteSimulateLoading(true);
    setDeleteError(null);

    console.time('Profile:Delete:Total');
    // 1. Re-authenticate
    try {
      console.log("Delete Account Process: Re-authenticating user email:", currentUser.email);
      console.time('Profile:Delete:Reauth');
      const credential = EmailAuthProvider.credential(currentUser.email, deletePassword);
      await reauthenticateWithCredential(currentUser, credential);
      console.timeEnd('Profile:Delete:Reauth');
      console.log("Delete Account Process: Re-authentication succeeded.");
    } catch (authErr: any) {
      console.timeEnd('Profile:Delete:Reauth');
      console.timeEnd('Profile:Delete:Total');
      console.error("DELETE ACCOUNT AUTH ERROR:", authErr);
      if (authErr?.code === 'auth/wrong-password' || authErr?.code === 'auth/invalid-credential') {
        setDeleteError("Wrong password. Please verify your password and try again.");
      } else if (authErr?.code === 'auth/network-request-failed' || authErr?.message?.includes('network')) {
        setDeleteError("Network error. Please check your network connection and try again.");
      } else if (authErr?.code === 'auth/too-many-requests') {
        setDeleteError("Too many authentication requests. Please try again later.");
      } else {
        setDeleteError(authErr?.message || "Authentication failure. Please check your credentials.");
      }
      setDeleteSimulateLoading(false);
      return;
    }

    // 2. Delete all user resumes from Firestore
    try {
      console.log("Delete Account Process: Querying user resumes...");
      console.time('Profile:Delete:Resumes');
      const resumesQuery = query(collection(db, 'resumes'), where('userId', '==', userId));
      const querySnapshot = await getDocs(resumesQuery);
      
      console.log(`Delete Account Process: Found ${querySnapshot.size} resumes. Executing deletion.`);
      const deletePromises: Promise<void>[] = [];
      querySnapshot.forEach((docSnap) => {
        const docRef = doc(db, 'resumes', docSnap.id);
        deletePromises.push(deleteDoc(docRef));
      });
      await Promise.all(deletePromises);
      console.timeEnd('Profile:Delete:Resumes');
      console.log("Delete Account Process: Resumes deletion successful.");
    } catch (fsErr: any) {
      console.timeEnd('Profile:Delete:Resumes');
      console.timeEnd('Profile:Delete:Total');
      console.error("DELETE ACCOUNT FIRESTORE RESUMES ERROR:", fsErr);
      setDeleteError(`Firestore delete failure (resumes): ${fsErr?.message || fsErr}`);
      setDeleteSimulateLoading(false);
      return;
    }

    // 3. Delete user profile document: users/{userId}
    console.time('Profile:Delete:FirestoreProfile');
    try {
      const directDocRef = doc(db, 'users', userId);
      await deleteDoc(directDocRef);
      console.log("Delete Account Process: Core user profile document deleted.");
    } catch (fsErr: any) {
      console.timeEnd('Profile:Delete:FirestoreProfile');
      console.timeEnd('Profile:Delete:Total');
      console.error("DELETE ACCOUNT FIRESTORE PROFILE ERROR:", fsErr);
      setDeleteError(`Firestore delete failure (profile): ${fsErr?.message || fsErr}`);
      setDeleteSimulateLoading(false);
      return;
    }

    // 4. Delete profile subcollection info doc: users/{userId}/profile/info
    try {
      const subDocRef = doc(db, 'users', userId, 'profile', 'info');
      await deleteDoc(subDocRef);
      console.log("Delete Account Process: Profile subcollection document deleted.");
    } catch (err) {
      console.warn("Soft warning - profile subcollection delete failed or omitted:", err);
    }
    console.timeEnd('Profile:Delete:FirestoreProfile');

    // 5. Delete Firebase Authentication account
    try {
      console.log("Delete Account Process: Calling deleteUser() for auth.currentUser...");
      console.time('Profile:Delete:FirebaseAuth');
      await deleteUser(currentUser);
      console.timeEnd('Profile:Delete:FirebaseAuth');
      console.log("Delete Account Process: Firebase Auth deleteUser() completed successfully.");
    } catch (authDeleteErr: any) {
      console.timeEnd('Profile:Delete:FirebaseAuth');
      console.timeEnd('Profile:Delete:Total');
      console.error("DELETE ACCOUNT AUTH DELETION ERROR:", authDeleteErr);
      setDeleteError(`Account deletion failure: ${authDeleteErr?.message || authDeleteErr}`);
      setDeleteSimulateLoading(false);
      return;
    }

    console.timeEnd('Profile:Delete:Total');
    // 6. Succesful re-auth & deletion
    setDeleteSimulateSuccess(true);
    
    // Clear localStorage
    localStorage.removeItem('rc_user');
    localStorage.removeItem('rc_prof_title');
    localStorage.removeItem('rc_location');
    localStorage.removeItem('rc_about_me');
    localStorage.removeItem('rc_profile_onboard_seen');
    localStorage.removeItem('rc_user_profiles');

    try {
      await signOut(auth);
    } catch (signOutErr) {
      console.warn("Active session cleanup on exit completed silently:", signOutErr);
    }

    setTimeout(() => {
      setIsDeleteModalOpen(false);
      setDeleteSimulateSuccess(false);
      setDeleteConfirmText('');
      setDeletePassword('');
      // Force fully resolved page redirect to Landing page
      window.location.href = '/';
    }, 3000);
  };

  // --- RENDER PIECES & HELPERS (SHARED AMONG CONTENT TABS AND ACCORDIONS) ---

  const renderProfileSection = () => (
    <div className="space-y-6 pt-1 font-sans">
      <div className="flex flex-col sm:flex-row items-center gap-5 bg-stone-50 dark:bg-zinc-900 border border-border/70 p-4 rounded-xl">
        <div className="relative group shrink-0">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={fullName || "Candidate Avatar"}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-border shadow-sm"
              id="avatar-image-pane"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-bold text-xl flex items-center justify-center border border-indigo-100 dark:border-indigo-900/60 shadow-sm uppercase font-sansSelector" id="avatar-initials-pane">
              {fullName ? fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2) : 'RC'}
            </div>
          )}
        </div>
        <div className="text-center sm:text-left space-y-1 select-none">
          <div className="flex items-center justify-center sm:justify-start gap-1.5 md:gap-2">
            <span className="text-sm font-bold text-text-primary leading-none">{fullName || 'Candidate Professional'}</span>
            <span className="inline-flex items-center gap-0.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-450 border border-emerald-100 dark:border-emerald-900/10 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
              <ShieldCheck className="w-3 h-3 shrink-0" />
              Verified
            </span>
          </div>
          <p className="text-xs font-semibold text-indigo-650 dark:text-indigo-400">{professionalTitle}</p>
          <p className="text-[11px] text-text-secondary leading-none flex items-center justify-center sm:justify-start gap-1">
            <MapPin className="w-3 h-3 text-text-secondary shrink-0" /> {location}
          </p>
        </div>
      </div>

      <form onSubmit={handleProfileSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="fullName" className="text-xs font-semibold text-text-primary">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3 w-4 h-4 text-text-secondary" />
              <input
                id="fullName"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full bg-background border border-border focus:border-indigo-500 rounded-lg py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 text-text-primary font-medium shadow-sm transition-colors"
                placeholder="Jane Doe"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="email" className="text-xs font-semibold text-text-primary">Login Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-4 h-4 text-text-secondary/60" />
              <input
                id="email"
                type="email"
                readOnly
                value={email}
                className="w-full bg-surface border border-border rounded-lg py-2.5 pl-9 pr-9 text-sm text-text-secondary cursor-not-allowed select-all focus:outline-none shadow-sm"
                title="Google login credentials email reads on immutable system authorization rules."
              />
              <div className="absolute right-3 top-3.5 shrink-0" title="Security Locked Context">
                <Lock className="w-3.5 h-3.5 text-text-secondary/40" />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="professionalTitle" className="text-xs font-semibold text-text-primary">Professional Title</label>
            <div className="relative">
              <Sparkles className="absolute left-3 top-3 w-4 h-4 text-text-secondary" />
              <input
                id="professionalTitle"
                type="text"
                required
                value={professionalTitle}
                onChange={(e) => setProfessionalTitle(e.target.value)}
                className="w-full bg-background border border-border focus:border-indigo-500 rounded-lg py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 text-text-primary font-medium shadow-sm transition-colors"
                placeholder="Senior Product Designer"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="location" className="text-xs font-semibold text-text-primary">Location</label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3 w-4 h-4 text-text-secondary" />
              <input
                id="location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full bg-background border border-border focus:border-indigo-500 rounded-lg py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 text-text-primary font-medium shadow-sm transition-colors"
                placeholder="San Francisco, CA"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label htmlFor="aboutMe" className="text-xs font-semibold text-text-primary">About Me</label>
            <span className={`text-[10px] font-mono ${aboutMe.length >= 200 ? 'text-rose-500 font-bold' : 'text-text-secondary'}`}>
              {aboutMe.length}/200
            </span>
          </div>
          <textarea
            id="aboutMe"
            value={aboutMe}
            onChange={(e) => setAboutMe(e.target.value.slice(0, 200))}
            rows={3}
            className="w-full bg-background border border-border focus:border-indigo-500 rounded-lg py-2.5 px-3.5 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 text-text-primary resize-none leading-relaxed font-medium shadow-sm transition-colors"
            placeholder="Introduce your key specialties, active stacks, and team priorities..."
            maxLength={200}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-2 gap-3">
          <div className="min-w-0 flex-1">
            {success && (
              <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5" id="save-success-feedback">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> Credentials saved securely
              </span>
            )}
            {error && (
              <span className="text-xs text-rose-500 font-bold flex items-center gap-1.5" id="save-error-feedback">
                {error}
              </span>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-lg cursor-pointer transition-all shadow-sm active:scale-[0.99] flex items-center justify-center gap-1.5 shrink-0"
            id="save-profile-btn"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
            Save Candidate Data
          </button>
        </div>
      </form>
    </div>
  );

  const renderSecuritySection = () => (
    <div className="space-y-4 pt-1 font-sans">
      <div className="bg-stone-50 dark:bg-zinc-900 border border-border/80 rounded-xl p-4 md:p-5 transition-all">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs text-text-secondary font-semibold uppercase tracking-wider block">Authorized Origin Strategy</span>
            <div className="text-xs font-bold text-text-primary flex items-center gap-2 mt-1">
              {providerId === 'google.com' ? (
                <>
                  <svg className="w-4 h-4 fill-current text-red-500 shrink-0" viewBox="0 0 24 24">
                    <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.111 4.114-3.414 0-6.19-2.776-6.19-6.19 0-3.414 2.776-6.19 6.19-6.19 1.483 0 2.83.528 3.89 1.401l3.111-3.111C18.91 2.222 15.79 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c5.895 0 10.865-4.225 10.865-11.24 0-.662-.057-1.32-.174-1.955H12.24z"/>
                  </svg>
                  <span>Google Social Sign-In Enabled</span>
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span>Standard Email Profile Lock</span>
                </>
              )}
            </div>
            <p className="text-xs text-text-secondary mt-1.5 leading-relaxed max-w-md">
              Securely synchronized on ychotaliya5@gmail.com session identity framework tools.
            </p>
          </div>
          <div className="shrink-0 w-full sm:w-auto">
            {providerId === 'google.com' ? (
              <span className="text-[11px] font-bold text-text-secondary px-3 py-2 bg-background border border-border/80 rounded-lg inline-block text-center w-full select-none shadow-sm">
                Provider Lock Active
              </span>
            ) : (
              <button
                type="button"
                onClick={handlePasswordReset}
                disabled={pwdResetLoading}
                className="w-full sm:w-auto text-xs font-bold text-indigo-650 dark:text-indigo-400 hover:text-indigo-750 bg-background hover:bg-surface border border-border rounded-lg px-4 py-2.5 transition-all cursor-pointer shadow-sm active:scale-[0.98] flex items-center justify-center gap-1.5"
                id="send-reset-btn"
              >
                {pwdResetLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <KeyRound className="w-3.5 h-3.5" />
                )}
                Request Reset Link
              </button>
            )}
          </div>
        </div>
        {pwdResetMessage && (
          <div className="mt-4 text-xs bg-indigo-50/15 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-400 border border-indigo-150/40 dark:border-indigo-900/30 p-3.5 rounded-lg leading-relaxed font-semibold">
            {pwdResetMessage}
          </div>
        )}
      </div>
    </div>
  );

  const renderAppearanceSection = () => (
    <div className="space-y-4 pt-1 font-sans">
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => {
            toggleLocalDarkMode(false);
            setAppearanceMode('light');
          }}
          className={`p-4 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2.5 shadow-sm hover:scale-[1.01] active:scale-[0.99] ${
            appearanceMode === 'light'
              ? 'border-indigo-600 bg-indigo-[50]/10 dark:bg-indigo-950/10 text-indigo-700 dark:text-indigo-400 font-bold'
              : 'border-border bg-card hover:bg-surface/60 text-text-secondary hover:text-text-primary'
          }`}
          id="theme-light-tab-btn"
        >
          <Sun className={`w-4 h-4 ${appearanceMode === 'light' ? 'text-indigo-600 dark:text-indigo-400' : 'text-text-secondary'}`} />
          <span className="text-xs font-bold">Light UI</span>
        </button>

        <button
          type="button"
          onClick={() => {
            toggleLocalDarkMode(true);
            setAppearanceMode('dark');
          }}
          className={`p-4 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2.5 shadow-sm hover:scale-[1.01] active:scale-[0.99] ${
            appearanceMode === 'dark'
              ? 'border-indigo-600 bg-indigo-[50]/10 dark:bg-indigo-950/10 text-indigo-700 dark:text-indigo-400 font-bold'
              : 'border-border bg-card hover:bg-surface/60 text-text-secondary hover:text-text-primary'
          }`}
          id="theme-dark-tab-btn"
        >
          <Moon className={`w-4 h-4 ${appearanceMode === 'dark' ? 'text-indigo-600 dark:text-indigo-400' : 'text-text-secondary'}`} />
          <span className="text-xs font-bold">Dark UI</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAppearanceMode('system');
            const isSystemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            toggleLocalDarkMode(isSystemDark);
            setAppearanceMode('system');
          }}
          className={`p-4 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2.5 shadow-sm hover:scale-[1.01] active:scale-[0.99] ${
            appearanceMode === 'system'
              ? 'border-indigo-600 bg-indigo-[50]/10 dark:bg-indigo-950/10 text-indigo-700 dark:text-indigo-400 font-bold'
              : 'border-border bg-card hover:bg-surface/60 text-text-secondary hover:text-text-primary'
          }`}
          id="theme-system-tab-btn"
        >
          <Monitor className={`w-4 h-4 ${appearanceMode === 'system' ? 'text-indigo-600 dark:text-indigo-400' : 'text-text-secondary'}`} />
          <span className="text-xs font-bold">System Default</span>
        </button>
      </div>
    </div>
  );



  const renderDangerZoneSection = () => (
    <div className="space-y-4 pt-1 font-sans">
      <div className="border border-rose-200 dark:border-rose-950 bg-rose-50/20 dark:bg-rose-950/20 px-4 py-5 sm:p-5 rounded-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold text-text-primary block">Terminate Workspace Candidate Profile</span>
            <p className="text-xs text-text-secondary leading-normal">
              Irreversibly delete candidate identities, compiled templates, saved resume indexes, and matching ratings from local storage models.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('');
              setDeleteSimulateSuccess(false);
              setDeleteSimulateLoading(false);
              setIsDeleteModalOpen(true);
            }}
            className="w-full sm:w-auto text-xs font-bold text-rose-600 dark:text-rose-450 hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-rose-300 dark:border-rose-900/60 rounded-lg px-4 py-2.5 transition-all text-center select-none shadow-sm cursor-pointer active:scale-[0.98] flex items-center justify-center gap-1.5 shrink-0"
            id="delete-account-trigger-btn"
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            Delete Account
          </button>
        </div>
      </div>
    </div>
  );

  const tabLabels: Record<TabType, { label: string; sub: string; icon: React.ReactNode }> = {
    profile: {
      label: 'Profile & Experience',
      sub: 'Manage candidate identities, titles, and layout titles.',
      icon: <User className="w-4 h-4 shrink-0" />
    },
    security: {
      label: 'Security & Auth',
      sub: 'Manage authorization origin strategy and verification.',
      icon: <Lock className="w-4 h-4 shrink-0" />
    },
    appearance: {
      label: 'Appearance Themes',
      sub: 'Adjust visual interfaces and system dark modes.',
      icon: <Palette className="w-4 h-4 shrink-0" />
    },
    danger: {
      label: 'Danger Actions',
      sub: 'Initiate critical administrative profile cleanups.',
      icon: <Trash2 className="w-4 h-4 shrink-0 text-rose-500" />
    }
  };

  return (
    <div className="bg-background min-h-screen pt-20 pb-16 px-4 md:px-6 transition-colors duration-200 font-sans" id="profile-pane-root">
      
      {/* HEADER ACTION LINE */}
      <div className="max-w-[900px] mx-auto mb-6 flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-text-secondary hover:text-text-primary bg-surface border border-border rounded-lg transition-colors cursor-pointer shadow-sm active:scale-[0.98]"
          id="back-to-dashboard-header-btn"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Dashboard
        </button>
        
        <p className="text-[10px] font-mono font-bold text-indigo-650/80 bg-indigo-50/40 dark:bg-indigo-950/20 px-2 py-1 rounded border border-indigo-150/20 dark:border-indigo-900/30">
          User Settings ({user.fullName ? 'Synchronized' : 'Drafting'})
        </p>
      </div>

      <div className="max-w-[900px] mx-auto bg-card rounded-2xl border border-border shadow-md overflow-hidden">
        
        {/* TOP COMPACT TITLE BLOCK */}
        <div className="p-5 border-b border-border bg-stone-50/50 dark:bg-zinc-900/20">
          <h1 className="text-xl font-extrabold text-text-primary tracking-tight font-sans">Account Settings</h1>
          <p className="text-xs text-text-secondary mt-0.5">Control visual canvas dark modes, profile attributes, and real-time diagnostics tags.</p>
        </div>

        {/* ----------------- MOBILE COLLAPSIBLE ACCORDIONS VIEW ----------------- */}
        <div className="block md:hidden p-4 space-y-3" id="mobile-setting-accordions">
          {(Object.keys(tabLabels) as TabType[]).map((tabKey) => {
            const isOpen = openMobileSections[tabKey];
            const item = tabLabels[tabKey];
            return (
              <div 
                key={tabKey} 
                className={`border rounded-xl overflow-hidden transition-all duration-150 ${
                  tabKey === 'danger' 
                    ? 'border-rose-250 dark:border-rose-950/60 bg-rose-50/[0.04]' 
                    : 'border-border bg-background'
                }`}
              >
                {/* Header Row Trigger */}
                <button
                  type="button"
                  onClick={() => toggleMobileSection(tabKey)}
                  className="w-full flex items-center justify-between p-4 focus:outline-none focus:bg-stone-50/50 dark:focus:bg-zinc-900/40 select-none cursor-pointer"
                  id={`mobile-accordion-hdr-${tabKey}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`${tabKey === 'danger' ? 'text-rose-500' : 'text-text-primary'}`}>
                      {item.icon}
                    </span>
                    <div className="text-left">
                      <span className={`text-xs font-bold block ${tabKey === 'danger' ? 'text-rose-600 dark:text-rose-450' : 'text-text-primary'}`}>
                        {item.label}
                      </span>
                      <span className="text-[10px] text-text-secondary font-medium tracking-normal block mt-0.5">
                        {item.sub}
                      </span>
                    </div>
                  </div>
                  <div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-text-secondary shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-text-secondary shrink-0" />
                    )}
                  </div>
                </button>

                {/* Collapsible Content */}
                {isOpen && (
                  <div className="p-4 border-t border-border/75 bg-card" id={`mobile-accordion-body-${tabKey}`}>
                    {tabKey === 'profile' && renderProfileSection()}
                    {tabKey === 'security' && renderSecuritySection()}
                    {tabKey === 'appearance' && renderAppearanceSection()}
                    {tabKey === 'danger' && renderDangerZoneSection()}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ----------------- DESKTOP SIDEBAR + CONTENT VIEW ----------------- */}
        <div className="hidden md:grid md:grid-cols-[220px_1fr] min-h-[520px]" id="desktop-setting-layout">
          
          {/* Desktop Left Sidebar: approx 220px width */}
          <div className="border-r border-border bg-stone-50/30 dark:bg-zinc-950/10 p-4 flex flex-col justify-between">
            <nav className="space-y-1" aria-label="Settings Categories">
              {(Object.keys(tabLabels) as TabType[]).map((tabKey) => {
                const isActive = activeTab === tabKey;
                const item = tabLabels[tabKey];
                return (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setActiveTab(tabKey)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold tracking-tight text-left transition-colors cursor-pointer select-none ${
                      isActive
                        ? tabKey === 'danger'
                          ? 'bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/30 text-rose-700 dark:text-rose-400 font-extrabold'
                          : 'bg-indigo-50/55 dark:bg-indigo-950/25 border border-indigo-100/40 dark:border-indigo-900/20 text-indigo-700 dark:text-indigo-400 font-extrabold'
                        : 'border border-transparent text-text-secondary hover:text-text-primary hover:bg-stone-50 dark:hover:bg-zinc-900/30 font-semibold'
                    }`}
                    id={`sidebar-tab-btn-${tabKey}`}
                  >
                    <span>{item.icon}</span>
                    <span>{item.label.split(' & ')[0].split(' ')[0]}</span>
                  </button>
                );
              })}
            </nav>

            {/* Logout floating block at bottom of Left Sidebar */}
            <div className="pt-6 border-t border-border/60">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-xs font-bold text-text-secondary hover:text-rose-600 dark:hover:text-rose-450 hover:bg-rose-50/30 dark:hover:bg-rose-950/10 flex items-center gap-2 px-3 py-2.5 rounded-lg transition-all text-left cursor-pointer"
                id="sidebar-logout-btn"
              >
                <LogOut className="w-4 h-4 text-rose-500 shrink-0 animate-pulse" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Desktop Right Content Panel */}
          <div className="p-6 md:p-8 space-y-6" id="desktop-content-pane">
            <div className="border-b border-border pb-3">
              <h2 className="text-base font-extrabold text-text-primary tracking-tight font-sans">
                {tabLabels[activeTab].label}
              </h2>
              <p className="text-xs text-text-secondary mt-0.5 leading-relaxed">
                {tabLabels[activeTab].sub}
              </p>
            </div>

            {activeTab === 'profile' && renderProfileSection()}
            {activeTab === 'security' && renderSecuritySection()}
            {activeTab === 'appearance' && renderAppearanceSection()}
            {activeTab === 'danger' && renderDangerZoneSection()}
          </div>

        </div>

      </div>

      {/* FOOTER GENERAL NOTATION */}
      <div className="max-w-[900px] mx-auto mt-6 text-center select-all">
        <p className="text-[10px] text-text-secondary/50 font-mono">
          Session Credential Index: {user.email || 'None'}
        </p>
      </div>

      {/* ----------------- DANGER ZONE CONFIRMATION MODAL ----------------- */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div 
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/85 backdrop-blur-sm"
            id="confirmation-modal-overlay"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="max-w-md w-full bg-background border border-rose-300 dark:border-rose-950 p-6 rounded-2xl shadow-2xl relative space-y-5"
              id="confirmation-modal-card"
            >
              
              {/* Modal Header */}
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 shrink-0">
                  <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-450" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-sm font-extrabold text-rose-600 dark:text-rose-450 tracking-tight font-sans">
                    Delete Workspace Account
                  </h3>
                  <p className="text-xs text-text-secondary font-medium mt-0.5">
                    This operation cannot be undone. Always exercise extreme caution.
                  </p>
                </div>
              </div>

              {/* Simulation Validation Body */}
              {!deleteSimulateSuccess ? (
                <>
                  <div className="space-y-2 bg-stone-50 dark:bg-zinc-900 border border-border/80 p-3.5 rounded-xl">
                    <p className="text-xs text-text-primary leading-relaxed font-semibold">
                      Are you absolutely sure? This action will permanently sanitize:
                    </p>
                    <ul className="text-xs text-text-secondary/90 list-disc list-inside space-y-1 font-medium pl-1">
                      <li>Saved resume credentials & active layout templates</li>
                      <li>ATS diagnostic scores and missing keyword prompt arrays</li>
                      <li>Custom user title variables and authorization session cookies</li>
                    </ul>
                  </div>

                  <div className="space-y-1.5 font-sans">
                    <label htmlFor="confirm-email-input" className="text-xs font-semibold text-text-primary block">
                      To verify, please enter your email below:
                    </label>
                    <span className="text-[11px] font-mono text-rose-600 dark:text-rose-400 font-bold bg-rose-500/[0.04] px-1.5 py-0.5 rounded border border-rose-200/40">
                      {user.email}
                    </span>
                    <input
                      id="confirm-email-input"
                      type="text"
                      className="w-full bg-background border border-rose-300 dark:border-rose-900 focus:border-rose-500 rounded-lg py-2.5 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 text-text-primary font-mono mt-1.5"
                      placeholder={user.email}
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      disabled={deleteSimulateLoading}
                    />
                  </div>

                  <div className="space-y-1.5 font-sans">
                    <label htmlFor="confirm-password-input" className="text-xs font-semibold text-text-primary block">
                      Enter your password to authorize:
                    </label>
                    <div className="relative mt-1">
                      <input
                        id="confirm-password-input"
                        type={showDeletePassword ? "text" : "password"}
                        className="w-full bg-background border border-rose-300 dark:border-rose-900 focus:border-rose-500 rounded-lg py-2.5 pl-3 pr-10 text-xs focus:outline-none focus:ring-1 focus:ring-rose-500 text-text-primary"
                        placeholder="••••••••"
                        value={deletePassword}
                        onChange={(e) => setDeletePassword(e.target.value)}
                        disabled={deleteSimulateLoading}
                      />
                      <button
                        type="button"
                        onClick={() => setShowDeletePassword(!showDeletePassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 focus:outline-none transition-colors"
                        aria-label={showDeletePassword ? "Hide password" : "Show password"}
                      >
                        {showDeletePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {deleteError && (
                    <div className="text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50/40 dark:bg-rose-950/20 border border-rose-200/40 p-3 rounded-lg leading-relaxed font-sans">
                      {deleteError}
                    </div>
                  )}

                  {/* Operational Buttons */}
                  <div className="flex items-center justify-end gap-2.5 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeleteModalOpen(false);
                        setDeleteConfirmText('');
                        setDeletePassword('');
                        setDeleteError(null);
                      }}
                      disabled={deleteSimulateLoading}
                      className="text-xs font-bold text-text-secondary hover:text-text-primary px-4 py-2 border border-border rounded-lg bg-background hover:bg-surface cursor-pointer shadow-sm active:scale-[0.98]"
                      id="modal-cancel-btn"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleteConfirmText !== user.email || !deletePassword || deleteSimulateLoading}
                      onClick={handleDeleteAccount}
                      className="text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed items-center justify-center flex gap-1 px-4 py-2 border border-rose-600 rounded-lg shadow-sm active:scale-[0.98] transition-all cursor-pointer"
                      id="modal-confirm-delete-btn"
                    >
                      {deleteSimulateLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                      Incinerate Session Account
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-3.5 text-center py-4 font-sans" id="delete-success-state">
                  <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-450 flex items-center justify-center border border-emerald-100 dark:border-emerald-900">
                    <CheckCircle2 className="w-6 h-6 animate-bounce" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      Account Deleted Successfully
                    </h4>
                    <p className="text-[11px] text-text-secondary leading-relaxed max-w-sm mx-auto mt-1 font-semibold">
                      Your workspace credentials, profiles, and resume documents have been completely deleted from our databases. You are being redirected to the landing page...
                    </p>
                  </div>
                </div>
              )}

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
