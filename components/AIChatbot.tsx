'use client';

import { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Send, X, Bot, User, Loader2, MapPin, Copy, Edit2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';

type Step = 'WELCOME' | 'NAME' | 'EMAIL' | 'PHONE' | 'ISSUE' | 'ADDRESS' | 'LOCATION' | 'PREVIEW' | 'SUBMITTED';

interface ChatMessage {
  id: string;
  text: string | React.ReactNode;
  sender: 'user' | 'bot';
  timestamp: Date;
}

interface ComplaintData {
  name: string;
  email: string;
  phone: string;
  description: string;
  address: string;
  location: string;
  latitude?: number;
  longitude?: number;
  category: string;
  department: string;
  priority: string;
}

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<Step>('WELCOME');
  const [complaintData, setComplaintData] = useState<ComplaintData>({
    name: '',
    email: '',
    phone: '',
    description: '',
    address: '',
    location: '',
    category: '',
    department: '',
    priority: '',
  });
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      text: 'Hello! I can help you register your complaint or answer questions. What would you like to do?',
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [trackingId, setTrackingId] = useState('');
  const [chatSessionId] = useState(() => crypto.randomUUID());
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current && step !== 'PREVIEW' && step !== 'SUBMITTED') {
      inputRef.current.focus();
    }
  }, [isOpen, step]);

  const addBotMessage = (text: string | React.ReactNode) => {
    setMessages(prev => [...prev, { id: Date.now().toString(), text, sender: 'bot', timestamp: new Date() }]);
  };

  const addUserMessage = (text: string) => {
    setMessages(prev => [...prev, { id: Date.now().toString(), text, sender: 'user', timestamp: new Date() }]);
  };

  const validateEmail = (email: string) => {
    const re = /\S+@\S+\.\S+/;
    return re.test(email);
  };

  const validatePhone = (phone: string) => {
    // Simple validation: at least 10 digits
    const re = /^\+?[\d\s-]{10,}$/;
    return re.test(phone);
  };

  const handleStartComplaint = () => {
    setStep('NAME');
    addUserMessage('File a complaint');
    setTimeout(() => {
      addBotMessage('Hello! I can help you register your complaint. I will ask you for a few details step by step. Please enter your full name.');
    }, 500);
  };

  const handleEdit = (editStep: Step, messagePrompt: string) => {
    setStep(editStep);
    addBotMessage(`Let's update that. ${messagePrompt}`);
  };

  const handleSubmitComplaint = async () => {
    setIsLoading(true);
    addBotMessage('Submitting your complaint, please wait...');
    
    try {
      const response = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: complaintData.name,
          email: complaintData.email,
          phone: complaintData.phone,
          department: complaintData.department,
          category: complaintData.category,
          description: complaintData.description,
          address: complaintData.address,
          location: {
            address: complaintData.location,
            latitude: complaintData.latitude || 0,
            longitude: complaintData.longitude || 0,
          }
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setTrackingId(data.trackingId);
        setStep('SUBMITTED');
        
        addBotMessage(
          <div className="space-y-4">
            <div className="flex items-center text-green-600 font-bold">
              <CheckCircle className="mr-2" size={20} />
              Your complaint has been successfully submitted!
            </div>
            <div className="bg-gray-100 p-3 rounded border font-mono font-bold text-center text-lg text-blue-600">
              {data.trackingId}
            </div>
            <p className="text-sm">Please save this Complaint ID. You can use it to track the status of your complaint.</p>
            <button 
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(data.trackingId);
                  toast.success('Complaint ID copied to clipboard!');
                } catch {
                  toast.error('Clipboard access is unavailable. Please copy the ID manually.');
                }
              }}
              className="flex items-center justify-center w-full bg-white border border-gray-300 rounded px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
            >
              <Copy size={16} className="mr-2" /> Copy Complaint ID
            </button>
            <Link href={`/track/${data.trackingId}`} className="block text-center w-full bg-blue-600 hover:bg-blue-700 text-white rounded px-3 py-2 text-sm transition-colors">
              Track Status Now
            </Link>
          </div>
        );
      } else {
        toast.error(data.error || 'Failed to submit complaint');
        addBotMessage('Sorry, there was an error submitting your complaint. Please try again or use the main form.');
        setStep('PREVIEW');
      }
    } catch (error) {
      toast.error('Network error. Please try again.');
      setStep('PREVIEW');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLocation = () => {
    if (navigator.geolocation) {
      setIsLoading(true);
      addBotMessage('Getting your location...');
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setIsLoading(false);
          const locStr = `Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`;
          setComplaintData(prev => ({
            ...prev,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            location: locStr
          }));
          addUserMessage('Shared current location');
          
          setStep('PREVIEW');
          setTimeout(() => renderPreview(), 500);
        },
        (error) => {
          setIsLoading(false);
          toast.error('Failed to get location. Please type it manually.');
          addBotMessage('I couldn\'t access your GPS location. Please type your location manually.');
        }
      );
    } else {
      toast.error('Geolocation is not supported by this browser.');
    }
  };

  const renderPreview = () => {
    addBotMessage('Thanks! I have collected all the required information. Please review your complaint before submitting.');
    
    // We'll let the render loop naturally show the Preview UI below the messages.
  };

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;
    const msg = text.trim();
    addUserMessage(msg);
    setInputText('');

    if (step === 'WELCOME') {
      // Freeform chat, fallback to original endpoint or just prompt to start complaint
      setIsLoading(true);
      try {
        const res = await fetch('/api/chatbot', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: msg, sessionId: chatSessionId }),
        });
        const data = await res.json();
        addBotMessage(
          res.ok
            ? data.response
            : data.error || 'The assistant is temporarily unavailable. Please try again.'
        );
      } catch (err) {
        addBotMessage('I am currently operating as a complaint registration assistant. Click "File Complaint" to start.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (step === 'NAME') {
      setComplaintData(prev => ({ ...prev, name: msg }));
      setStep('EMAIL');
      setTimeout(() => addBotMessage(`Thanks, ${msg}. Please enter your email address.`), 500);
      return;
    }

    if (step === 'EMAIL') {
      if (!validateEmail(msg)) {
        setTimeout(() => addBotMessage('Please enter a valid email address.'), 500);
        return;
      }
      setComplaintData(prev => ({ ...prev, email: msg }));
      setStep('PHONE');
      setTimeout(() => addBotMessage('Great. Please enter your phone number.'), 500);
      return;
    }

    if (step === 'PHONE') {
      if (!validatePhone(msg)) {
        setTimeout(() => addBotMessage('Please enter a valid phone number (at least 10 digits).'), 500);
        return;
      }
      setComplaintData(prev => ({ ...prev, phone: msg }));
      setStep('ISSUE');
      setTimeout(() => addBotMessage('Now please describe the issue in detail.'), 500);
      return;
    }

    if (step === 'ISSUE') {
      setIsLoading(true);
      setComplaintData(prev => ({ ...prev, description: msg }));
      
      try {
        const response = await fetch('/api/analyze-issue', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ description: msg })
        });
        const data = await response.json();
        if (data.success && data.analysis) {
          setComplaintData(prev => ({
            ...prev,
            category: data.analysis.category,
            department: data.analysis.department,
            priority: data.analysis.priority
          }));
        }
      } catch (error) {
        console.error("AI Analysis failed", error);
      } finally {
        setIsLoading(false);
        setStep('ADDRESS');
        addBotMessage('Thank you. Please enter the address where the issue occurred.');
      }
      return;
    }

    if (step === 'ADDRESS') {
      setComplaintData(prev => ({ ...prev, address: msg }));
      setStep('LOCATION');
      setTimeout(() => addBotMessage('Please provide the location. You can type a landmark, or if on mobile, just describe it.'), 500);
      return;
    }

    if (step === 'LOCATION') {
      setComplaintData(prev => ({ ...prev, location: msg }));
      setStep('PREVIEW');
      setTimeout(() => renderPreview(), 500);
      return;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendMessage(inputText);
    }
  };

  return (
    <>
      <motion.button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-lg transition-all duration-200"
        aria-label={isOpen ? 'Close GrievanceGo assistant' : 'Open GrievanceGo assistant'}
        aria-expanded={isOpen}
        aria-controls="grievancego-chat-panel"
        whileHover={{ scale: 1.08, rotate: isOpen ? 0 : 4 }}
        whileTap={{ scale: 0.92 }}
        animate={{ scale: isOpen ? 1 : [1, 1.04, 1] }}
        transition={{ duration: 0.35, repeat: isOpen ? 0 : Infinity, repeatDelay: 5 }}
      >
        {isOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </motion.button>

      <AnimatePresence>
      {isOpen && (
        <motion.section
          id="grievancego-chat-panel"
          aria-label="GrievanceGo assistant"
          className="fixed bottom-24 right-4 z-40 flex h-[min(600px,80vh)] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl sm:right-6 sm:w-96 dark:border-gray-700 dark:bg-gray-900"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        >
          {/* Header */}
          <div className="bg-blue-600 text-white p-4 flex items-center justify-between shrink-0">
            <div className="flex items-center">
              <Bot size={22} className="mr-2" />
              <div>
                <h3 className="font-semibold text-lg">Grievance Assistant</h3>
                <p className="text-xs text-blue-100">
                  {step === 'WELCOME' ? 'Ready to help' : `Step: ${step}`}
                </p>
              </div>
            </div>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close assistant" className="text-white hover:text-blue-200 transition-colors">
              <X size={20} />
            </button>
          </div>

          {/* Progress Bar */}
          {step !== 'WELCOME' && step !== 'SUBMITTED' && (
            <div className="bg-gray-100 h-1 w-full shrink-0">
              <div 
                className="bg-green-500 h-1 transition-all duration-300"
                style={{ 
                  width: step === 'NAME' ? '10%' : step === 'EMAIL' ? '25%' : step === 'PHONE' ? '40%' : step === 'ISSUE' ? '55%' : step === 'ADDRESS' ? '70%' : step === 'LOCATION' ? '85%' : '100%' 
                }}
              />
            </div>
          )}

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] p-3 rounded-2xl ${message.sender === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm'}`}>
                  <div className="flex items-start">
                    {message.sender === 'bot' && <Bot size={16} className="mr-2 mt-1 shrink-0 text-blue-600" />}
                    <div className="w-full">
                      <div className="text-sm break-words">{message.text}</div>
                      <p className={`text-[10px] mt-1 ${message.sender === 'user' ? 'text-blue-100' : 'text-gray-400'}`}>
                        {message.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}

            {/* Quick Action in Welcome */}
            {step === 'WELCOME' && !isLoading && (
              <div className="flex justify-start">
                <button
                  type="button"
                  onClick={handleStartComplaint}
                  className="bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-full text-sm font-medium transition-colors"
                >
                  File a Complaint
                </button>
              </div>
            )}

            {/* Location Button in LOCATION step */}
            {step === 'LOCATION' && !isLoading && (
              <div className="flex justify-start pl-6">
                <button
                  type="button"
                  onClick={handleLocation}
                  className="flex items-center bg-white border border-gray-300 hover:bg-gray-50 px-4 py-2 rounded-lg text-sm text-gray-700 transition-colors shadow-sm"
                >
                  <MapPin size={16} className="mr-2 text-red-500" />
                  Use My Current Location
                </button>
              </div>
            )}

            {/* Preview Widget */}
            {step === 'PREVIEW' && !isLoading && (
              <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 mt-4 text-sm animate-fade-in">
                <h4 className="font-bold text-gray-800 border-b pb-2 mb-3">COMPLAINT PREVIEW</h4>
                
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-gray-500 text-xs block">Name</span>
                      <span className="font-medium">{complaintData.name}</span>
                    </div>
                    <button type="button" onClick={() => handleEdit('NAME', 'Please enter your full name.')} className="text-blue-600 hover:text-blue-800 p-1"><Edit2 size={14}/></button>
                  </div>
                  
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-gray-500 text-xs block">Email & Phone</span>
                      <span className="font-medium">{complaintData.email}<br/>{complaintData.phone}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button type="button" onClick={() => handleEdit('EMAIL', 'Please enter your email address.')} className="text-blue-600 hover:text-blue-800 p-1"><Edit2 size={14}/></button>
                      <button type="button" onClick={() => handleEdit('PHONE', 'Please enter your phone number.')} className="text-blue-600 hover:text-blue-800 p-1"><Edit2 size={14}/></button>
                    </div>
                  </div>

                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-gray-500 text-xs block">Issue Description</span>
                      <span className="font-medium line-clamp-3">{complaintData.description}</span>
                    </div>
                    <button type="button" onClick={() => handleEdit('ISSUE', 'Please describe the issue in detail.')} className="text-blue-600 hover:text-blue-800 p-1"><Edit2 size={14}/></button>
                  </div>

                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-gray-500 text-xs block">Address & Location</span>
                      <span className="font-medium">{complaintData.address}<br/>{complaintData.location}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button type="button" onClick={() => handleEdit('ADDRESS', 'Please enter the address.')} className="text-blue-600 hover:text-blue-800 p-1"><Edit2 size={14}/></button>
                      <button type="button" onClick={() => handleEdit('LOCATION', 'Please provide the location.')} className="text-blue-600 hover:text-blue-800 p-1"><Edit2 size={14}/></button>
                    </div>
                  </div>

                  {complaintData.category && (
                    <div className="bg-blue-50 p-2 rounded border border-blue-100">
                      <span className="text-blue-800 text-xs font-semibold block mb-1">AI Detected Classification</span>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div><span className="text-gray-500">Category:</span> <span className="font-medium">{complaintData.category}</span></div>
                        <div><span className="text-gray-500">Dept:</span> <span className="font-medium">{complaintData.department}</span></div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t">
                  <button
                    type="button"
                    onClick={handleSubmitComplaint}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-lg transition-colors shadow-sm"
                  >
                    Submit Complaint
                  </button>
                </div>
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 text-gray-500 px-4 py-2 rounded-2xl rounded-bl-none shadow-sm flex items-center">
                  <Loader2 size={16} className="animate-spin mr-2" />
                  <span className="text-sm">Processing...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          {step !== 'PREVIEW' && step !== 'SUBMITTED' && (
            <div className="p-4 bg-white border-t border-gray-200 shrink-0">
              <div className="flex space-x-2 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message..."
                  className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => sendMessage(inputText)}
                  disabled={isLoading || !inputText.trim()}
                  aria-label="Send message"
                  className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-full disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          )}
        </motion.section>
      )}
      </AnimatePresence>
    </>
  );
}
