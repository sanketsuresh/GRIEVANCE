'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { formatDate, getStatusBadge } from '../../../lib/utils';



interface Complaint {
  _id: string;
  trackingId: string;
  name: string;
  email: string;
  department: string;
  category: string;
  description: string;
  complaintType?: string;
  address?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  status: string;
  sentiment?: string;
  priorityLevel?: string;
  priorityScore?: number;
  expectedSla?: string;
  keywords?: string[];
  dateFiled: string;
  reply?: string;
  adminReply?: string;
  updatedAt: string;
}

export default function TrackComplaintPage({ params }: { params: { trackingId: string } }) {
  // This is required for static export
  if (!params.trackingId) {
    return <div>Invalid tracking ID</div>;
  }
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchComplaint = async () => {
      try {
        const response = await fetch(`/api/complaints/track?trackingId=${params.trackingId}`);
        const data = await response.json();

        if (response.ok) {
          setComplaint(data.complaint);
        } else {
          setError(data.error || 'Failed to fetch complaint');
        }
      } catch (err) {
        setError('Network error. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchComplaint();
  }, [params.trackingId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading complaint details...</p>
        </div>
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-danger-50 to-red-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="card text-center">
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-danger-100 mb-6">
              <svg className="h-8 w-8 text-danger-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              Complaint Not Found
            </h1>
            <p className="text-lg text-gray-600 mb-6">
              {error || 'The complaint with this tracking ID could not be found.'}
            </p>
            <div className="space-y-4">
              <Link href="/" className="btn-primary inline-block">
                Back to Home
              </Link>
              <br />
              <Link href="/complaint" className="btn-secondary inline-block">
                File New Complaint
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Link href="/" className="text-primary-600 hover:text-primary-700">
                <svg className="h-6 w-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </Link>
              <h1 className="text-2xl font-bold text-primary-600">
                Complaint Tracking
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <motion.main
        className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="card">
          {/* Tracking ID Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Complaint Details
            </h2>
            <div className="bg-gray-50 rounded-lg p-4 inline-block">
              <p className="text-sm text-gray-600 mb-1">Tracking ID:</p>
              <p className="text-xl font-mono font-bold text-primary-600">
                {complaint.trackingId}
              </p>
            </div>
          </div>

          {/* Status Badge */}
          <div className="text-center mb-8">
            <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-medium border ${getStatusBadge(complaint.status)}`}>
              Status: {complaint.status}
            </span>
          </div>

          {/* Complaint Details */}
          <div className="grid md:grid-cols-2 gap-6 mb-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Complainant Information</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600">Name</label>
                  <p className="text-gray-900">{complaint.name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Email</label>
                  <p className="text-gray-900">{complaint.email}</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Complaint Information</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-600">Department</label>
                  <p className="text-gray-900">{complaint.department}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Category</label>
                  <p className="text-gray-900">{complaint.category}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Complaint Type</label>
                  <p className="text-gray-900 capitalize">{(complaint.complaintType || 'text').replace('-', ' ')}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Date Filed</label>
                  <p className="text-gray-900">{formatDate(new Date(complaint.dateFiled))}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-600">Last Updated</label>
                  <p className="text-gray-900">{formatDate(new Date(complaint.updatedAt))}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Location</h3>
            <div className="grid gap-4 rounded-lg bg-gray-50 p-4 md:grid-cols-2">
              <div><label className="block text-sm font-medium text-gray-600">Issue Address</label><p className="text-gray-900">{complaint.address || complaint.location || 'Not provided'}</p></div>
              <div><label className="block text-sm font-medium text-gray-600">Coordinates</label><p className="text-gray-900">{complaint.latitude !== undefined && complaint.longitude !== undefined ? `${complaint.latitude.toFixed(6)}, ${complaint.longitude.toFixed(6)}` : 'Not provided'}</p></div>
            </div>
          </div>

          {/* Description */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Description</h3>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-gray-900 whitespace-pre-wrap">{complaint.description}</p>
            </div>
          </div>

          <section className="mb-8" aria-label="Complaint status timeline">
            <h3 className="mb-5 text-lg font-semibold text-gray-900">Status Timeline</h3>
            <ol className="grid gap-4 sm:grid-cols-4">
              {[
                { label: 'Submitted', detail: formatDate(new Date(complaint.dateFiled)), reached: true },
                { label: 'AI Routed to Department', detail: complaint.department || 'General Civic Services', reached: true },
                {
                  label: 'In Progress',
                  detail: complaint.status === 'In Progress' || complaint.status === 'Resolved'
                    ? `Current status: ${complaint.status}`
                    : 'Awaiting department action',
                  reached: ['In Progress', 'Resolved'].includes(complaint.status),
                },
                {
                  label: 'Resolved',
                  detail: complaint.status === 'Resolved' ? 'This complaint has been resolved.' : 'Resolution is pending.',
                  reached: complaint.status === 'Resolved',
                },
              ].map((step, index) => (
                <motion.li
                  key={step.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: index * 0.08 }}
                  className="relative rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="flex items-center gap-2">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${step.reached ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300'}`}>
                      {step.reached ? <Check className="h-4 w-4" aria-hidden="true" /> : index + 1}
                    </span>
                    <span className={`text-sm font-semibold ${step.reached ? 'text-gray-900' : 'text-gray-500'}`}>{step.label}</span>
                  </div>
                  <p className="mt-3 text-xs text-gray-600">{step.detail}</p>
                </motion.li>
              ))}
            </ol>
          </section>

          <section className="mb-8 rounded-xl border border-gray-200 p-5 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900">AI Assessment</h3>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-gray-500">Priority</dt><dd className="font-medium text-gray-900">{complaint.priorityLevel || 'Not available'}{complaint.priorityScore ? ` · ${complaint.priorityScore}/100` : ''}</dd></div>
              <div><dt className="text-gray-500">Sentiment</dt><dd className="font-medium text-gray-900">{complaint.sentiment || 'Not available'}</dd></div>
              <div><dt className="text-gray-500">Expected SLA</dt><dd className="font-medium text-gray-900">{complaint.expectedSla || 'Not available'}</dd></div>
              {complaint.keywords?.length ? <div className="sm:col-span-2"><dt className="text-gray-500">Keywords</dt><dd className="font-medium text-gray-900">{complaint.keywords.join(', ')}</dd></div> : null}
            </dl>
          </section>

          {/* Admin Reply */}
          {complaint.adminReply && (
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Official Reply</h3>
              <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
                <p className="text-gray-900 whitespace-pre-wrap">{complaint.adminReply}</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
            <Link href="/" className="btn-secondary text-center">
              Back to Home
            </Link>
            <Link href="/complaint" className="btn-primary text-center">
              File New Complaint
            </Link>
          </div>
        </div>
      </motion.main>
    </div>
  );
}
