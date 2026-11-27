// The game's rules and state, with no drawing and no browser in it: the
// turkey's run across three stages, the farmer chasing from behind, the
// obstacles and pickups that scroll past, hiding in haystacks, collisions,
// score, lives and the two endings. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (sound,
// announcements) without the world knowing about screens. Nothing here
// allocates after createWorld returns.
import {
  ESCAPE_DISTANCE, FARMER, FIELD, LIVES, METRES_PER_PIXEL, OBSTACLE,
  POOL_SIZE, SCORE, STAGES, TURKEY, TURKEY_X,
} from './config.js';
import { pick, range } from './random.js';

export const KIND_FENCE = 0;
export const KIND_HAYBALE = 1;
export const KIND_PUMPKIN = 2;
export const KIND_CLOTHESLINE = 3;
export const KIND_KNIFE = 4;
export const KIND_OVEN = 5;
export const KIND_POT = 6;
export const KIND_HAYSTACK = 7;
export const KIND_CORN = 8;
export const KIND_PIE = 9;
export const KIND_FEATHER = 10;

/** Which obstacle kinds each stage can throw at the turkey. */
const STAGE_OBSTACLES = [
  [KIND_FENCE, KIND_HAYBALE, KIND_PUMPKIN, KIND_CLOTHESLINE, KIND_HAYSTACK],
  [KIND_FENCE, KIND_HAYBALE, KIND_PUMPKIN, KIND_CLOTHESLINE, KIND_KNIFE, KIND_HAYSTACK],
  [KIND_OVEN, KIND_POT, KIND_KNIFE, KIND_CLOTHESLINE, KIND_PUMPKIN, KIND_HAYSTACK],
];

export const EVENT_JUMP = 1;
export const EVENT_SLIDE = 2;
export const EVENT_CORN = 4;
export const EVENT_PIE = 8;
export const EVENT_FEATHER = 16;
export const EVENT_HIT = 32;
export const EVENT_HIDE = 64;
export const EVENT_STAGE = 128;
export const EVENT_CAUGHT = 256;
export const EVENT_ESCAPED = 512;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function stageIndexFor(distance) {
  let index = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    if (distance >= STAGES[i].start) index = i;
  }
  return index;
}

export function createWorld(random) {
  const player = {
    x: TURKEY_X, y: FIELD.groundY - TURKEY.height, width: TURKEY.width, height: TURKEY.height,
    vy: 0, grounded: true, sliding: 0, invulnerable: 0, hidden: 0, runPhase: 0,
  };
  const farmer = { x: TURKEY_X - FARMER.startGap, searching: 0, runPhase: 0 };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({
      active: false, kind: KIND_FENCE, x: 0, y: 0, width: 0, height: 0,
      speed: 0, phase: 0, passed: false, hidden: false,
    });
  }
  const state = {
    player, farmer, items,
    score: 0, distance: 0, lives: LIVES, stage: 0, elapsed: 0,
    gap: FARMER.startGap, spawnTimer: 1.1, pickupTimer: 2.2,
    shake: 0, escaped: false, caught: false, stageAnnounced: 0, scrollPx: 0,
  };

  function reset() {
    player.x = TURKEY_X;
    player.y = FIELD.groundY - TURKEY.height;
    player.vy = 0;
    player.grounded = true;
    player.sliding = 0;
    player.invulnerable = 0;
    player.hidden = 0;
    player.runPhase = 0;
    player.width = TURKEY.width;
    player.height = TURKEY.height;
    farmer.x = TURKEY_X - FARMER.startGap;
    farmer.searching = 0;
    farmer.runPhase = 0;
    for (const item of items) {
      item.active = false;
      item.hidden = false;
    }
    state.score = 0;
    state.distance = 0;
    state.lives = LIVES;
    state.stage = 0;
    state.elapsed = 0;
    state.gap = FARMER.startGap;
    state.spawnTimer = 1.1;
    state.pickupTimer = 2.2;
    state.shake = 0;
    state.escaped = false;
    state.caught = false;
    state.stageAnnounced = 0;
    state.scrollPx = 0;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) {
      if (!items[index].active) return items[index];
    }
    return null;
  }

  function scrollSpeed() {
    const stage = STAGES[state.stage];
    return stage.speed + Math.min(120, state.distance * 0.03);
  }

  function spawnInterval() {
    const stage = STAGES[state.stage];
    return Math.max(
      OBSTACLE.minInterval,
      stage.spawn - state.distance * OBSTACLE.intervalShrinkPerMetre,
    );
  }

  function spawnObstacle() {
    const item = freeItem();
    if (item === null) return;
    const kind = pick(random, STAGE_OBSTACLES[state.stage]);
    item.active = true;
    item.kind = kind;
    item.passed = false;
    item.hidden = false;
    item.phase = random() * Math.PI * 2;
    item.x = FIELD.width + 40;
    if (kind === KIND_FENCE) {
      item.width = 26; item.height = 46;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_HAYBALE) {
      item.width = 58; item.height = 52;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_PUMPKIN) {
      item.width = 52; item.height = 52;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_CLOTHESLINE) {
      // A low line strung between two posts: slide under it, never jump into it.
      item.width = 30; item.height = 30;
      item.y = FIELD.groundY - TURKEY.height - 6;
    } else if (kind === KIND_KNIFE) {
      // A carving knife swinging from above; its blade sweeps down to the ground.
      item.width = 22; item.height = 74;
      item.y = 150;
    } else if (kind === KIND_OVEN) {
      item.width = 118; item.height = 108;
      item.y = FIELD.groundY - item.height;
    } else if (kind === KIND_POT) {
      item.width = 56; item.height = 40;
      item.y = FIELD.groundY - item.height;
    } else {
      // Haystack: not an obstacle — a hiding place. Duck in with Down or H.
      item.width = 96; item.height = 74;
      item.y = FIELD.groundY - item.height;
    }
    item.speed = 0;
  }

  function spawnPickup() {
    const item = freeItem();
    if (item === null) return;
    const roll = random();
    const kind = roll < 0.72 ? KIND_CORN : roll < 0.92 ? KIND_PIE : KIND_FEATHER;
    item.active = true;
    item.kind = kind;
    item.passed = false;
    item.hidden = false;
    item.phase = random() * Math.PI * 2;
    item.width = kind === KIND_CORN ? 30 : 34;
    item.height = kind === KIND_CORN ? 30 : 34;
    item.x = FIELD.width + 40;
    // Corn floats at jump height or on the ground; pie and feathers float high.
    item.y = kind === KIND_CORN && random() < 0.5
      ? FIELD.groundY - 130
      : FIELD.groundY - 46 - random() * 60;
    item.speed = 0;
  }

  /** The turkey's hitbox, forgiving by a few pixels so a near miss feels fair. */
  function playerBox() {
    return {
      x: player.x + 8,
      y: player.y + 6,
      width: player.width - 16,
      height: player.height - 8,
    };
  }

  function isObstacle(kind) {
    return kind !== KIND_HAYSTACK && kind !== KIND_CORN && kind !== KIND_PIE && kind !== KIND_FEATHER;
  }

  function tryHide() {
    if (player.hidden > 0 || !player.grounded) return false;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active || item.kind !== KIND_HAYSTACK || item.hidden) continue;
      if (Math.abs((item.x + item.width / 2) - (player.x + player.width / 2)) < 90) {
        player.hidden = 1.4;
        item.hidden = true;
        state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.hideGain);
        state.score += SCORE.hide;
        farmer.searching = 1.4;
        return true;
      }
    }
    return false;
  }

  /**
   * One fixed step. `jump`, `slide` and `hide` are one-shot presses for this
   * frame; `slideHeld` keeps the turkey low. With `harmless` set (the title
   * screen's backdrop) things scroll but nothing touches the player.
   */
  function step(dt, jump, slide, hide, slideHeld, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3);

    const speed = scrollSpeed();
    // The scenery scrolls even on the title screen, so the farmyard is alive behind the panel.
    state.scrollPx += speed * dt;
    const stageNow = stageIndexFor(state.distance);
    if (stageNow !== state.stage) {
      state.stage = stageNow;
      state.score += SCORE.stageBonus;
      events |= EVENT_STAGE;
    }

    // --- The turkey -------------------------------------------------------
    if (player.hidden > 0) {
      player.hidden -= dt;
      // The haystack carries the turkey left with the scrolling world.
      player.x = Math.max(40, player.x - speed * dt);
      if (player.hidden <= 0) player.hidden = 0;
    } else {
      // Ease back to the running spot after hiding.
      if (player.x < TURKEY_X) player.x = Math.min(TURKEY_X, player.x + 420 * dt);
      if (jump && player.grounded) {
        player.vy = -TURKEY.jumpVelocity;
        player.grounded = false;
        events |= EVENT_JUMP;
      }
      if ((slide || slideHeld) && player.grounded && player.sliding <= 0) {
        player.sliding = TURKEY.slideTime;
        if (slide) events |= EVENT_SLIDE;
      }
      if (hide && tryHide()) events |= EVENT_HIDE;
      if (player.sliding > 0) {
        player.sliding -= dt;
        player.height = TURKEY.slideHeight;
        player.y = FIELD.groundY - player.height;
      } else {
        player.height = TURKEY.height;
      }
      if (!player.grounded) {
        player.vy += TURKEY.gravity * dt;
        player.y += player.vy * dt;
        if (player.y >= FIELD.groundY - player.height) {
          player.y = FIELD.groundY - player.height;
          player.vy = 0;
          player.grounded = true;
        }
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    player.runPhase += dt * (player.grounded ? speed / 34 : 4);

    // --- The farmer -------------------------------------------------------
    if (farmer.searching > 0) {
      farmer.searching -= dt;
    } else if (!harmless) {
      state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.recoverPerSecond * dt);
    }
    farmer.x = player.x - state.gap - 46;
    farmer.runPhase += dt * (farmer.searching > 0 ? 2 : speed / 34);

    // --- Spawning ---------------------------------------------------------
    if (!harmless) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnObstacle();
        state.spawnTimer += spawnInterval() * range(random, 1.0, 1.3);
      }
      state.pickupTimer -= dt;
      if (state.pickupTimer <= 0) {
        spawnPickup();
        state.pickupTimer += range(random, 1.6, 3.2);
      }
    } else if (state.spawnTimer > 0) {
      // The title screen still shows a lively farmyard scrolling past.
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnObstacle();
        state.spawnTimer += 1.4;
      }
    }

    // --- Items ------------------------------------------------------------
    const box = playerBox();
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      // Pumpkins roll: their spin is drawn in the renderer, but they travel
      // with the world — a faster pumpkin would close the gap to the
      // obstacle ahead of it and make the pair unjumpable.
      const itemSpeed = speed;
      item.x -= itemSpeed * dt;
      item.phase += dt * 3;
      if (item.x + item.width < -60) {
        item.active = false;
        continue;
      }
      if (harmless || player.hidden > 0) continue;
      if (isObstacle(item.kind)) {
        // A swinging knife's blade sweeps: its danger zone dips low only at the bottom of the swing.
        let hitbox = item;
        if (item.kind === KIND_KNIFE) {
          const swing = Math.sin(item.phase) * 0.9;
          const tipY = item.y + item.height + swing * 60;
          hitbox = { x: item.x + 2, y: Math.min(tipY - 40, item.y + item.height), width: item.width - 4, height: 46 };
          if (swing < -0.2) continue; // Blade swung up and away: no danger this moment.
        }
        if (item.kind === KIND_CLOTHESLINE) {
          // Only dangerous standing tall: sliding ducks clean under the line.
          if (player.sliding > 0 || !player.grounded) continue;
          hitbox = { x: item.x, y: item.y, width: item.width, height: 26 };
        }
        if (overlaps(box, hitbox) && player.invulnerable === 0) {
          state.lives -= 1;
          state.gap = Math.max(0, state.gap - FARMER.hitLoss);
          player.invulnerable = TURKEY.invulnerable;
          state.shake = 1;
          events |= EVENT_HIT;
          item.active = false;
          if (state.lives <= 0 || state.gap <= FARMER.caughtGap) {
            state.caught = true;
            events |= EVENT_CAUGHT;
            return events;
          }
        }
      } else if (!item.passed && overlaps(box, item)) {
        item.active = false;
        if (item.kind === KIND_CORN) {
          state.score += SCORE.corn;
          state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.cornGain);
          events |= EVENT_CORN;
        } else if (item.kind === KIND_PIE) {
          state.score += SCORE.pie;
          events |= EVENT_PIE;
        } else if (item.kind === KIND_FEATHER) {
          if (state.lives < LIVES) state.lives += 1;
          events |= EVENT_FEATHER;
        }
      }
    }

    // --- Distance and the escape ------------------------------------------
    if (!harmless) {
      const metres = speed * dt * METRES_PER_PIXEL;
      state.distance += metres;
      state.score += metres * SCORE.perMetre;
      if (state.distance >= ESCAPE_DISTANCE) {
        state.escaped = true;
        events |= EVENT_ESCAPED;
      }
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
