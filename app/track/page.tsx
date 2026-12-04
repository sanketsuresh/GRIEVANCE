'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

export default function TrackComplaintPage() {
  const [trackingId, setTrackingId] = useState('');
  const router = useRouter();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = trackingId.trim();
    if (id) router.push(`/track/${encodeURIComponent(id)}`);
  };

  return (
    <motion.main
      className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-primary-50 via-white to-blue-100 px-4 py-12 dark:from-gray-950 dark:via-gray-950 dark:to-blue-950"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-primary-300/20 blur-3xl animate-float" />
      <motion.section
        className="card relative w-full max-w-xl border-white/80 shadow-2xl shadow-primary-900/10 dark:border-gray-800"
        initial={{ opacity: 0, y: 22, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, delay: 0.08 }}
        whileHover={{ y: -3 }}
      >
        <Link href="/" className="text-sm font-medium text-primary-600 hover:text-primary-700">
          ← Back to Home
        </Link>
        <h1 className="mt-6 text-3xl font-bold text-gray-900">Track Your Complaint</h1>
        <p className="mt-2 text-gray-600">Enter the tracking ID you received when submitting your grievance.</p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label htmlFor="tracking-id" className="block text-sm font-medium text-gray-700">
            Tracking ID
          </label>
          <input
            id="tracking-id"
            type="text"
            autoComplete="off"
            required
            value={trackingId}
            onChange={(event) => setTrackingId(event.target.value)}
            placeholder="GRV-2026-1234"
            className="form-input"
          />
          <button type="submit" className="btn-primary w-full">Check Status</button>
        </form>
      </motion.section>
    </motion.main>
  );
}
