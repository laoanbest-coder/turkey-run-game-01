// The screenshot scenes behind ?shot=start|play|end|escaped. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (jump the fences, hay bales, pumpkins, pots and the
// oven in time; slide under the washing line; hide when a haystack is close
// and the farmer is near), so the frame is what a short game really looks
// like and the same seed always gives the same frame. The end scene's pilot
// never jumps, so it is caught, as a hurried player is.
import { STEP } from './config.js';
import {
  EVENT_CAUGHT, EVENT_ESCAPED, KIND_CLOTHESLINE, KIND_HAYSTACK,
  KIND_OVEN, KIND_POT,
} from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const ESCAPE_LIMIT_SECONDS = 240;
const END_LIMIT_SECONDS = 600;
/** How far ahead, in seconds, the play scene's pilot plans its jumps: 0.30
 *  keeps the turkey above a hay bale until its far edge has passed (a later
 *  jump lands on the bale's trailing edge by a frame). */
const HORIZON_PLAY = 0.75;
/** A jump covers about this far at the current scroll speed; the wide oven
 *  needs an earlier jump, so it lands past the oven instead of on it. */
const JUMP_LEAD_SECONDS = 0.3;
const OVEN_LEAD_SECONDS = 0.24;

function nearestDanger(state, horizonSeconds, speed) {
  const player = state.player;
  const reach = speed * horizonSeconds;
  let best = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    // Only the things that can hurt the turkey; pickups and haystacks are not dangers.
    if (!item.active || item.kind > KIND_POT) continue;
    const dx = item.x - (player.x + player.width);
    if (dx < -20 || dx > reach) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

function nearestHaystack(state) {
  const player = state.player;
  let best = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (!item.active || item.kind !== KIND_HAYSTACK || item.hidden) continue;
    const dx = item.x - (player.x + player.width);
    if (dx < -20 || dx > 90) continue;
    if (best === null || item.x < best.x) best = item;
  }
  return best;
}

/** The play scene's pilot: jump in time, slide under the line, hide in hay. */
function autopilot(state, speed) {
  const player = state.player;
  const item = nearestDanger(state, HORIZON_PLAY, speed);
  if (item !== null) {
    const dx = item.x - (player.x + player.width);
    if (item.kind === KIND_CLOTHESLINE) {
      if (dx < 90 && player.grounded) return { jump: false, slide: true, hide: false };
      return { jump: false, slide: false, hide: false };
    }
    if (dx < speed * (item.kind === KIND_OVEN ? OVEN_LEAD_SECONDS : JUMP_LEAD_SECONDS) && player.grounded) {
      return { jump: true, slide: false, hide: false };
    }
    return { jump: false, slide: false, hide: false };
  }
  // No danger ahead: hide in a nearby haystack while the farmer is close.
  const hay = nearestHaystack(state);
  if (hay !== null && state.gap < 130 && player.grounded) {
    return { jump: false, slide: false, hide: true };
  }
  return { jump: false, slide: false, hide: false };
}

/** The end scene's pilot: never jumps, never slides, never hides. */
function blindPilot() {
  return { jump: false, slide: false, hide: false };
}

/**
 * Set `world` to the named scene (start, play, end or escaped; any other name
 * is start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'escaped') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      world.step(STEP, false, false, false, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const blind = name === 'end';
  const escaping = name === 'escaped';
  const limit = blind ? END_LIMIT_SECONDS : escaping ? ESCAPE_LIMIT_SECONDS : PLAY_SECONDS;
  const pilot = blind ? blindPilot : autopilot;
  let events = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    const state = world.state;
    const speed = 330 + state.stage * 60 + Math.min(120, state.distance * 0.03);
    const move = pilot(state, speed);
    events = world.step(STEP, move.jump, move.slide, move.hide, move.slide, false);
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  const over = world.state.caught;
  const escaped = world.state.escaped;
  return {
    screen: escaped ? SCREEN_ESCAPED : over ? SCREEN_OVER : SCREEN_PLAY,
    best: Math.floor(world.state.score),
  };
}
