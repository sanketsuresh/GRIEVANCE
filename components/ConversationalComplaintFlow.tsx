'use client';

import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Send,
  Upload,
} from 'lucide-react';

type ComplaintType = 'text' | 'voice' | 'photo';

type Location = {
  latitude?: number;
  longitude?: number;
  address?: string;
};

export interface ComplaintAnalysis {
  department: string;
  category: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative' | 'Urgent';
  keywords: string[];
  priorityScore: number;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  expectedSla: string;
}

interface Props {
  complaintType: ComplaintType;
  onCancel: () => void;
  onSubmitted: (trackingId: string, analysis: ComplaintAnalysis) => void;
}

const typeLabels: Record<ComplaintType, string> = {
  text: 'Text Complaint Form',
  voice: 'Voice Complaint Form',
  photo: 'Photo Complaint Form',
};

export default function ConversationalComplaintFlow({
  complaintType,
  onCancel,
  onSubmitted,
}: Props) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    description: '',
    department: 'Other',
    category: 'Other',
    image: '',
    audio: '',
    transcription: '',
    location: {} as Location,
  });

  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const analysisInFlightRef = useRef(false);
  const lastAnalyzedDescriptionRef = useRef('');
  const submissionInFlightRef = useRef(false);

  const update = (
    key:
      | 'name'
      | 'email'
      | 'phone'
      | 'address'
      | 'description'
      | 'department'
      | 'category',
    value: string
  ) => {
    if (key === 'description') {
      lastAnalyzedDescriptionRef.current = '';
      setForm((previous) => ({
        ...previous,
        description: value,
        department: 'Other',
        category: 'Other',
      }));
      return;
    }

    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const asDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = () => resolve(String(reader.result));
      reader.onerror = reject;

      reader.readAsDataURL(blob);
    });

  /*
   * Get current GPS location and convert it into
   * a readable address using reverse geocoding.
   */
  const useLocation = () => {
    setError('');
    setMessage('');

    if (!navigator.geolocation) {
      setError('Location is not supported by this browser.');
      return;
    }

    setBusy(true);
    setMessage('Getting your current location...');

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { latitude, longitude } = coords;

          /*
           * Reverse geocoding:
           * Latitude + Longitude
           *        ↓
           * Human-readable address
           */
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            {
              headers: {
                Accept: 'application/json',
              },
            }
          );

          if (!response.ok) {
            throw new Error('Unable to find the address.');
          }

          const data = await response.json();

          const address = data.address || {};

          /*
           * Build a readable address.
           *
           * Different locations may return different fields,
           * so we check multiple possibilities.
           */
          const readableLocation = [
            address.house_number,
            address.road,
            address.neighbourhood ||
              address.suburb ||
              address.residential,
            address.city ||
              address.town ||
              address.village ||
              address.municipality,
            address.district ||
              address.county,
            address.state,
            address.country,
          ]
            .filter(Boolean)
            .filter(
              (value: string, index: number, array: string[]) =>
                array.indexOf(value) === index
            )
            .join(', ');

          const finalAddress =
            readableLocation ||
            data.display_name ||
            `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

          /*
           * Save BOTH:
           * 1. Human-readable address
           * 2. Exact GPS coordinates
           */
          setForm((previous) => ({
            ...previous,
            address: finalAddress,
            location: {
              latitude,
              longitude,
              address: finalAddress,
            },
          }));

          setMessage(`📍 Current location added: ${finalAddress}`);
        } catch (reason) {
          console.error('Reverse geocoding error:', reason);

          const coordinateAddress =
            `${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`;
          setForm((previous) => ({
            ...previous,
            address: coordinateAddress,
            location: {
              latitude: coords.latitude,
              longitude: coords.longitude,
              address: coordinateAddress,
            },
          }));

          setMessage(
            `GPS coordinates added as the location. You can still enter a street address if available.`
          );
        } finally {
          setBusy(false);
        }
      },
      (positionError) => {
        console.error('Geolocation error:', positionError);

        let locationError =
          'We could not access your location. Check browser permissions and try again.';

        if (positionError.code === 1) {
          locationError =
            'Location permission was denied. Please allow location access in your browser.';
        } else if (positionError.code === 2) {
          locationError =
            'Your location could not be determined. Please try again.';
        } else if (positionError.code === 3) {
          locationError =
            'Location request timed out. Please try again.';
        }

        setError(locationError);
        setBusy(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  const applyAnalysis = (
    analysis: { department?: string; category?: string },
    text?: string
  ) => {
    const analyzedDescription = text || form.description;
    lastAnalyzedDescriptionRef.current = analyzedDescription.trim();
    setForm((previous) => ({
      ...previous,
      description: analyzedDescription || previous.description,
      department: analysis.department || previous.department,
      category: analysis.category || previous.category,
    }));
  };

  const analyzeText = async () => {
    const description = form.description.trim();

    if (!description) {
      setError('Please enter the issue description first.');
      return;
    }

    if (analysisInFlightRef.current) return;

    if (lastAnalyzedDescriptionRef.current === description) {
      setMessage('Department and category suggestions are already up to date.');
      return;
    }

    analysisInFlightRef.current = true;
    setBusy(true);
    setError('');

    try {
      const response = await fetch('/api/analyze-issue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ description }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'AI analysis failed');
      }

      applyAnalysis(data.analysis);
      lastAnalyzedDescriptionRef.current = description;

      setMessage('Department and category suggestions are ready.');
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'AI analysis failed'
      );
    } finally {
      analysisInFlightRef.current = false;
      setBusy(false);
    }
  };

  const processVoice = async (audio: Blob) => {
    setBusy(true);
    setError('');

    try {
      const dataUrl = await asDataUrl(audio);

      const payload = new FormData();
      payload.append('audio', audio, 'complaint.webm');

      const response = await fetch('/api/voice-to-text', {
        method: 'POST',
        body: payload,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Voice transcription failed');
      }

      const analyzedDescription =
        data.complaint.description ||
        data.transcription.text ||
        form.description;
      lastAnalyzedDescriptionRef.current = analyzedDescription.trim();
      setForm((previous) => ({
        ...previous,
        audio: dataUrl,
        transcription: data.transcription.text || '',
        description: analyzedDescription || previous.description,
        department:
          data.complaint.department || previous.department,
        category:
          data.complaint.category || previous.category,
      }));

      setMessage(
        'Voice transcription and AI analysis are ready. You can edit the details below.'
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Voice transcription failed'
      );
    } finally {
      setBusy(false);
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        streamRef.current?.getTracks().forEach((track) => track.stop());

        const audioBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });

        processVoice(audioBlob);
      };

      recorder.start();

      setRecording(true);
      setMessage(
        'Recording in progress. Press Stop Recording when finished.'
      );
    } catch (reason) {
      console.error('Microphone error:', reason);

      setError(
        'Microphone access was not granted. Please allow access and try again.'
      );
    }
  };

  const uploadImage = async (file?: File) => {
    if (!file) return;

    setBusy(true);
    setError('');

    try {
      const payload = new FormData();

      payload.append('image', file);

      if (
        form.location.latitude !== undefined &&
        form.location.longitude !== undefined
      ) {
        payload.append('latitude', String(form.location.latitude));
        payload.append('longitude', String(form.location.longitude));
      }

      const response = await fetch('/api/analyze-image', {
        method: 'POST',
        body: payload,
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Photo analysis failed');
      }

      const analyzedDescription = form.description || data.description || '';
      lastAnalyzedDescriptionRef.current = analyzedDescription.trim();
      setForm((previous) => ({
        ...previous,
        image: data.imageUrl,
        description: analyzedDescription || previous.description,
        department:
          data.analysis.department || previous.department,
        category:
          data.analysis.category || previous.category,
      }));

      setMessage(
        'Photo uploaded and analyzed. You can edit the suggested details below.'
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Photo upload failed'
      );
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (submissionInFlightRef.current) return;

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.address.trim()
    ) {
      setError(
        'Please complete your name, email, and issue address.'
      );
      return;
    }

    if (
      complaintType === 'text' &&
      !form.description.trim()
    ) {
      setError('Please describe the issue.');
      return;
    }

    if (
      complaintType === 'photo' &&
      !form.image
    ) {
      setError('Please upload a photo of the issue.');
      return;
    }

    if (
      complaintType === 'voice' &&
      !form.transcription.trim()
    ) {
      setError(
        'Please record your complaint so we can create its transcription.'
      );
      return;
    }

    submissionInFlightRef.current = true;
    setBusy(true);

    try {
      const response = await fetch('/api/complaints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...form,

          description: form.description.trim() || (
            complaintType === 'photo'
              ? 'Civic issue reported with photo evidence.'
              : 'Complaint submitted with voice evidence.'
          ),

          complaintType,

          /*
           * Send readable address as location.
           */
          location: form.address,

          /*
           * Also send exact GPS coordinates.
           */
          latitude: form.location.latitude,
          longitude: form.location.longitude,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || 'Complaint submission failed'
        );
      }

      onSubmitted(data.trackingId, data.nlpAnalysis);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : 'Complaint submission failed'
      );
    } finally {
      submissionInFlightRef.current = false;
      setBusy(false);
    }
  };

  return (
    <motion.main
      className="max-w-4xl mx-auto px-4 py-10"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <button
        type="button"
        onClick={onCancel}
        className="mb-6 inline-flex items-center gap-2 text-primary-600 hover:text-primary-700"
      >
        <ArrowLeft className="h-5 w-5" />
        Back to options
      </button>

      <motion.form
        onSubmit={submit}
        className="rounded-2xl border border-white/80 bg-white p-6 shadow-xl shadow-blue-900/5 dark:border-gray-800 dark:bg-gray-900 sm:p-8"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
      >
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900">
            {typeLabels[complaintType]}
          </h1>

          <p className="mt-2 text-gray-600">
            Complete all information below on this page, then submit your complaint.
          </p>
        </div>

        {/* Citizen Information */}
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Citizen Information
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <Input
              label="Full Name *"
              value={form.name}
              onChange={(value) => update('name', value)}
              placeholder="Enter your full name"
              required
            />

            <Input
              label="Email Address *"
              type="email"
              value={form.email}
              onChange={(value) => update('email', value)}
              placeholder="Enter your email address"
              required
            />

            <Input
              label="Phone Number"
              type="tel"
              value={form.phone}
              onChange={(value) => update('phone', value)}
              placeholder="Enter your phone number"
            />
          </div>
        </section>

        {/* Location */}
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Location Information
          </h2>

          <label className="mb-2 block text-sm font-medium text-gray-700">
            Issue Address *
          </label>

          <textarea
            value={form.address}
            onChange={(event) =>
              update('address', event.target.value)
            }
            className="form-input"
            rows={3}
            placeholder="Enter the full address where the issue happened"
            required
          />

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={useLocation}
              disabled={busy}
              className="btn-secondary inline-flex items-center gap-2"
            >
              <MapPin className="h-4 w-4" />
              Use My Current Location
            </button>

            {form.location.latitude !== undefined && (
              <div className="w-full rounded-lg bg-green-50 p-3 text-sm text-green-700">
                <div className="font-medium">
                  📍 Current Location
                </div>

                <div className="mt-1">
                  {form.location.address ||
                    'Current GPS location detected'}
                </div>

                <div className="mt-1 text-xs text-green-600">
                  GPS: {form.location.latitude.toFixed(6)},{' '}
                  {form.location.longitude?.toFixed(6)}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Voice */}
        {complaintType === 'voice' && (
          <section className="mb-8 rounded-lg border bg-blue-50 p-5 animate-fade-up">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-gray-900">
              <Mic className="h-5 w-5" />
              Voice Recording *
            </h2>

            <p className="mb-4 text-sm text-gray-600">
              Record your complaint. The transcription will appear below for review.
            </p>

            <button
              type="button"
              onClick={toggleRecording}
              disabled={busy}
              className={`inline-flex items-center gap-2 rounded-lg px-5 py-3 font-medium text-white disabled:opacity-50 ${
                recording
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {recording ? (
                <MicOff className="h-5 w-5" />
              ) : (
                <Mic className="h-5 w-5" />
              )}

              {recording
                ? 'Stop Recording'
                : 'Start Recording'}
            </button>

            {form.transcription && (
              <div className="mt-4">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Voice Transcription
                </label>

                <textarea
                  value={form.description}
                  onChange={(event) =>
                    update('description', event.target.value)
                  }
                  className="form-input"
                  rows={4}
                />
              </div>
            )}
          </section>
        )}

        {/* Photo */}
        {complaintType === 'photo' && (
          <section className="mb-8 rounded-lg border bg-purple-50 p-5 animate-fade-up">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-gray-900">
              <Camera className="h-5 w-5" />
              Photo Evidence *
            </h2>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-purple-300 bg-white p-7 text-gray-600 hover:border-purple-500">
              <Upload className="h-5 w-5" />

              {busy
                ? 'Analyzing photo…'
                : form.image
                ? 'Replace uploaded photo'
                : 'Choose a photo'}

              <input
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="hidden"
                disabled={busy}
                onChange={(event) =>
                  uploadImage(event.target.files?.[0])
                }
              />
            </label>

            {form.image && (
              <img
                src={form.image}
                alt="Complaint evidence"
                className="mt-4 max-h-64 rounded-lg border"
              />
            )}
          </section>
        )}

        {/* Complaint Information */}
        <section className="mb-8">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Complaint Information
          </h2>

          <label className="mb-2 block text-sm font-medium text-gray-700">
            Issue Description{' '}
            {complaintType === 'text'
              ? '*'
              : '(you can edit the AI suggestion)'}
          </label>

          <textarea
            value={form.description}
            onChange={(event) =>
              update('description', event.target.value)
            }
            onBlur={() => {
              if (form.description.trim().length >= 8) {
                void analyzeText();
              }
            }}
            className="form-input"
            rows={6}
            placeholder="Please describe your grievance in detail"
            required={complaintType === 'text'}
          />

          {complaintType === 'text' && (
            <button
              type="button"
              onClick={analyzeText}
              disabled={busy}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-primary-600 px-4 py-2 text-sm font-medium text-primary-600 hover:bg-primary-50 disabled:opacity-50"
            >
              {busy && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}

              {busy
                ? 'Analyzing…'
                : 'Analyze & suggest route'}
            </button>
          )}

          <p className="mt-2 text-sm text-gray-500">
            Department and category are suggested automatically after you finish entering the complaint. You can edit them if needed.
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <Input
              label="Department *"
              value={form.department}
              onChange={(value) =>
                update('department', value)
              }
              placeholder="Suggested by AI"
              required
            />

            <Input
              label="Category *"
              value={form.category}
              onChange={(value) =>
                update('category', value)
              }
              placeholder="Suggested by AI"
              required
            />
          </div>
        </section>

        {/* Messages */}
        {message && (
          <p className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        {/* Submit */}
        <div className="flex items-center justify-between border-t pt-6">
          <button
            type="button"
            onClick={onCancel}
            className="text-primary-600 hover:text-primary-700"
          >
            ← Back to Options
          </button>

          <button
            type="submit"
            disabled={busy}
            className="btn-primary inline-flex items-center gap-2 disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}

            Submit Complaint
          </button>
        </div>
      </motion.form>
    </motion.main>
  );
}

function Input({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </label>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="form-input"
        required={required}
      />
    </div>
  );
}