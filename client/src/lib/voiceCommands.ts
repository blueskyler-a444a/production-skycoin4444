/**
 * Voice command facade for Sprint 74/78.
 * Navigation aliases are generated from navRegistry so new areas stay in sync.
 */
export {
  parseVoiceCommand,
  normalizeTranscript,
  VOICE_HELP_LINES,
  type ParsedVoiceCommand,
  type VoiceCommandKind,
} from "./voiceCommandParser";

export { navVoiceEntries, EXPLORE_VOICE_ALIASES, NAV_ITEMS } from "./navRegistry";
