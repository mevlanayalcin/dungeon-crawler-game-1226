// The 4 screenshots, each a real moment of play: a seed, then the autopilot playing the real game a
// number of turns, then the pose's own last moves through game.act. Opened as ?shot=<name>.
import { Game } from '../world/turns-and-the-floor-state.js';
import { autopilotAction } from './autopilot-plays-for-the-screenshots.js';

export const POSES = {
  cover: { seed: 17, turns: 252 },
  map: { seed: 9, turns: 478 },
  deep: { seed: 23, turns: 420 },
  end: { seed: 17, turns: 2000 },
};

export function playPose(name) {
  const pose = POSES[name];
  if (!pose) return null;
  const game = new Game(pose.seed);
  for (let i = 0; i < pose.turns && !game.over; i++) game.act(autopilotAction(game));
  for (const a of pose.then || []) game.act(a);
  return game;
}
