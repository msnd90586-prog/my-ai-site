export interface VoiceOption {
  name: string;
  id: string;
  gender: 'Male' | 'Female';
  description: string;
}

export interface GeneratedAudio {
  id: string;
  text: string;
  timestamp: number;
  voiceName: string;
  audioBuffer: AudioBuffer;
  duration: number;
}
