import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Briefcase, MapPin, AlignLeft, Loader2, ArrowRight } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { User as UserType } from '../types';

interface OnboardingModalProps {
  user: UserType;
  onComplete: () => void;
}

export default function OnboardingModal({ user, onComplete }: OnboardingModalProps) {
  const [professionalTitle, setProfessionalTitle] = useState('');
  const [location, setLocation] = useState('');
  const [aboutMe, setAboutMe] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSkip = async () => {
    console.log("OnboardingModal: handleSkip triggered");
    setLoading(true);
    setErrorMsg(null);
    try {
      console.log("OnboardingModal [Skip]: Checking auth.currentUser status:", auth.currentUser);
      console.log("AUTH USER:", auth.currentUser);
      console.log("AUTH UID:", auth.currentUser?.uid);
      console.log("FIRESTORE PATH:", `users/${auth.currentUser?.uid}`);
      console.log("PROJECT ID:", db.app.options.projectId);

      if (!auth.currentUser) {
        throw new Error("Authentication session not found.");
      }

      const userId = auth.currentUser.uid;
      const directDocPath = `users/${userId}`;

      const createTimeout = (seconds: number) => {
        return new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error("Database request timed out.")), seconds * 1000);
        });
      };

      console.time('Onboarding:Skip:Total');
      console.log("OnboardingModal [Skip]: Preparing Firestore write (direct metadata). Details:", {
        currentUser: auth.currentUser,
        uid: userId,
        targetPath: directDocPath
      });

      console.time('Onboarding:Skip:FirestoreWrite');
      try {
        const docRef = doc(db, 'users', userId);
        await Promise.race([
          setDoc(docRef, {
            profileCompleted: false
          }, { merge: true }),
          createTimeout(10)
        ]);
        console.timeEnd('Onboarding:Skip:FirestoreWrite');
        console.log("OnboardingModal [Skip]: Firestore write successful");
      } catch (err: any) {
        console.timeEnd('Onboarding:Skip:FirestoreWrite');
        console.error("OnboardingModal [Skip]: Firestore write failed:", err);
        console.error("FULL FIREBASE ERROR:", err);
        console.error("ERROR CODE:", err?.code);
        console.error("ERROR MESSAGE:", err?.message);
        handleFirestoreError(err, OperationType.WRITE, directDocPath);
      }

      localStorage.setItem('rc_profile_onboard_seen', 'true');
      localStorage.setItem('rc_prof_title', '');
      localStorage.setItem('rc_location', '');
      localStorage.setItem('rc_about_me', '');

      console.log("OnboardingModal [Skip]: All skip tasks complete, transitioning...");
      console.timeEnd('Onboarding:Skip:Total');
      onComplete();
    } catch (err: any) {
      console.error("Failed to skip onboarding:", err);
      console.error("FULL FIREBASE ERROR:", err);
      console.error("ERROR CODE:", err?.code);
      console.error("ERROR MESSAGE:", err?.message);
      setErrorMsg(err.message || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log("OnboardingModal: handleContinue triggered");
    setErrorMsg(null);

    const trimmedTitle = professionalTitle.trim();
    const trimmedLocation = location.trim();

    if (!trimmedTitle) {
      setErrorMsg('Professional Title is required.');
      return;
    }
    if (!trimmedLocation) {
      setErrorMsg('Location is required.');
      return;
    }

    setLoading(true);
    try {
      console.log("OnboardingModal [Continue]: Checking auth.currentUser status:", auth.currentUser);
      console.log("AUTH USER:", auth.currentUser);
      console.log("AUTH UID:", auth.currentUser?.uid);
      console.log("FIRESTORE PATH:", `users/${auth.currentUser?.uid}`);
      console.log("PROJECT ID:", db.app.options.projectId);

      if (!auth.currentUser) {
        throw new Error("Authentication session not found.");
      }

      const userId = auth.currentUser.uid;
      const directDocPath = `users/${userId}`;

      const createTimeout = (seconds: number) => {
        return new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error("Database request timed out.")), seconds * 1000);
        });
      };

      console.time('Onboarding:Continue:Total');
      console.log("OnboardingModal [Continue]: Preparing Firestore write (direct metadata). Details:", {
        currentUser: auth.currentUser,
        uid: userId,
        targetPath: directDocPath
      });

      console.time('Onboarding:Continue:FirestoreWrite');
      try {
        const docRef = doc(db, 'users', userId);
        await Promise.race([
          setDoc(docRef, {
            professionalTitle: trimmedTitle,
            location: trimmedLocation,
            aboutMe: aboutMe.trim(),
            profileCompleted: true
          }, { merge: true }),
          createTimeout(10)
        ]);
        console.timeEnd('Onboarding:Continue:FirestoreWrite');
        console.log("OnboardingModal [Continue]: Firestore write successful");
      } catch (err: any) {
        console.timeEnd('Onboarding:Continue:FirestoreWrite');
        console.error("OnboardingModal [Continue]: Firestore write failed:", err);
        console.error("FULL FIREBASE ERROR:", err);
        console.error("ERROR CODE:", err?.code);
        console.error("ERROR MESSAGE:", err?.message);
        handleFirestoreError(err, OperationType.WRITE, directDocPath);
      }

      localStorage.setItem('rc_prof_title', trimmedTitle);
      localStorage.setItem('rc_location', trimmedLocation);
      localStorage.setItem('rc_about_me', aboutMe.trim());
      localStorage.setItem('rc_profile_onboard_seen', 'true');

      console.log("OnboardingModal [Continue]: All continue tasks complete, transitioning...");
      console.timeEnd('Onboarding:Continue:Total');
      onComplete();
    } catch (err: any) {
      console.error("Failed to complete onboarding:", err);
      console.error("FULL FIREBASE ERROR:", err);
      console.error("ERROR CODE:", err?.code);
      console.error("ERROR MESSAGE:", err?.message);
      setErrorMsg(err.message || "Failed to save profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-stone-900/40 dark:bg-black/60 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-card dark:bg-zinc-950 border border-border/80 rounded-3xl shadow-2xl p-6 sm:p-8 relative my-auto select-none overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Dynamic header design decoration */}
        <div className="text-center mb-6 shrink-0">
          <div className="inline-flex bg-indigo-500/10 dark:bg-indigo-400/10 text-indigo-650 dark:text-indigo-400 p-3 rounded-2xl items-center justify-center mb-3">
            <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-text-primary tracking-tight">
            Complete Your Profile
          </h2>
          <p className="text-[11px] sm:text-xs text-text-secondary mt-1.5 leading-relaxed max-w-sm mx-auto">
            Provide key details to personalize your resume builder workspace and optimize real-time recruiter matching.
          </p>
        </div>

        {errorMsg && (
          <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-100 dark:border-rose-900/60 text-rose-700 dark:text-rose-400 px-4 py-2 rounded-2xl text-[11px] font-semibold mb-4 text-center shrink-0">
            {errorMsg}
          </div>
        )}

        {/* Scrollable Form Body */}
        <form onSubmit={handleContinue} className="space-y-4 sm:space-y-5 overflow-y-auto flex-1 pr-1 -mr-1">
          {/* Professional Title */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Professional Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Frontend Developer"
              value={professionalTitle}
              onChange={(e) => setProfessionalTitle(e.target.value)}
              className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 px-4 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500 min-h-[44px]"
            />
          </div>

          {/* Location */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Location <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Surat, Gujarat"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 px-4 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500 min-h-[44px]"
            />
          </div>

          {/* About Me */}
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide flex items-center gap-1.5">
              <AlignLeft className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              About Me <span className="text-text-secondary/50 font-normal lowercase">(optional)</span>
            </label>
            <textarea
              placeholder="Tell us about yourself (short intro)..."
              value={aboutMe}
              onChange={(e) => setAboutMe(e.target.value)}
              rows={3}
              className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 px-4 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500 resize-none"
            />
          </div>

          {/* Sticky buttons section within the modal */}
          <div className="flex flex-col-reverse xs:flex-row items-center justify-end gap-3 pt-3 mt-4 border-t border-border/60 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={handleSkip}
              className="w-full xs:w-auto px-5 py-2.5 rounded-2xl border border-border hover:bg-surface text-text-secondary font-semibold text-xs transition-all cursor-pointer min-h-[44px] flex items-center justify-center disabled:opacity-50"
            >
              Skip For Now
            </button>
            <button
              type="submit"
              disabled={loading || !professionalTitle.trim() || !location.trim()}
              className="w-full xs:w-auto bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs py-2.5 px-5 rounded-2xl cursor-pointer transition-all flex items-center justify-center gap-1.5 shadow-md active:scale-[0.99] min-h-[44px]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving Profile...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
