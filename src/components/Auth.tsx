/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Mail, Lock, User, ArrowRight, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { User as UserType } from '../types';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, sendPasswordResetEmail, verifyPasswordResetCode, confirmPasswordReset } from 'firebase/auth';
import { auth } from '../lib/firebase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

interface AuthProps {
  onAuthSuccess: (user: UserType) => void;
  onBack: () => void;
  resetParams?: { oobCode: string; apiKey: string } | null;
  onClearResetParams?: () => void;
}

export default function Auth({ onAuthSuccess, onBack, resetParams, onClearResetParams }: AuthProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset-password'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Real Firebase Forgot Password states & handler
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  // Password reset States
  const [resetEmail, setResetEmail] = useState('');
  const [resetCodeVerified, setResetCodeVerified] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  useEffect(() => {
    setShowPassword(false);
    setShowNewPassword(false);
    setShowConfirmNewPassword(false);
  }, [mode]);

  useEffect(() => {
    const code = resetParams?.oobCode || new URLSearchParams(window.location.search).get('oobCode');
    if ((mode === 'reset-password' || resetParams) && code && !resetCodeVerified && !resetSuccess) {
      setLoading(true);
      setAuthError(null);
      verifyPasswordResetCode(auth, code)
        .then((emailAddress) => {
          setResetEmail(emailAddress);
          setResetCodeVerified(true);
          setMode('reset-password');
        })
        .catch((err: any) => {
          console.error("Firebase verifyPasswordResetCode failed:", err);
          let errorMsg = "The password reset link is invalid, expired, or has already been used.";
          if (err.code === 'auth/invalid-action-code') {
            errorMsg = "This reset link is invalid or expired. Please request a new password reset link.";
          }
          setAuthError(errorMsg);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [mode, resetParams, resetCodeVerified, resetSuccess]);

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (newPassword.length < 6) {
      setAuthError("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setAuthError("Passwords do not match.");
      return;
    }

    const code = resetParams?.oobCode || new URLSearchParams(window.location.search).get('oobCode');
    if (!code) {
      setAuthError("No verification code found. Please request a new password reset link.");
      return;
    }

    setLoading(true);
    try {
      await confirmPasswordReset(auth, code, newPassword);
      setResetSuccess(true);
      
      try {
        if (window.history && window.history.replaceState) {
          const url = new URL(window.location.href);
          url.searchParams.delete('mode');
          url.searchParams.delete('oobCode');
          url.searchParams.delete('apiKey');
          window.history.replaceState(null, '', url.pathname + url.search);
        }
      } catch (historyErr) {
        console.error("Failed to clean up URL parameters:", historyErr);
      }

      if (onClearResetParams) {
        onClearResetParams();
      }
    } catch (err: any) {
      console.error("Firebase confirmPasswordReset caught error:", err);
      let errorMsg = err.message || "Failed to update password. Please try again.";
      if (err.code === 'auth/weak-password') {
        errorMsg = "Password should be at least 6 characters.";
      } else if (err.code === 'auth/expired-action-code') {
        errorMsg = "The reset link has expired. Please request a new link.";
      } else if (err.code === 'auth/invalid-action-code') {
        errorMsg = "This reset link is invalid. Please request a new link.";
      } else if (err.code === 'auth/user-not-found') {
        errorMsg = "User account associated with this request was not found.";
      }
      setAuthError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setForgotError("Please enter your email address.");
      return;
    }
    setForgotError(null);
    setResendStatus(null);
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setForgotSuccess("Password reset instructions have been sent successfully. Please check your inbox or spam folder.");
    } catch (err: any) {
      console.error("Firebase Password Reset caught error:", err);
      let errorMsg = err.message || "Failed to send password reset email. Please try again.";
      if (err.code === 'auth/invalid-email') {
        errorMsg = "Please enter a valid email address.";
      } else if (err.code === 'auth/user-not-found') {
        errorMsg = "No account found with this email address.";
      }
      setForgotError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendEmail = async () => {
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setForgotError("Please enter your email address.");
      return;
    }
    setForgotError(null);
    setResendStatus(null);
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResendStatus("A new recovery link has been dispatched.");
    } catch (err: any) {
      console.error("Firebase Password Resend caught error:", err);
      setForgotError(err.message || "Failed to resend. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);

    const userMail = email.toLowerCase().trim();
    const rawName = mode === 'signup' ? fullName : '';

    if (mode === 'signup') {
      const trimmedName = rawName.trim();
      const capitalizedName = trimmedName || "Candidate User";

      console.time('Auth:Signup:Total');
      try {
        console.time('Auth:Signup:FirebaseCreateUser');
        const userCredential = await createUserWithEmailAndPassword(auth, userMail, password);
        console.timeEnd('Auth:Signup:FirebaseCreateUser');
        const firebaseUser = userCredential.user;

        // Try updating displayName in Firebase Authentication
        try {
          console.time('Auth:Signup:FirebaseUpdateProfile');
          await updateProfile(firebaseUser, {
            displayName: capitalizedName
          });
          console.timeEnd('Auth:Signup:FirebaseUpdateProfile');
        } catch (profileErr) {
          console.timeEnd('Auth:Signup:FirebaseUpdateProfile');
          console.error("Failed to update user profile displayName in auth:", profileErr);
        }

        const compositeToken = `firebase:${firebaseUser.uid}||${userMail}||${encodeURIComponent(capitalizedName)}`;

        // Persist registered username straight to the backend db on signup so it's permanently stored on the server
        try {
          console.time('Auth:Signup:BackendSyncProfile');
          await fetch(`${API_BASE_URL}/api/user/profile`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${compositeToken}`
            },
            body: JSON.stringify({
              fullName: capitalizedName,
              email: userMail
            })
          });
          console.timeEnd('Auth:Signup:BackendSyncProfile');
        } catch (err) {
          console.timeEnd('Auth:Signup:BackendSyncProfile');
          console.error("Failed to persist custom username on signup:", err);
        }

        console.timeEnd('Auth:Signup:Total');
        onAuthSuccess({
          id: firebaseUser.uid,
          email: userMail,
          fullName: capitalizedName,
          token: compositeToken,
          isNewUser: true
        });
      } catch (err: any) {
        console.timeEnd('Auth:Signup:Total');
        console.error("Email signup caught error:", err);
        let errorMsg = err.message || "An error occurred during signup.";
        if (err.code === 'auth/email-already-in-use') {
          errorMsg = "This email is already in use.";
        } else if (err.code === 'auth/weak-password') {
          errorMsg = "Password should be at least 6 characters.";
        } else if (err.code === 'auth/invalid-email') {
          errorMsg = "Please enter a valid email address.";
        }
        setAuthError(errorMsg);
      } finally {
        setLoading(false);
      }
    } else {
      // mode === 'login'
      console.time('Auth:Login:Total');
      try {
        console.time('Auth:Login:FirebaseSignIn');
        const userCredential = await signInWithEmailAndPassword(auth, userMail, password);
        console.timeEnd('Auth:Login:FirebaseSignIn');
        const firebaseUser = userCredential.user;

        let capitalizedName = firebaseUser.displayName || '';
        
        if (!capitalizedName) {
          try {
            console.time('Auth:Login:BackendResolveProfile');
            const res = await fetch(`${API_BASE_URL}/api/user/profile-by-email?email=${encodeURIComponent(userMail)}`);
            if (res.ok) {
              const data = await res.json();
              if (data.fullName) {
                capitalizedName = data.fullName;
              }
            }
            console.timeEnd('Auth:Login:BackendResolveProfile');
          } catch (err) {
            console.timeEnd('Auth:Login:BackendResolveProfile');
            console.error("Failed to fetch registered username from server:", err);
          }
        }

        if (!capitalizedName) {
          capitalizedName = "Candidate User";
        }

        const compositeToken = `firebase:${firebaseUser.uid}||${userMail}||${encodeURIComponent(capitalizedName)}`;

        console.timeEnd('Auth:Login:Total');
        onAuthSuccess({
          id: firebaseUser.uid,
          email: userMail,
          fullName: capitalizedName,
          token: compositeToken
        });
      } catch (err: any) {
        console.timeEnd('Auth:Login:Total');
        console.error("Email login caught error:", err);
        let errorMsg = err.message || "An error occurred during sign in.";
        if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
          errorMsg = "Incorrect email or password.";
        } else if (err.code === 'auth/invalid-email') {
          errorMsg = "Please enter a valid email address.";
        }
        setAuthError(errorMsg);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="bg-background min-h-screen flex items-center justify-center pt-24 pb-16 px-6 transition-colors duration-200 font-sans">
      <div className="w-full max-w-md">
        
        {/* Navigation Indicator */}
        <button
          onClick={onBack}
          className="hover:text-text-primary text-text-secondary border border-border bg-card px-4 py-2 rounded-2xl flex items-center gap-2 cursor-pointer transition-all text-xs font-semibold shadow-sm mb-6 active:scale-[0.99] mx-auto md:mx-0"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Homepage
        </button>

         <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-card px-8 py-9 rounded-3xl border border-border shadow-sm transition-colors"
        >
          {/* Main branding header */}
          <div className="text-center mb-8">
            <div className="inline-flex bg-indigo-600 text-white p-2.5 rounded-2xl items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-xl font-extrabold text-text-primary tracking-tight">
              {mode === 'login' && 'Sign in to ResumeForge AI'}
              {mode === 'signup' && 'Create candidate profile'}
              {mode === 'forgot' && 'Reset your password'}
              {mode === 'reset-password' && 'Reset Your Password'}
            </h2>
            <p className="text-xs text-text-secondary mt-1 max-w-xs mx-auto">
              {mode === 'login' && 'Resume writing, real-time ATS scoring, and recruiter customization blocks.'}
              {mode === 'signup' && 'Accelerate career milestones with our complete suite of AI-engineered utilities.'}
              {mode === 'forgot' && 'Identify your account using your registered email and receive a secure password reset link.'}
              {mode === 'reset-password' && 'Enter and confirm your new password.'}
            </p>
          </div>

          {/* Display general forgotError if it exists */}
          {mode === 'forgot' && forgotError && (
            <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900 text-rose-700 dark:text-rose-400 p-4 rounded-2xl text-[11px] mb-4">
              {forgotError}
            </div>
          )}

          {/* Display authError if it exists */}
          {mode !== 'forgot' && authError && (
            <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900 text-rose-700 dark:text-rose-400 p-4 rounded-2xl text-[11px] mb-4">
              {authError}
            </div>
          )}

          {mode === 'reset-password' ? (
            resetSuccess ? (
              <div className="space-y-6 py-2">
                <div className="flex flex-col items-center text-center space-y-3">
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 p-4 rounded-full border border-emerald-100 dark:border-emerald-900/60 flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <h3 className="text-xl font-extrabold text-text-primary tracking-tight font-sans">
                    Password Updated Successfully
                  </h3>
                </div>

                <div className="space-y-4 text-center">
                  <p className="text-xs text-text-secondary leading-relaxed font-sans">
                    Your password has been updated. You can now sign in using your new credentials.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setResetSuccess(false);
                    setResetCodeVerified(false);
                    setNewPassword('');
                    setConfirmNewPassword('');
                    setForgotSuccess(null);
                    setForgotEmail('');
                    setResendStatus(null);
                    setAuthError(null);
                    if (onClearResetParams) onClearResetParams();
                    setMode('login');
                  }}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-3 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-md hover:shadow-indigo-500/10 active:scale-[0.99]"
                >
                  Go To Login
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {resetCodeVerified && (
                  <div className="text-center mb-1 bg-indigo-50/20 dark:bg-indigo-950/20 border border-indigo-100/30 dark:border-indigo-900/40 p-3 rounded-xl">
                    <p className="text-xs text-text-secondary">
                      Verifying access for:<br />
                      <span className="font-mono font-semibold text-indigo-650 dark:text-indigo-400 break-all">{resetEmail}</span>
                    </p>
                  </div>
                )}

                {resetCodeVerified && (
                  <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide">New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-3 w-4 h-4 text-text-secondary" />
                        <input
                          type={showNewPassword ? "text" : "password"}
                          required
                          placeholder="••••••••"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 pl-10 pr-10 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 focus:outline-none transition-colors"
                          aria-label={showNewPassword ? "Hide password" : "Show password"}
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide">Confirm New Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-3 w-4 h-4 text-text-secondary" />
                        <input
                          type={showConfirmNewPassword ? "text" : "password"}
                          required
                          placeholder="••••••••"
                          value={confirmNewPassword}
                          onChange={(e) => setConfirmNewPassword(e.target.value)}
                          className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 pl-10 pr-10 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 focus:outline-none transition-colors"
                          aria-label={showConfirmNewPassword ? "Hide password" : "Show password"}
                        >
                          {showConfirmNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Premium Security info card */}
                    <div className="bg-background dark:bg-slate-900/40 border border-border rounded-2xl p-4 text-center">
                      <p className="text-[11px] text-text-secondary leading-relaxed font-sans">
                        Keep your account secure.<br />Choose a strong password you do not use elsewhere.
                      </p>
                    </div>

                    <div className="pt-2 space-y-2.5">
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs py-3 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-md active:scale-[0.99]"
                      >
                        {loading ? 'Updating Password...' : 'Reset Password'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setResetCodeVerified(false);
                          setNewPassword('');
                          setConfirmNewPassword('');
                          setForgotEmail('');
                          setForgotSuccess(null);
                          setResendStatus(null);
                          setAuthError(null);
                          if (onClearResetParams) onClearResetParams();
                          setMode('login');
                        }}
                        className="w-full bg-background hover:bg-surface border border-border text-text-primary font-semibold text-xs py-3 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-sm active:scale-[0.99]"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                      </button>
                    </div>
                  </form>
                )}

                {!resetCodeVerified && (
                  <div className="space-y-4 py-4 text-center">
                    <p className="text-xs text-text-secondary font-sans font-medium">
                      {loading ? 'Verifying security link...' : 'The reset link is invalid or expired.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setResetCodeVerified(false);
                        setNewPassword('');
                        setConfirmNewPassword('');
                        setForgotEmail('');
                        setForgotSuccess(null);
                        setResendStatus(null);
                        setAuthError(null);
                        if (onClearResetParams) onClearResetParams();
                        setMode('login');
                      }}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-3 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-md mt-4"
                    >
                      Back to Sign In
                    </button>
                  </div>
                )}
              </div>
            )
          ) : mode === 'forgot' && forgotSuccess ? (
            <div className="space-y-6 py-2">
              {/* Premium Email/Mail Icon Header */}
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="relative">
                  <div className="bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 p-4 rounded-full border border-indigo-100 dark:border-indigo-900/60 flex items-center justify-center">
                    <Mail className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
                  </div>
                </div>
                
                <h3 className="text-xl font-extrabold text-text-primary tracking-tight font-sans">
                  Check Your Email
                </h3>
              </div>

              {/* Success Message Card */}
              <div className="space-y-4">
                <p className="text-xs text-text-secondary leading-relaxed text-center font-sans">
                  We've sent a secure password reset link to:
                </p>
                <div className="text-center">
                  <div className="inline-block bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/40 text-indigo-700 dark:text-indigo-400 font-mono text-xs px-3.5 py-2 rounded-xl font-semibold break-all select-all">
                    {forgotEmail.trim().toLowerCase()}
                  </div>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed text-center font-sans">
                  Open the email and follow the instructions to create a new password.
                </p>
              </div>

              {/* Didn't receive the email section */}
              <div className="border-t border-border pt-4 text-center">
                <h4 className="text-[11px] font-bold text-text-primary uppercase tracking-wider font-mono">
                  Didn't receive the email?
                </h4>
                <p className="text-[11px] text-text-secondary leading-relaxed mt-1.5 max-w-xs mx-auto font-sans">
                  Please check your Inbox, Promotions, Updates, or Spam folder. Delivery may take a few minutes.
                </p>
              </div>

              {/* Inline Success or Error Messaging for Resends */}
              {resendStatus && (
                <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 text-emerald-700 dark:text-emerald-400 p-3.5 rounded-xl text-center text-[10px] uppercase font-mono font-bold animate-fade-in">
                  ✓ {resendStatus}
                </div>
              )}
              {forgotError && (
                <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900 text-rose-700 dark:text-rose-400 p-3.5 rounded-xl text-center text-[10px] uppercase font-mono font-bold">
                  ⚠ {forgotError}
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleResendEmail}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs py-3 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-md active:scale-[0.99]"
                >
                  {loading ? 'Resending Link...' : 'Resend Email'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setForgotSuccess(null);
                    setResendStatus(null);
                    setForgotError(null);
                    setMode('login');
                    setForgotEmail('');
                  }}
                  className="w-full bg-background hover:bg-surface border border-border text-text-primary font-semibold text-xs py-3 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-sm active:scale-[0.99]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
                </button>
              </div>
            </div>
          ) : mode === 'forgot' ? (
            <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-text-secondary" />
                  <input
                    type="email"
                    required
                    placeholder="jane@example.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 pl-10 pr-4 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs py-3 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-md mt-6"
              >
                {loading ? 'Sending Link...' : 'Send Reset Link'}
                {!loading && <ArrowRight className="w-3.5 h-3.5" />}
              </button>
            </form>
          ) : (
            // Default Login / Signup form
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Show Full Name field only in signup mode */}
              {mode === 'signup' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3 w-4 h-4 text-text-secondary" />
                    <input
                      type="text"
                      required
                      placeholder="Jane Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 pl-10 pr-4 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 w-4 h-4 text-text-secondary" />
                  <input
                    type="email"
                    required
                    placeholder="jane@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 pl-10 pr-4 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-text-secondary font-mono uppercase tracking-wide">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setForgotError(null);
                        setForgotSuccess(null);
                        setForgotEmail('');
                      }}
                      className="text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer font-semibold"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 w-4 h-4 text-text-secondary" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-background border border-border focus:border-indigo-500 rounded-2xl py-2.5 pl-10 pr-10 text-xs font-sans focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all text-text-primary font-medium placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary p-1 focus:outline-none transition-colors"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold text-xs py-3 rounded-2xl cursor-pointer transition-all hover:scale-[1.01] flex items-center justify-center gap-2 shadow-md mt-6"
              >
                {loading 
                  ? 'Initializing workspace...' 
                  : mode === 'login' 
                    ? 'Sign In' 
                    : 'Sign Up'}
                {!loading && <ArrowRight className="w-3.5 h-3.5" />}
              </button>

            </form>
          )}

          {/* Form switch trigger */}
          {mode !== 'reset-password' && (
            <div className="mt-6 border-t border-border pt-4 text-center">
              {mode === 'forgot' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setForgotError(null);
                    setForgotSuccess(null);
                    setAuthError(null);
                    setForgotEmail('');
                    setResendStatus(null);
                  }}
                  className="text-xs text-indigo-650 dark:text-indigo-400 hover:underline cursor-pointer font-medium"
                >
                  Back to Sign In
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'login' ? 'signup' : 'login');
                    setEmail('');
                    setPassword('');
                    setFullName('');
                    setForgotError(null);
                    setForgotSuccess(null);
                    setAuthError(null);
                    setForgotEmail('');
                    setResendStatus(null);
                  }}
                  className="text-xs text-indigo-650 dark:text-indigo-400 hover:underline cursor-pointer font-medium"
                >
                  {mode === 'login' 
                    ? "Don't have an account? Sign up" 
                    : "Already have an account? Sign in"}
                </button>
              )}
            </div>
          )}

        </motion.div>

      </div>
    </div>
  );
}
