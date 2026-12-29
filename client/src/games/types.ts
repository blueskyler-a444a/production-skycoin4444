export type CasualGameHandle = {
  seed: number;
  muted: boolean;
  reducedMotion: boolean;
  onHud: (hud: { score: number; combo: number; moves: number }) => void;
  onFinish: (result: { score: number; combo: number; moves: number }) => void;
};
