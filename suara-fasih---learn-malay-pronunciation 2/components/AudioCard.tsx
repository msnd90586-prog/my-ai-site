import React, { useState, useEffect, useRef } from 'react';
import { GeneratedAudio } from '../types';
import { playBuffer } from '../utils/audioUtils';

interface AudioCardProps {
  item: GeneratedAudio;
  audioContext: AudioContext | null;
  onDelete: (id: string) => void;
}

export const AudioCard: React.FC<AudioCardProps> = ({ item, audioContext, onDelete }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const activeSource = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (activeSource.current) {
        try {
          activeSource.current.stop();
        } catch (e) {
          // Ignore errors if already stopped
        }
      }
    };
  }, []);

  const handlePlay = async () => {
    if (!audioContext) return;

    // Resume context if suspended (browser policy)
    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    if (isPlaying) {
      // Stop logic
      if (activeSource.current) {
        try {
          activeSource.current.stop();
        } catch (e) {
            console.error(e)
        }
        activeSource.current = null;
      }
      setIsPlaying(false);
    } else {
      // Play logic
      setIsPlaying(true);
      activeSource.current = playBuffer(audioContext, item.audioBuffer, () => {
        setIsPlaying(false);
        activeSource.current = null;
      });
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 transition-all hover:shadow-md">
      <div className="flex justify-between items-start mb-3">
        <div>
          <span className="inline-block px-2 py-1 text-xs font-semibold text-blue-600 bg-blue-50 rounded-md mb-2">
             {item.voiceName}
          </span>
          <p className="text-slate-800 font-medium text-lg leading-relaxed font-serif italic">
            "{item.text}"
          </p>
        </div>
        <button 
          onClick={() => onDelete(item.id)}
          className="text-slate-400 hover:text-red-500 transition-colors p-1"
          aria-label="Delete"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
        </button>
      </div>

      <div className="flex items-center gap-4 mt-4">
        <button
          onClick={handlePlay}
          className={`flex items-center justify-center w-12 h-12 rounded-full transition-all ${
            isPlaying 
              ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-200' 
              : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200'
          } shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
        >
          {isPlaying ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="ml-1"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          )}
        </button>
        
        <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden relative">
            {/* Simple visual indicator mimicking a progress bar or waveform placeholder */}
            <div className={`absolute top-0 left-0 h-full bg-blue-200 w-full ${isPlaying ? 'animate-pulse' : ''}`}></div>
        </div>
        
        <span className="text-xs font-mono text-slate-400">
          {item.duration.toFixed(1)}s
        </span>
      </div>
    </div>
  );
};
