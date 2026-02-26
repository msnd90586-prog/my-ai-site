import { VoiceOption } from './types';

export const VOICE_OPTIONS: VoiceOption[] = [
  { name: 'Kore', id: 'Kore', gender: 'Female', description: 'Clear, warm tone' },
  { name: 'Puck', id: 'Puck', gender: 'Male', description: 'Deep, resonant voice' },
  { name: 'Fenrir', id: 'Fenrir', gender: 'Male', description: 'Energetic and bold' },
  { name: 'Zephyr', id: 'Zephyr', gender: 'Female', description: 'Soft and calm' },
];

export const DEFAULT_VOICE_ID = 'Kore';
