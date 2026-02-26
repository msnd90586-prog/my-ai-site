import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from "@google/genai";
import { VOICE_OPTIONS, DEFAULT_VOICE_ID } from './constants';
import { GeneratedAudio } from './types';
import { decodeAudioData } from './utils/audioUtils';
import { AudioCard } from './components/AudioCard';

// Initialize AudioContext lazily to comply with browser autoplay policies
let audioCtx: AudioContext | null = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
      sampleRate: 24000 // Match Gemini TTS output sample rate
    });
  }
  return audioCtx;
}

const App: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [selectedVoiceId, setSelectedVoiceId] = useState(DEFAULT_VOICE_ID);
  const [isGenerating, setIsGenerating] = useState(false);
  const [history, setHistory] = useState<GeneratedAudio[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Focus input on mount
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleGenerate = async () => {
    if (!inputText.trim()) return;
    
    // Ensure AudioContext is ready
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    setIsGenerating(true);
    setError(null);

    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        throw new Error("API Key not found in environment variables.");
      }

      const ai = new GoogleGenAI({ apiKey });

      // Call the TTS model. 
      // Note: gemini-2.5-flash-preview-tts is a dedicated TTS model.
      // It does not support systemInstruction like text generation models.
      // We pass the text directly. The model is multilingual and will detect the language.
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: inputText }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoiceId },
            },
          },
        },
      });

      const audioPart = response.candidates?.[0]?.content?.parts?.[0];
      
      if (!audioPart || !audioPart.inlineData || !audioPart.inlineData.data) {
        throw new Error("No audio data returned from the API.");
      }

      const base64Audio = audioPart.inlineData.data;
      const audioBuffer = await decodeAudioData(base64Audio, ctx);

      const newAudioItem: GeneratedAudio = {
        id: crypto.randomUUID(),
        text: inputText,
        timestamp: Date.now(),
        voiceName: selectedVoiceId,
        audioBuffer: audioBuffer,
        duration: audioBuffer.duration
      };

      setHistory(prev => [newAudioItem, ...prev]);
      // Optional: clear input after successful generation
      // setInputText(''); 
      
    } catch (err: any) {
      console.error("Generation failed:", err);
      // Improve error message for users
      let msg = err.message || "Failed to generate speech.";
      if (err.message && err.message.includes("500")) {
        msg = "Service temporary unavailable or internal error. Please try again.";
      }
      setError(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDelete = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-red-600 text-white p-1.5 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
            </div>
            <h1 className="font-bold text-xl text-slate-900 tracking-tight">Suara Fasih</h1>
          </div>
          <div className="text-sm font-medium text-slate-500">
            Malay Pronunciation Coach
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 mt-8">
        
        {/* Intro / Instructions */}
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-slate-900 mb-3">Speak like a Native</h2>
          <p className="text-slate-600 max-w-lg mx-auto leading-relaxed">
            Enter text in <span className="font-semibold text-slate-800">Bahasa Melayu</span> below. Our AI native speaker will pronounce it eloquently for you to practice.
          </p>
        </div>

        {/* Controls Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden mb-10">
          <div className="p-6">
             <div className="mb-4">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Voice Persona
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {VOICE_OPTIONS.map((voice) => (
                  <button
                    key={voice.id}
                    onClick={() => setSelectedVoiceId(voice.id)}
                    className={`relative p-3 rounded-xl border text-left transition-all ${
                      selectedVoiceId === voice.id
                        ? 'border-red-500 bg-red-50 ring-1 ring-red-500'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className={`text-sm font-bold ${selectedVoiceId === voice.id ? 'text-red-700' : 'text-slate-700'}`}>
                      {voice.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{voice.gender}</div>
                    {selectedVoiceId === voice.id && (
                      <div className="absolute top-2 right-2 text-red-500">
                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Tulis sesuatu dalam Bahasa Melayu..."
                className="w-full h-40 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-transparent outline-none resize-none text-slate-800 text-lg leading-relaxed placeholder:text-slate-400"
              />
              <div className="absolute bottom-3 right-3 text-xs text-slate-400 font-mono">
                {inputText.length} chars
              </div>
            </div>

            {error && (
              <div className="mt-4 p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg flex items-center gap-2">
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
                {error}
              </div>
            )}
          </div>

          <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex justify-between items-center">
             <div className="text-xs text-slate-500 hidden sm:block">
               Gemini 2.5 Flash TTS
             </div>
             <button
              onClick={handleGenerate}
              disabled={isGenerating || !inputText.trim()}
              className={`flex items-center gap-2 px-6 py-3 rounded-full font-semibold text-white transition-all transform hover:scale-105 active:scale-95 ${
                isGenerating || !inputText.trim()
                  ? 'bg-slate-300 cursor-not-allowed transform-none'
                  : 'bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 shadow-lg shadow-red-200'
              }`}
            >
              {isGenerating ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Generating...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
                  Pronounce It
                </>
              )}
            </button>
          </div>
        </div>

        {/* History / Output Section */}
        {history.length > 0 && (
          <div className="space-y-6 animate-fade-in-up">
            <h3 className="text-xl font-bold text-slate-900 border-l-4 border-red-500 pl-3">
              Your Pronunciations
            </h3>
            <div className="grid gap-4">
              {history.map((item) => (
                <AudioCard 
                  key={item.id} 
                  item={item} 
                  audioContext={getAudioContext()} 
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* Empty State Helper */}
        {history.length === 0 && !isGenerating && (
          <div className="text-center py-12 opacity-50">
             <div className="w-16 h-16 bg-slate-200 rounded-full mx-auto flex items-center justify-center mb-4 text-slate-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M8.5 15.5v.01"/><path d="M15.5 8.5v.01"/></svg>
             </div>
             <p className="text-slate-500">History will appear here</p>
          </div>
        )}

      </main>
    </div>
  );
};

export default App;