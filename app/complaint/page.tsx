'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Camera, CheckCircle, FileText, Map, Mic, Zap } from 'lucide-react';
import AIChatbot from '@/components/AIChatbot';
import ConversationalComplaintFlow from '@/components/ConversationalComplaintFlow';

type ComplaintType = 'text' | 'voice-image' | 'photo';

export default function ComplaintPage() {
  const [complaintType, setComplaintType] = useState<ComplaintType | null>(null);
  const [trackingId, setTrackingId] = useState('');

  if (trackingId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-green-100">
        <div className="max-w-2xl mx-auto px-4 py-16">
          <div className="rounded-2xl bg-white p-8 text-center shadow-lg">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100"><CheckCircle className="h-8 w-8 text-green-600" /></div>
            <h1 className="text-3xl font-bold text-gray-900">Complaint Submitted Successfully!</h1>
            <p className="mt-3 text-gray-600">Your grievance has been registered. Save this tracking ID to check progress.</p>
            <div className="my-7 rounded-lg bg-gray-50 p-5"><p className="text-sm text-gray-600">Your Tracking ID</p><p className="mt-2 text-2xl font-bold font-mono text-primary-600">{trackingId}</p></div>
            <div className="flex flex-col items-center gap-3"><Link href={`/track/${trackingId}`} className="btn-primary">Track Your Complaint</Link><button onClick={() => { setTrackingId(''); setComplaintType(null); }} className="btn-secondary">Submit Another Complaint</button><Link href="/" className="text-primary-600">← Back to Home</Link></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center px-4 py-6 sm:px-6 lg:px-8">
          <Link href="/" className="mr-4 text-blue-600 hover:text-blue-700"><ArrowLeft className="h-6 w-6" /></Link>
          <h1 className="text-2xl font-bold text-blue-600">File a Complaint</h1>
        </div>
      </header>

      {complaintType ? (
        <ConversationalComplaintFlow complaintType={complaintType} onCancel={() => setComplaintType(null)} onSubmitted={setTrackingId} />
      ) : (
        <main className="max-w-6xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Choose Your Complaint Method</h2>
            <p className="text-xl text-gray-600">Select the most convenient way to file your grievance</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <ComplaintCard icon={<Mic className="h-8 w-8 text-blue-600" />} iconBackground="bg-blue-100" title="Voice & Image Complaint" description="Record your voice, take photos, and let AI analyze your issue automatically. Perfect for users who prefer speaking or have visual evidence." features={['Voice-to-text conversion', 'Photo upload with AI analysis', 'Automatic department routing', 'Location detection', 'Priority assessment']} buttonClass="bg-blue-600 hover:bg-blue-700" buttonText="Start Voice & Image Complaint" onClick={() => setComplaintType('voice-image')} />
            <ComplaintCard icon={<FileText className="h-8 w-8 text-green-600" />} iconBackground="bg-green-100" title="Text Complaint" description="Traditional complaint filing with a clear, guided question-by-question experience." features={['Simple conversation interface', 'AI department suggestion', 'Text-based description', 'Quick and straightforward', 'Works on all devices']} buttonClass="bg-green-600 hover:bg-green-700" buttonText="Start Text Complaint" onClick={() => setComplaintType('text')} />
            <ComplaintCard icon={<Camera className="h-8 w-8 text-purple-600" />} iconBackground="bg-purple-100" title="Photo-Only Complaint" description="Just take a photo of the issue and let AI analyze it. Perfect for visual problems like garbage and infrastructure issues." features={['Photo-based complaint', 'AI image analysis', 'Automatic issue detection', 'Location tagging', 'Instant department routing']} buttonClass="bg-purple-600 hover:bg-purple-700" buttonText="Start Photo Complaint" onClick={() => setComplaintType('photo')} />
          </div>

          <section className="mt-16 bg-white rounded-lg shadow-lg p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Advanced Features</h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Feature icon={<Mic className="h-6 w-6 text-blue-600" />} background="bg-blue-100" title="Voice Input" text="Speak your complaint and get automatic transcription" />
              <Feature icon={<Camera className="h-6 w-6 text-green-600" />} background="bg-green-100" title="Photo Analysis" text="AI analyzes photos to detect issues and suggest departments" />
              <Feature icon={<Map className="h-6 w-6 text-purple-600" />} background="bg-purple-100" title="Smart Routing" text="Automatic department assignment based on content analysis" />
              <Feature icon={<Zap className="h-6 w-6 text-yellow-600" />} background="bg-yellow-100" title="Priority Detection" text="AI determines urgency and priority level automatically" />
            </div>
          </section>
        </main>
      )}
      <AIChatbot />
    </div>
  );
}

function ComplaintCard({ icon, iconBackground, title, description, features, buttonClass, buttonText, onClick }: { icon: React.ReactNode; iconBackground: string; title: string; description: string; features: string[]; buttonClass: string; buttonText: string; onClick: () => void }) {
  return <article className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition-shadow"><div className="text-center"><div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-6 ${iconBackground}`}>{icon}</div><h3 className="text-2xl font-bold text-gray-900 mb-4">{title}</h3><p className="text-gray-600 mb-6">{description}</p><ul className="text-left text-sm text-gray-600 mb-8 space-y-2">{features.map((feature) => <li key={feature}>• {feature}</li>)}</ul><button onClick={onClick} className={`w-full text-white font-medium py-3 px-6 rounded-lg transition-colors ${buttonClass}`}>{buttonText}</button></div></article>;
}

function Feature({ icon, background, title, text }: { icon: React.ReactNode; background: string; title: string; text: string }) {
  return <div className="text-center"><div className={`mx-auto flex items-center justify-center h-12 w-12 rounded-full mb-4 ${background}`}>{icon}</div><h4 className="font-semibold text-gray-900 mb-2">{title}</h4><p className="text-sm text-gray-600">{text}</p></div>;
}
