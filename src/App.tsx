/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, FileText, Cpu, Eye, LogOut, Settings, LayoutDashboard, Sun, Moon, ChevronDown, Mail } from 'lucide-react';
import { User, Resume } from './types';
import LandingPage from './components/LandingPage';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import Profile from './components/Profile';
import ResumeBuilder from './components/ResumeBuilder';
import OnboardingModal from './components/OnboardingModal';
import { auth } from './lib/firebase';
import { signOut, onAuthStateChanged } from 'firebase/auth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem('rc_theme');
      if (stored) return stored === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (darkMode) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('rc_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('rc_theme', 'light');
      }
    } catch (err) {
      console.error("Theme toggle persistence failure:", err);
    }
  }, [darkMode]);

  const [view, setView] = useState<'landing' | 'auth' | 'dashboard' | 'builder' | 'profile'>('landing');
  const [resetParams, setResetParams] = useState<{ oobCode: string; apiKey: string } | null>(null);
  const [user, setUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('rc_user');
      if (stored) return JSON.parse(stored);
    } catch {}
    return null;
  });
  const [selectedResumeId, setSelectedResumeId] = useState<string | null>(null);
  const [triggerCount, setTriggerCount] = useState(0); // Trigger reload of dashboard data on navigation
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    // Session restoration from local storage instantly if available
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const isResetMode = searchParams.get('mode') === 'resetPassword';

      const stored = localStorage.getItem('rc_user');
      if (stored && !isResetMode) {
        const parsed = JSON.parse(stored);
        setUser(parsed);
        setView((prev) => {
          if (prev === 'landing' || prev === 'auth') return 'dashboard';
          return prev;
        });
      }
    } catch (err) {
      console.error("Local session restoration error:", err);
    }

    // Listen to Firebase Auth state changes for mobile redirect and auto-restoration
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const isResetMode = searchParams.get('mode') === 'resetPassword';

        if (firebaseUser) {
          const stored = localStorage.getItem('rc_user');
          let shouldUpdateRestore = false;
          let parsedUser: User | null = null;

          if (stored) {
            try {
              parsedUser = JSON.parse(stored);
            } catch {}
            if (!parsedUser || parsedUser.id !== firebaseUser.uid) {
              shouldUpdateRestore = true;
            }
          } else {
            shouldUpdateRestore = true;
          }

          if (shouldUpdateRestore && !isResetMode) {
            const gEmail = firebaseUser.email || '';
            const gName = firebaseUser.displayName || 'Candidate User';
            const uid = firebaseUser.uid;
            const photoURL = firebaseUser.photoURL || '';
            const compositeToken = `firebase:${uid}||${gEmail}||${encodeURIComponent(gName)}`;

            // Sync user profile to the server database
            try {
              await fetch(`${API_BASE_URL}/api/user/profile`, {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${compositeToken}`
                },
                body: JSON.stringify({
                  fullName: gName,
                  email: gEmail
                })
              });
            } catch (err) {
              console.error("Failed to sync custom profile settings on state restoration:", err);
            }

            const restoredUser: User = {
              id: uid,
              email: gEmail,
              fullName: gName,
              token: compositeToken,
              photoURL: photoURL
            };

            setUser(restoredUser);
            localStorage.setItem('rc_user', JSON.stringify(restoredUser));
            setTriggerCount(prev => prev + 1);
            setView((prev) => {
              if (prev === 'landing' || prev === 'auth') return 'dashboard';
              return prev;
            });
          }
        } else {
          // If the Firebase session is null, and the currently logged in session was a Firebase session, clear it.
          const stored = localStorage.getItem('rc_user');
          if (stored) {
            try {
              const parsed = JSON.parse(stored);
              if (parsed && parsed.token && parsed.token.startsWith('firebase:')) {
                setUser(null);
                localStorage.removeItem('rc_user');
                setView('landing');
              }
            } catch {}
          }
        }
      } catch (err) {
        console.error("Firebase Auth state restoration error:", err);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const modeParam = searchParams.get('mode');
      const oobCodeParam = searchParams.get('oobCode');
      const apiKeyParam = searchParams.get('apiKey');

      if (modeParam === 'resetPassword' && oobCodeParam) {
        setResetParams({
          oobCode: oobCodeParam,
          apiKey: apiKeyParam || ''
        });
        setView('auth');
      }
    } catch (err) {
      console.error("Failed to parse reset URL params:", err);
    }
  }, []);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownOpen && dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const [toasts, setToasts] = useState<{ id: string; message: string; type: 'success' | 'info' | 'error' }[]>([]);
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  const handleAuthSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser);
    localStorage.setItem('rc_user', JSON.stringify(authenticatedUser));
    setTriggerCount(prev => prev + 1); // Trigger refresh of dashboard resumes
    setView('dashboard');
    showToast("Signed in successfully!", "success");
    if (authenticatedUser.isNewUser) {
      setShowOnboarding(true);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error("Firebase auth sign out failed:", err);
    }
    setUser(null);
    localStorage.removeItem('rc_user');
    setView('landing');
    showToast("Session reset successfully!", "success");
  };

  const handleUserUpdate = (updatedUser: User) => {
    // Generate an updated composite token containing the updated name!
    const userMail = updatedUser.email.toLowerCase().trim();
    let compositeToken = `${userMail}||${encodeURIComponent(updatedUser.fullName)}`;
    if (user && user.token && user.token.startsWith("firebase:")) {
      const parts = user.token.split("||");
      const uidPart = parts[0];
      compositeToken = `${uidPart}||${userMail}||${encodeURIComponent(updatedUser.fullName)}`;
    }
    const synchronizedUser = {
      ...updatedUser,
      token: compositeToken
    };
    
    setUser(synchronizedUser);
    localStorage.setItem('rc_user', JSON.stringify(synchronizedUser));

    // Also update in user profiles database inside localStorage
    try {
      const stored = localStorage.getItem('rc_user_profiles');
      const profiles = stored ? JSON.parse(stored) : {};
      profiles[userMail] = updatedUser.fullName;
      localStorage.setItem('rc_user_profiles', JSON.stringify(profiles));
    } catch (err) {
      console.error("Failed to update profile map inside rc_user_profiles:", err);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-background text-text-primary antialiased selection:bg-indigo-600 selection:text-white transition-colors duration-200">
      
      {/* Top Standard Global Navigation Rail (Only shown when authenticated, inside dashboard / builder etc.) */}
      {user && view !== 'auth' && (
        <nav className="fixed top-0 left-0 right-0 z-40 bg-card border-b border-border px-3 sm:px-6 py-2 sm:py-3.5 flex justify-between items-center shadow-sm select-none print:hidden transition-colors duration-200">
          <div 
            onClick={() => {
              setSelectedResumeId(null);
              setTriggerCount(prev => prev + 1);
              setView('dashboard');
            }}
            className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group shrink-0"
          >
            <div className="bg-indigo-600 p-1 sm:p-1.5 rounded-lg sm:rounded-xl text-white group-hover:scale-105 transition-transform flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 h-4" />
            </div>
            <span className="font-sans font-extrabold text-text-primary tracking-tight text-xs xs:text-sm sm:text-base whitespace-nowrap">
              ResumeForge <span className="text-indigo-650 dark:text-indigo-400">AI</span>
            </span>
          </div>
  
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              onClick={() => {
                setSelectedResumeId(null);
                setTriggerCount(prev => prev + 1);
                setView('dashboard');
              }}
              className={`text-xs font-semibold flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl cursor-pointer transition-colors min-h-[36px] sm:min-h-0 ${
                view === 'dashboard' 
                  ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 sm:bg-transparent dark:bg-indigo-950/20 sm:dark:bg-transparent' 
                  : 'text-text-secondary hover:text-slate-850 dark:text-text-secondary dark:hover:text-slate-200 hover:bg-background sm:hover:bg-transparent dark:hover:bg-surface sm:dark:hover:bg-transparent'
              }`}
              title="Dashboard"
            >
              <LayoutDashboard className="w-4 h-4 shrink-0" /> <span className="hidden sm:inline">Dashboard</span>
            </button>

            <div className="h-5 w-px bg-border hidden sm:block shrink-0"></div>

            {/* Profile Dropdown Container */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 sm:py-2 rounded-2xl border border-border/80 bg-card hover:bg-surface dark:hover:bg-surface/50 transition-all cursor-pointer select-none"
                id="profile-dropdown-trigger"
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
              >
                {user.photoURL ? (
                  <img 
                    src={user.photoURL} 
                    alt={user.fullName} 
                    className="w-6 h-6 rounded-lg object-cover bg-surface border border-border shrink-0" 
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-bold font-sans text-[10px] flex items-center justify-center border border-indigo-100 dark:border-indigo-900 shrink-0 uppercase">
                    {user.fullName ? user.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2) : 'U'}
                  </div>
                )}
                <span className="text-xs font-bold text-text-primary max-w-[100px] sm:max-w-[140px] truncate hidden sm:inline">
                  {user.fullName}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-text-secondary transition-transform duration-200 shrink-0 ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-24px)] bg-card border border-border shadow-xl rounded-3xl overflow-hidden z-50 py-2 transition-colors duration-200"
                    id="profile-dropdown-menu"
                    role="menu"
                  >
                    {/* Section 1: User Info */}
                    <div className="px-4.5 py-3.5 border-b border-border/60 flex items-center gap-3">
                      {user.photoURL ? (
                        <img 
                          src={user.photoURL} 
                          alt={user.fullName} 
                          className="w-10 h-10 rounded-xl object-cover bg-surface border border-border shrink-0" 
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 font-bold font-sans text-xs flex items-center justify-center border border-indigo-100 dark:border-indigo-900 shrink-0 uppercase">
                          {user.fullName ? user.fullName.split(' ').map((n: string) => n[0]).join('').slice(0, 2) : 'U'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs sm:text-sm font-extrabold text-text-primary truncate" title={user.fullName}>
                          {user.fullName}
                        </p>
                        <p className="text-[10px] sm:text-xs text-text-secondary truncate font-mono" title={user.email}>
                          {user.email}
                        </p>
                      </div>
                    </div>

                    {/* Section 2: Account Settings, Dark Mode */}
                    <div className="p-1.5 space-y-0.5 border-b border-border/60" role="group">
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          setView('profile');
                        }}
                        className="w-full text-left font-semibold text-xs py-2 px-3 rounded-xl flex items-center gap-3 hover:bg-surface dark:hover:bg-surface/50 text-text-primary hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition-colors"
                        role="menuitem"
                      >
                        <Settings className="w-4 h-4 text-text-secondary shrink-0" />
                        <span>Account Settings</span>
                      </button>

                      <div className="w-full py-1.5 px-3 flex items-center justify-between font-semibold text-xs text-text-primary">
                        <div className="flex items-center gap-3">
                          {darkMode ? (
                            <Moon className="w-4 h-4 text-indigo-400 shrink-0" />
                          ) : (
                            <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                          )}
                          <span>Dark Mode</span>
                        </div>
                        <button
                          onClick={() => setDarkMode(!darkMode)}
                          className={`w-9 h-5 rounded-full relative p-0.5 transition-colors cursor-pointer shrink-0 ${
                            darkMode ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                          aria-label="Toggle dark mode"
                        >
                          <span
                            className={`block w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                              darkMode ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {/* Section 3: Logout */}
                    <div className="p-1.5">
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          handleLogout();
                        }}
                        className="w-full text-left font-semibold text-xs py-2 px-3 rounded-xl flex items-center gap-3 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-text-secondary hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer transition-colors"
                        role="menuitem"
                      >
                        <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </nav>
      )}
 
      {/* Main Container workspace with Animated Transition paths */}
      <main className="min-h-screen w-full overflow-x-hidden">
        <AnimatePresence mode="wait">
          {view === 'landing' && (
            <motion.div
              key="landing"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <LandingPage 
                onStart={() => setView('auth')} 
                onLogin={() => setView('auth')} 
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode(!darkMode)}
              />
            </motion.div>
          )}

          {view === 'auth' && (
            <motion.div
              key="auth"
              initial={{ opacity: 1, x: 25 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -25 }}
              transition={{ duration: 0.3 }}
            >
              <Auth 
                onAuthSuccess={handleAuthSuccess} 
                onBack={() => setView('landing')} 
                resetParams={resetParams}
                onClearResetParams={() => setResetParams(null)}
              />
            </motion.div>
          )}

          {view === 'dashboard' && user && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 1, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.3 }}
            >
              <Dashboard 
                user={user} 
                triggerRefresh={triggerCount}
                onSelectResume={(id) => {
                  setSelectedResumeId(id);
                  setView('builder');
                }} 
                onNavigateProfile={() => setView('profile')}
                onLogout={handleLogout}
              />
            </motion.div>
          )}

          {view === 'profile' && user && (
            <motion.div
              key="profile"
              initial={{ opacity: 1, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <Profile 
                user={user} 
                onUpdateUser={handleUserUpdate} 
                onBack={() => setView('dashboard')} 
              />
            </motion.div>
          )}

          {view === 'builder' && user && selectedResumeId && (
            <motion.div
              key="builder"
              initial={{ opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="print:p-0 print:m-0"
            >
              <ResumeBuilder 
                user={user} 
                resumeId={selectedResumeId} 
                onBack={() => {
                  setTriggerCount(prev => prev + 1);
                  setView('dashboard');
                }} 
              />
            </motion.div>
          )}
        </AnimatePresence>

        {showOnboarding && user && (
          <OnboardingModal
            user={user}
            onComplete={() => {
              setShowOnboarding(false);
              const updatedUser = { ...user, isNewUser: false };
              setUser(updatedUser);
              localStorage.setItem('rc_user', JSON.stringify(updatedUser));
            }}
          />
        )}
      </main>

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
