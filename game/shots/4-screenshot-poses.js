// The 4 screenshots, each a real moment of play: a seed, then the autopilot playing the real game a
// number of turns, then the pose's own last moves through game.act. Opened as ?shot=<name>.
import { Game } from '../world/turns-and-the-floor-state.js';
import { autopilotAction } from './autopilot-plays-for-the-screenshots.js';

export const POSES = {
  cover: { seed: 46, turns: 910 },
  fight: { seed: 10, turns: 1033 },
  deep: { seed: 31, turns: 1047, then: [{ type: 'wait' }, { type: 'wait' }] },
  end: { seed: 6, turns: 3000 },
};

export function playPose(name) {
  // Any moment can be posed for a look: ?shot=s<seed>t<turns>.
  const free = /^s(\d+)t(\d+)$/.exec(name);
  const pose = POSES[name] || (free && { seed: Number(free[1]), turns: Number(free[2]) });
  if (!pose) return null;
  const game = new Game(pose.seed);
  for (let i = 0; i < pose.turns && !game.over; i++) game.act(autopilotAction(game));
  for (const a of pose.then || []) game.act(a);
  return game;
}
