'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import AIChatbot from '@/components/AIChatbot';

export default function HomePage() {
  const [trackingId, setTrackingId] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const router = useRouter();

  const handleTrackComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    const id = trackingId.trim();
    if (id && !isTracking) {
      setIsTracking(true);
      router.push(`/track/${encodeURIComponent(id)}`);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-primary-50 via-white to-blue-100 animate-gradient dark:from-gray-950 dark:via-gray-950 dark:to-blue-950">
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-24 h-72 w-72 rounded-full bg-primary-300/20 blur-3xl animate-float" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-96 h-80 w-80 rounded-full bg-cyan-300/20 blur-3xl animate-float [animation-delay:1.5s]" />
      {/* Hero Section */}
      <main className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <motion.div
          className="mb-16 text-center"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
        >
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-primary-200 bg-white/80 px-4 py-2 text-sm font-semibold text-primary-700 shadow-sm backdrop-blur dark:border-primary-800 dark:bg-gray-900/80 dark:text-primary-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            A clearer path to civic action
          </div>
          <h1 className="mb-5 text-4xl font-extrabold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl dark:text-white">
            Your voice can make
            <span className="block bg-gradient-to-r from-primary-600 via-blue-600 to-cyan-500 bg-clip-text text-transparent">a difference.</span>
          </h1>
          <p className="mx-auto max-w-3xl text-lg leading-8 text-gray-600 sm:text-xl dark:text-gray-300">
            We are here to help resolve your concerns. Submit your complaint and track its progress through our transparent grievance redressal system.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-gray-600 sm:text-sm dark:text-gray-300">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-2 shadow-sm dark:bg-gray-900/80"><ShieldCheck className="h-4 w-4 text-emerald-500" /> Secure submission</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-2 shadow-sm dark:bg-gray-900/80"><Sparkles className="h-4 w-4 text-amber-500" /> AI-assisted routing</span>
          </div>
        </motion.div>

        {/* Action Cards */}
        <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-2 md:gap-8">
          {/* File Complaint Card */}
          <motion.div
            className="card group relative overflow-hidden border-primary-100/80 p-8 dark:border-gray-800"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            whileHover={{ y: -7, scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div aria-hidden="true" className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary-200/30 blur-2xl transition-transform duration-500 group-hover:scale-150" />
            <div className="text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-700 shadow-inner transition-transform duration-300 group-hover:rotate-3 group-hover:scale-110 dark:bg-primary-900/50 dark:text-primary-300">
                <svg className="h-8 w-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-gray-100">
                File a New Complaint
              </h3>
              <p className="mb-6 text-gray-600 dark:text-gray-300">
                Submit your grievance with all necessary details. We'll assign a tracking ID for easy follow-up.
              </p>
              <Link href="/complaint" className="btn-primary group/link inline-flex items-center gap-2">
                File Complaint <ArrowRight className="h-4 w-4 transition-transform group-hover/link:translate-x-1" />
              </Link>
            </div>
          </motion.div>

          {/* Track Complaint Card */}
          <motion.div
            className="card group relative overflow-hidden border-emerald-100/80 p-8 dark:border-gray-800"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.27 }}
            whileHover={{ y: -7, scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
          >
            <div aria-hidden="true" className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-emerald-200/30 blur-2xl transition-transform duration-500 group-hover:scale-150" />
            <div className="text-center">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-success-100 text-success-700 shadow-inner transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110 dark:bg-emerald-900/40 dark:text-emerald-300">
                <svg className="h-8 w-8 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-gray-100">
                Track Your Complaint
              </h3>
              <p className="mb-6 text-gray-600 dark:text-gray-300">
                Check the status of your submitted complaint using your unique tracking ID.
              </p>
              <form onSubmit={handleTrackComplaint} className="space-y-4">
                <input
                  type="text"
                  placeholder="Enter Tracking ID"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  className="form-input text-center"
                  required
                />
                <button type="submit" disabled={isTracking} className="btn-success w-full disabled:cursor-not-allowed disabled:opacity-60">
                  {isTracking ? 'Opening tracking…' : 'Track Complaint'}
                </button>
              </form>
            </div>
          </motion.div>
        </div>

        {/* Features Section */}
        <motion.section
          className="mt-20"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
        >
          <h2 className="mb-12 text-center text-3xl font-bold tracking-tight text-gray-900 dark:text-white">
            Why Choose Our Portal?
          </h2>
          <div className="grid md:grid-cols-3 gap-8">
            <motion.div whileHover={{ y: -5 }} className="rounded-2xl p-5 text-center transition-colors hover:bg-white/70 dark:hover:bg-gray-900/70">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-primary-100 mb-4">
                <svg className="h-6 w-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Fast Processing</h3>
              <p className="text-gray-600">Quick response and resolution of your grievances</p>
            </motion.div>
            <motion.div whileHover={{ y: -5 }} className="rounded-2xl p-5 text-center transition-colors hover:bg-white/70 dark:hover:bg-gray-900/70">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-success-100 mb-4">
                <svg className="h-6 w-6 text-success-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Transparent Tracking</h3>
              <p className="text-gray-600">Real-time updates on your complaint status</p>
            </motion.div>
            <motion.div whileHover={{ y: -5 }} className="rounded-2xl p-5 text-center transition-colors hover:bg-white/70 dark:hover:bg-gray-900/70">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-warning-100 mb-4">
                <svg className="h-6 w-6 text-warning-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Expert Support</h3>
              <p className="text-gray-600">Dedicated team to handle your concerns</p>
            </motion.div>
          </div>
        </motion.section>
      </main>

      <AIChatbot />
    </div>
  );
}


