'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Camera, Check, CheckCircle, Copy, FileText, Loader2, Map, Mic, Zap } from 'lucide-react';

import AIChatbot from '../../components/AIChatbot';
import ConversationalComplaintFlow, { ComplaintAnalysis } from '../../components/ConversationalComplaintFlow';

type ComplaintType = 'text' | 'voice' | 'photo';

export default function ComplaintPage() {
  const [complaintType, setComplaintType] = useState<ComplaintType | null>(null);
  const [trackingId, setTrackingId] = useState('');
  const [analysis, setAnalysis] = useState<ComplaintAnalysis | null>(null);
  const [copied, setCopied] = useState(false);
  const [previewText, setPreviewText] = useState('');
  const [preview, setPreview] = useState<ComplaintAnalysis | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [copyError, setCopyError] = useState('');

  const analyzePreview = async () => {
    if (!previewText.trim()) {
      setPreviewError('Describe the civic issue to preview its routing.');
      return;
    }

    setPreviewLoading(true);
    setPreviewError('');
    try {
      const response = await fetch('/api/analyze-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: previewText }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to analyze this issue.');
      setPreview(data.analysis);
    } catch (error) {
      setPreviewError(error instanceof Error ? error.message : 'Unable to analyze this issue.');
    } finally {
      setPreviewLoading(false);
    }
  };

  if (trackingId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-emerald-100 dark:from-gray-950 dark:via-gray-950 dark:to-emerald-950">
        <div className="max-w-2xl mx-auto px-4 py-16">
          <motion.div
            className="rounded-2xl border border-white/70 bg-white p-8 text-center shadow-2xl shadow-emerald-900/10 dark:border-gray-800 dark:bg-gray-900"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
          >
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100"><CheckCircle className="h-8 w-8 text-green-600" /></div>
            <h1 className="text-3xl font-bold text-gray-900">Complaint Submitted Successfully!</h1>
            <p className="mt-3 text-gray-600">Your grievance has been registered. Save this tracking ID to check progress.</p>
            <div className="my-7 rounded-lg bg-gray-50 p-5 dark:bg-gray-800">
              <p className="text-sm text-gray-600">Your Tracking ID</p>
              <p className="mt-2 text-2xl font-bold font-mono text-primary-600">{trackingId}</p>
              <button
                type="button"
                onClick={async () => {
                  setCopyError('');
                  try {
                    await navigator.clipboard.writeText(trackingId);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  } catch {
                    setCopyError('Could not access the clipboard. Please copy the ID manually.');
                  }
                }}
                className="mt-3 inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy Tracking ID'}
              </button>
              {copyError && <p role="status" className="mt-2 text-xs text-red-700">{copyError}</p>}
            </div>
            {analysis && (
              <section className="mb-7 rounded-xl border border-blue-100 bg-blue-50 p-5 text-left dark:border-gray-700 dark:bg-gray-800" aria-label="Complaint AI analysis">
                <h2 className="font-semibold text-blue-900 dark:text-blue-200">Submission receipt · AI routing</h2>
                <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                  <div><dt className="text-gray-600">Department</dt><dd className="font-semibold text-gray-900">{analysis.department}</dd></div>
                  <div><dt className="text-gray-600">Category</dt><dd className="font-medium text-gray-900">{analysis.category}</dd></div>
                  <div><dt className="text-gray-600">Sentiment</dt><dd className="font-medium text-gray-900">{analysis.sentiment}</dd></div>
                  <div><dt className="text-gray-600">Priority</dt><dd><span className="mt-1 inline-flex rounded-full bg-red-100 px-2.5 py-1 font-semibold text-red-800">{analysis.priority} · {analysis.priorityScore}/100</span></dd></div>
                  <div className="col-span-2"><dt className="text-gray-600">Expected SLA</dt><dd className="font-semibold text-gray-900">{analysis.expectedSla}</dd></div>
                </dl>
                <div className="mt-3">
                  <p className="text-sm text-gray-600">Keywords</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {analysis.keywords.map((keyword, index) => (
                      <span key={`${keyword}-${index}`} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-blue-800 dark:bg-gray-700 dark:text-blue-100">{keyword}</span>
                    ))}
                  </div>
                </div>
              </section>
            )}
            <div className="flex flex-col items-center gap-3">
              <Link href={`/track/${encodeURIComponent(trackingId)}`} className="btn-primary">Track My Complaint</Link>
              <button
                type="button"
                onClick={() => {
                  setTrackingId('');
                  setComplaintType(null);
                  setAnalysis(null);
                  setPreview(null);
                  setPreviewText('');
                }}
                className="btn-secondary"
              >
                File Another Complaint
              </button>
            </div>
          </motion.div>
          </div>
        </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-100 dark:from-gray-950 dark:via-gray-950 dark:to-indigo-950">
      {complaintType ? (
        <motion.div
          initial={{ opacity: 0, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35 }}
        >
          <ConversationalComplaintFlow
            complaintType={complaintType}
            onCancel={() => setComplaintType(null)}
            onSubmitted={(id, result) => {
              setAnalysis(result);
              setTrackingId(id);
            }}
          />
        </motion.div>
      ) : (
        <motion.main
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mb-12 text-center">
            <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-100 px-4 py-2 text-sm font-semibold text-primary-700 dark:bg-primary-900/40 dark:text-primary-300"><Zap className="h-4 w-4" />Simple, guided filing</span>
            <h2 className="mb-4 text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">Choose Your Complaint Method</h2>
            <p className="text-xl text-gray-600">Select the most convenient way to file your grievance</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <ComplaintCard icon={<Mic className="h-8 w-8 text-blue-600" />} iconBackground="bg-blue-100" title="Voice Complaint" description="Record your complaint and let AI turn it into a clear, structured grievance. Perfect for users who prefer speaking." features={['Voice-to-text conversion', 'AI department routing', 'Automatic category detection', 'Location detection', 'Priority assessment']} buttonClass="bg-blue-600 hover:bg-blue-700" buttonText="Start Voice Complaint" onClick={() => setComplaintType('voice')} />
            <ComplaintCard icon={<FileText className="h-8 w-8 text-green-600" />} iconBackground="bg-green-100" title="Text Complaint" description="Traditional complaint filing with a clear, guided question-by-question experience." features={['Simple conversation interface', 'AI department suggestion', 'Text-based description', 'Quick and straightforward', 'Works on all devices']} buttonClass="bg-green-600 hover:bg-green-700" buttonText="Start Text Complaint" onClick={() => setComplaintType('text')} />
            <ComplaintCard icon={<Camera className="h-8 w-8 text-purple-600" />} iconBackground="bg-purple-100" title="Photo-Only Complaint" description="Just take a photo of the issue and let AI analyze it. Perfect for visual problems like garbage and infrastructure issues." features={['Photo-based complaint', 'AI image analysis', 'Automatic issue detection', 'Location tagging', 'Instant department routing']} buttonClass="bg-purple-600 hover:bg-purple-700" buttonText="Start Photo Complaint" onClick={() => setComplaintType('photo')} />
          </div>

          <motion.section
            className="mx-auto mt-12 max-w-5xl rounded-2xl border border-blue-100 bg-white p-6 shadow-lg shadow-blue-900/5 dark:border-gray-700 dark:bg-gray-900 sm:p-8"
            whileHover={{ y: -3 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">Live AI Preview</h3>
                <p className="mt-1 text-sm text-gray-600">Preview department routing, priority, and response time before filing.</p>
              </div>
              <button type="button" onClick={analyzePreview} disabled={previewLoading} className="btn-primary inline-flex shrink-0 items-center justify-center gap-2 disabled:opacity-60">
                {previewLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                {previewLoading ? 'Analyzing…' : 'Preview AI analysis'}
              </button>
            </div>
            <label htmlFor="live-ai-description" className="sr-only">Describe your issue for AI preview</label>
            <textarea id="live-ai-description" rows={3} value={previewText} onChange={(event) => { setPreviewText(event.target.value); setPreview(null); }} className="form-input mt-5" placeholder="For example: water supply has been interrupted in our street for two days." />
            {previewError && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{previewError}</p>}
            {preview && (
              <motion.div
                className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-gray-800"
                aria-live="polite"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
              >
                <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div><dt className="text-gray-500">Department</dt><dd className="font-semibold text-gray-900">{preview.department}</dd></div>
                  <div><dt className="text-gray-500">Category</dt><dd className="font-semibold text-gray-900">{preview.category}</dd></div>
                  <div><dt className="text-gray-500">Sentiment</dt><dd className="font-semibold text-gray-900">{preview.sentiment}</dd></div>
                  <div><dt className="text-gray-500">Priority</dt><dd className="font-semibold text-gray-900">{preview.priority} · {preview.priorityScore}/100</dd></div>
                  <div><dt className="text-gray-500">Expected SLA</dt><dd className="font-semibold text-gray-900">{preview.expectedSla}</dd></div>
                  <div><dt className="text-gray-500">Keywords</dt><dd className="font-semibold text-gray-900">{preview.keywords.join(', ')}</dd></div>
                </dl>
              </motion.div>
            )}
          </motion.section>

          <motion.section
            className="mt-16 rounded-2xl border border-gray-100 bg-white p-8 shadow-lg dark:border-gray-800 dark:bg-gray-900"
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Advanced Features</h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Feature icon={<Mic className="h-6 w-6 text-blue-600" />} background="bg-blue-100" title="Voice Input" text="Speak your complaint and get automatic transcription" />
              <Feature icon={<Camera className="h-6 w-6 text-green-600" />} background="bg-green-100" title="Photo Analysis" text="AI analyzes photos to detect issues and suggest departments" />
              <Feature icon={<Map className="h-6 w-6 text-purple-600" />} background="bg-purple-100" title="Smart Routing" text="Automatic department assignment based on content analysis" />
              <Feature icon={<Zap className="h-6 w-6 text-yellow-600" />} background="bg-yellow-100" title="Priority Detection" text="AI determines urgency and priority level automatically" />
            </div>
          </motion.section>
        </motion.main>
      )}
      <AIChatbot />
    </div>
  );
}

function ComplaintCard({ icon, iconBackground, title, description, features, buttonClass, buttonText, onClick }: { icon: React.ReactNode; iconBackground: string; title: string; description: string; features: string[]; buttonClass: string; buttonText: string; onClick: () => void }) {
  return (
    <motion.article
      className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-8 shadow-lg transition-shadow dark:border-gray-800 dark:bg-gray-900"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={{ y: -7, scale: 1.015 }}
      whileTap={{ scale: 0.99 }}
      transition={{ duration: 0.35 }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-primary-100/70 blur-2xl transition-transform duration-500 group-hover:scale-150 dark:bg-primary-900/30" />
      <div className="relative text-center">
        <div className={`mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl transition-transform duration-300 group-hover:rotate-3 group-hover:scale-110 ${iconBackground}`}>{icon}</div>
        <h3 className="mb-4 text-2xl font-bold text-gray-900 dark:text-gray-100">{title}</h3>
        <p className="mb-6 text-gray-600 dark:text-gray-300">{description}</p>
        <ul className="mb-8 space-y-2 text-left text-sm text-gray-600 dark:text-gray-300">{features.map((feature) => <li key={feature} className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />{feature}</li>)}</ul>
        <button type="button" onClick={onClick} className={`w-full rounded-lg px-6 py-3 font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.98] ${buttonClass}`}>{buttonText}</button>
      </div>
    </motion.article>
  );
}

function Feature({ icon, background, title, text }: { icon: React.ReactNode; background: string; title: string; text: string }) {
  return <motion.div whileHover={{ y: -4 }} className="rounded-2xl p-4 text-center transition-colors hover:bg-gray-50 dark:hover:bg-gray-800"><div className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 hover:scale-110 ${background}`}>{icon}</div><h4 className="mb-2 font-semibold text-gray-900 dark:text-gray-100">{title}</h4><p className="text-sm text-gray-600 dark:text-gray-300">{text}</p></motion.div>;
}
