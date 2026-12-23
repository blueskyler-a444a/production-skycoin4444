export type ScanIntervalMs = 1200 | 2000 | 3000;
export type DwellMs = 800 | 1200 | 1800;

export type VoiceA11ySettings = {
  listening: boolean;
  hawking: boolean;
  switchScan: boolean;
  dwellClick: boolean;
  trackEyes: boolean;
  tts: boolean;
  scanIntervalMs: ScanIntervalMs;
  dwellMs: DwellMs;
};

export const DEFAULT_VOICE_A11Y_SETTINGS: VoiceA11ySettings = {
  listening: false,
  hawking: false,
  switchScan: false,
  dwellClick: false,
  trackEyes: false,
  tts: false,
  scanIntervalMs: 2000,
  dwellMs: 1200,
};

export function sanitizeA11ySettings(raw: Partial<VoiceA11ySettings> | null | undefined): VoiceA11ySettings {
  const merged = { ...DEFAULT_VOICE_A11Y_SETTINGS, ...(raw ?? {}) };
  const trackEyes = merged.trackEyes === true;
  return {
    ...merged,
    trackEyes,
    dwellClick: trackEyes,
  };
}
