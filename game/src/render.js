// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the
// margin filled with the backdrop colour. Every figure is drawn from flat
// canvas shapes in one coherent autumn palette: the turkey, the farmer, the
// farmyard, the barn, the kitchen, the oven and the carving knives. Text
// that holds a number is rebuilt only when the number changes, so a frame
// allocates nothing.
import { FIELD, FONT, LIVES, PALETTE, STAGES } from './config.js';
import {
  KIND_CLOTHESLINE, KIND_CORN, KIND_FENCE, KIND_FEATHER, KIND_HAYBALE,
  KIND_HAYSTACK, KIND_KNIFE, KIND_OVEN, KIND_PIE, KIND_POT, KIND_PUMPKIN,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

const PANEL = { width: 680, top: 150, line: 34, bottom: 78 };
const HEART_SIZE = 22;
const HEART_GAP = 8;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const distanceLabel = cachedLabel('');
  const bestLabel = cachedLabel('Best ');
  const finalLabel = cachedLabel('Score ');
  const finalDistanceLabel = cachedLabel('Ran ');
  let scrollX = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, bold) {
    const key = size + (bold ? 'b' : '');
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  // --- Scenery ------------------------------------------------------------

  function drawSky(stage) {
    let top = PALETTE.skyTop;
    let bottom = PALETTE.skyBottom;
    if (stage === 1) { top = PALETTE.barnSkyTop; bottom = PALETTE.barnSkyBottom; }
    if (stage === 2) { top = PALETTE.kitchenSkyTop; bottom = PALETTE.kitchenSkyBottom; }
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    if (stage === 0) {
      // Low autumn sun and slow clouds over the farmyard.
      context.fillStyle = PALETTE.sun;
      context.beginPath();
      context.arc(1050, 130, 52, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(255, 243, 220, 0.85)';
      for (let i = 0; i < 3; i += 1) {
        const cx = ((i * 430 + 180 - scrollX * 0.12) % 1500 + 1500) % 1500 - 110;
        const cy = 90 + i * 46;
        context.beginPath();
        context.ellipse(cx, cy, 74, 22, 0, 0, Math.PI * 2);
        context.ellipse(cx + 46, cy + 8, 52, 18, 0, 0, Math.PI * 2);
        context.fill();
      }
    }
  }

  function drawHills(stage) {
    if (stage === 0) {
      context.fillStyle = PALETTE.hillFar;
      context.beginPath();
      context.moveTo(0, FIELD.groundY);
      for (let x = 0; x <= FIELD.width; x += 80) {
        context.lineTo(x, FIELD.groundY - 90 - Math.sin((x + scrollX * 0.3) * 0.004) * 36);
      }
      context.lineTo(FIELD.width, FIELD.groundY);
      context.closePath();
      context.fill();
      // A red barn on the far hill.
      const bx = ((900 - scrollX * 0.3) % 1600 + 1600) % 1600 - 160;
      context.fillStyle = '#a83c2a';
      context.fillRect(bx, FIELD.groundY - 150, 120, 92);
      context.fillStyle = '#7a2a1e';
      context.beginPath();
      context.moveTo(bx - 10, FIELD.groundY - 150);
      context.lineTo(bx + 60, FIELD.groundY - 196);
      context.lineTo(bx + 130, FIELD.groundY - 150);
      context.closePath();
      context.fill();
      context.fillStyle = '#fff3dc';
      context.fillRect(bx + 48, FIELD.groundY - 108, 24, 50);
    } else if (stage === 1) {
      // Barn beams overhead.
      context.fillStyle = PALETTE.beam;
      for (let i = 0; i < 5; i += 1) {
        const bx = ((i * 320 - scrollX * 0.6) % 1600 + 1600) % 1600 - 160;
        context.fillRect(bx, 0, 26, FIELD.groundY);
      }
      context.fillRect(0, 96, FIELD.width, 18);
    } else {
      // Kitchen window light and a shelf with jars.
      context.fillStyle = 'rgba(255, 233, 168, 0.16)';
      context.fillRect(120, 60, 260, 200);
      context.fillStyle = PALETTE.tile;
      context.fillRect(120, 60, 260, 200);
      context.strokeStyle = '#8a6a45';
      context.lineWidth = 6;
      context.strokeRect(120, 60, 260, 200);
      context.beginPath();
      context.moveTo(250, 60);
      context.lineTo(250, 260);
      context.moveTo(120, 160);
      context.lineTo(380, 160);
      context.stroke();
      context.fillStyle = '#7a4a21';
      context.fillRect(60, 300, 300, 14);
      for (let i = 0; i < 3; i += 1) {
        context.fillStyle = ['#a83c2a', '#4a6fa5', '#7a9a4a'][i];
        context.fillRect(84 + i * 96, 258, 44, 42);
      }
    }
  }

  function drawGround(state) {
    const stage = state.stage;
    let ground = PALETTE.ground;
    let top = PALETTE.groundTop;
    if (stage === 1) { ground = PALETTE.barnGround; top = PALETTE.barnGroundTop; }
    if (stage === 2) { ground = PALETTE.kitchenGround; top = PALETTE.kitchenGroundTop; }
    context.fillStyle = ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = top;
    context.fillRect(0, FIELD.groundY, FIELD.width, 10);
    if (stage === 0) {
      // Grass tufts and fence posts scrolling past.
      context.fillStyle = PALETTE.grass;
      for (let i = 0; i < 26; i += 1) {
        const gx = ((i * 197 - scrollX) % 1400 + 1400) % 1400 - 60;
        context.fillRect(gx, FIELD.groundY + 26 + (i % 4) * 18, 16, 5);
      }
      context.fillStyle = PALETTE.fence;
      for (let i = 0; i < 9; i += 1) {
        const fx = ((i * 180 - scrollX) % 1600 + 1600) % 1600 - 80;
        context.fillRect(fx, FIELD.groundY - 44, 10, 44);
      }
      context.fillRect(0, FIELD.groundY - 34, FIELD.width, 6);
      context.fillRect(0, FIELD.groundY - 14, FIELD.width, 6);
    } else if (stage === 1) {
      context.fillStyle = PALETTE.hayDark;
      for (let i = 0; i < 20; i += 1) {
        const sx = ((i * 233 - scrollX) % 1400 + 1400) % 1400 - 60;
        context.fillRect(sx, FIELD.groundY + 30 + (i % 3) * 24, 26, 4);
      }
    } else {
      context.fillStyle = PALETTE.tile;
      for (let x = 0; x < FIELD.width; x += 64) {
        context.fillRect(x + 2, FIELD.groundY + 40, 60, 4);
      }
    }
  }

  // --- Characters and props -----------------------------------------------

  /** The turkey: a round brown body under a fan of five tail feathers, a
   *  small head, an orange beak and a red wattle, legs pumping as it runs. */
  function drawTurkey(player) {
    const cx = player.x + player.width / 2;
    const base = player.y + player.height;
    const bob = player.grounded ? Math.sin(player.runPhase * 2) * 2 : 0;
    const legSwing = player.grounded ? Math.sin(player.runPhase * 2) * 9 : 6;
    // Legs.
    context.strokeStyle = PALETTE.turkeyLeg;
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(cx - 10, base - 8);
    context.lineTo(cx - 10 + legSwing, base + 2);
    context.moveTo(cx + 10, base - 8);
    context.lineTo(cx + 10 - legSwing, base + 2);
    context.stroke();
    // Tail fan.
    for (let index = 0; index < 5; index += 1) {
      const angle = -Math.PI * 0.85 + (index * Math.PI * 0.7) / 4;
      const tx = cx - 14 + Math.cos(angle) * 30;
      const ty = base - 26 + Math.sin(angle) * 30;
      context.fillStyle = PALETTE.tail[index];
      context.beginPath();
      context.ellipse(tx, ty, 12, 24, angle + Math.PI / 2, 0, Math.PI * 2);
      context.fill();
    }
    // Body and wing.
    context.fillStyle = PALETTE.turkeyBody;
    context.beginPath();
    context.ellipse(cx, base - 22 + bob, 30, 26, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.turkeyWing;
    context.beginPath();
    context.ellipse(cx - 6, base - 20 + bob, 18, 13, -0.4, 0, Math.PI * 2);
    context.fill();
    if (player.sliding <= 0) {
      // Head, beak and wattle, held high while running.
      const hx = cx + 22;
      const hy = base - 52 + bob;
      context.fillStyle = PALETTE.turkeyHead;
      context.beginPath();
      context.arc(hx, hy, 11, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.turkeyBeak;
      context.beginPath();
      context.moveTo(hx + 8, hy - 2);
      context.lineTo(hx + 20, hy + 2);
      context.lineTo(hx + 8, hy + 6);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.wattle;
      context.beginPath();
      context.ellipse(hx + 6, hy + 10, 4, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#241608';
      context.beginPath();
      context.arc(hx + 4, hy - 3, 2, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** The farmer: straw hat, blue overalls, boots, and the carving knife in
   *  his raised hand. He runs with the same gait as the turkey, behind it. */
  function drawFarmer(farmer, searching) {
    const cx = farmer.x + 26;
    const base = FIELD.groundY;
    const legSwing = searching ? 0 : Math.sin(farmer.runPhase * 2) * 10;
    context.strokeStyle = PALETTE.farmerBoot;
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(cx - 8, base - 26);
    context.lineTo(cx - 8 + legSwing, base);
    context.moveTo(cx + 8, base - 26);
    context.lineTo(cx + 8 - legSwing, base);
    context.stroke();
    // Overalls and shirt.
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(cx - 16, base - 62, 32, 38);
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(cx - 18, base - 84, 36, 26);
    // Arm raised with the knife, or shading his eyes while searching.
    context.strokeStyle = PALETTE.farmerShirt;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(cx + 14, base - 78);
    if (searching) {
      context.lineTo(cx + 26, base - 96);
      context.lineTo(cx + 10, base - 100);
    } else {
      context.lineTo(cx + 30, base - 108);
    }
    context.stroke();
    if (!searching) {
      // The carving knife, blade up.
      context.fillStyle = PALETTE.knifeBlade;
      context.beginPath();
      context.moveTo(cx + 30, base - 108);
      context.lineTo(cx + 44, base - 132);
      context.lineTo(cx + 48, base - 106);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.knifeHandle;
      context.fillRect(cx + 28, base - 108, 8, 12);
    }
    // Head and straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath();
    context.arc(cx, base - 94, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath();
    context.ellipse(cx, base - 102, 22, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.fillRect(cx - 11, base - 114, 22, 12);
    // Angry brows.
    context.strokeStyle = '#241608';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(cx + 2, base - 98);
    context.lineTo(cx + 10, base - 95);
    context.stroke();
  }

  function drawKnife(item) {
    const swing = Math.sin(item.phase) * 0.9;
    const pivotX = item.x + item.width / 2;
    const pivotY = item.y - 40;
    const tipX = pivotX + Math.sin(swing) * 70;
    const tipY = pivotY + Math.cos(swing) * 150;
    context.strokeStyle = '#8a6a45';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(pivotX, 0);
    context.lineTo(pivotX, pivotY);
    context.stroke();
    // Blade from the pivot toward the swinging tip.
    const dx = tipX - pivotX;
    const dy = tipY - pivotY;
    const len = Math.hypot(dx, dy);
    const nx = (-dy / len) * 9;
    const ny = (dx / len) * 9;
    context.fillStyle = PALETTE.knifeBlade;
    context.beginPath();
    context.moveTo(pivotX + nx, pivotY + ny);
    context.lineTo(tipX + nx * 0.4, tipY + ny * 0.4);
    context.lineTo(tipX, tipY);
    context.lineTo(tipX - nx * 0.4, tipY - ny * 0.4);
    context.lineTo(pivotX - nx, pivotY - ny);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.knifeHandle;
    context.fillRect(pivotX - 7, pivotY - 26, 14, 28);
  }

  function drawItem(item) {
    const x = item.x;
    const y = item.y;
    if (item.kind === KIND_FENCE) {
      context.fillStyle = PALETTE.fence;
      context.fillRect(x, y, 8, item.height);
      context.fillRect(x + item.width - 8, y, 8, item.height);
      context.fillRect(x - 6, y + 8, item.width + 12, 7);
      context.fillRect(x - 6, y + 26, item.width + 12, 7);
    } else if (item.kind === KIND_HAYBALE) {
      context.fillStyle = PALETTE.hay;
      roundRect(x, y, item.width, item.height, 10);
      context.fill();
      context.strokeStyle = PALETTE.hayDark;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x + item.width / 2, y + item.height / 2, 14, 0, Math.PI * 2);
      context.stroke();
      context.beginPath();
      context.moveTo(x + 8, y + 10);
      context.lineTo(x + item.width - 8, y + 10);
      context.moveTo(x + 8, y + item.height - 10);
      context.lineTo(x + item.width - 8, y + item.height - 10);
      context.stroke();
    } else if (item.kind === KIND_PUMPKIN) {
      const roll = item.phase;
      context.fillStyle = PALETTE.pumpkin;
      context.beginPath();
      context.arc(x + item.width / 2, y + item.height / 2, 25, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.pumpkinDark;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x + item.width / 2, y + 4);
      context.quadraticCurveTo(x + item.width / 2 + Math.sin(roll) * 10, y + item.height / 2, x + item.width / 2, y + item.height - 4);
      context.moveTo(x + item.width / 2 - 12, y + 10);
      context.quadraticCurveTo(x + item.width / 2 - 16, y + item.height / 2, x + item.width / 2 - 12, y + item.height - 10);
      context.moveTo(x + item.width / 2 + 12, y + 10);
      context.quadraticCurveTo(x + item.width / 2 + 16, y + item.height / 2, x + item.width / 2 + 12, y + item.height - 10);
      context.stroke();
      context.fillStyle = '#4a6b2a';
      context.fillRect(x + item.width / 2 - 3, y - 6, 6, 10);
    } else if (item.kind === KIND_CLOTHESLINE) {
      context.fillStyle = PALETTE.fence;
      context.fillRect(x, y - 40, 6, 76);
      context.fillRect(x + item.width - 6, y - 40, 6, 76);
      context.strokeStyle = '#e8e0d0';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + item.width, y);
      context.stroke();
      context.fillStyle = '#e5534b';
      context.fillRect(x + 4, y, 8, 12);
      context.fillStyle = '#4a6fa5';
      context.fillRect(x + item.width - 12, y, 8, 12);
    } else if (item.kind === KIND_KNIFE) {
      drawKnife(item);
    } else if (item.kind === KIND_OVEN) {
      context.fillStyle = PALETTE.oven;
      roundRect(x, y, item.width, item.height, 8);
      context.fill();
      context.fillStyle = PALETTE.ovenDoor;
      roundRect(x + 12, y + 26, item.width - 24, 56, 4);
      context.fill();
      // Fire glowing in the oven window.
      const flicker = 0.7 + Math.sin(item.phase * 2) * 0.3;
      context.fillStyle = PALETTE.fire;
      context.globalAlpha = flicker;
      context.beginPath();
      context.ellipse(x + item.width / 2, y + 54, 30, 16, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.fireCore;
      context.beginPath();
      context.ellipse(x + item.width / 2, y + 58, 16, 9, 0, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
      context.fillStyle = '#8a8a92';
      context.fillRect(x + 14, y + 8, item.width - 28, 8);
      context.fillStyle = '#e5534b';
      context.beginPath();
      context.arc(x + 20, y + 12, 4, 0, Math.PI * 2);
      context.fill();
    } else if (item.kind === KIND_POT) {
      context.fillStyle = PALETTE.pot;
      roundRect(x, y, item.width, item.height, 8);
      context.fill();
      context.fillStyle = '#3a3a40';
      context.fillRect(x - 6, y + 6, 8, 10);
      context.fillRect(x + item.width - 2, y + 6, 8, 10);
      context.fillStyle = 'rgba(255, 255, 255, 0.35)';
      context.fillRect(x + 8, y + 4, item.width - 16, 5);
    } else if (item.kind === KIND_HAYSTACK) {
      // A hiding place: a tall golden stack, with a dark opening while the turkey is inside.
      context.fillStyle = PALETTE.hay;
      context.beginPath();
      context.moveTo(x, y + item.height);
      context.quadraticCurveTo(x + 6, y + 8, x + item.width / 2, y);
      context.quadraticCurveTo(x + item.width - 6, y + 8, x + item.width, y + item.height);
      context.closePath();
      context.fill();
      context.strokeStyle = PALETTE.hayDark;
      context.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        context.beginPath();
        context.moveTo(x + 14 + i * 20, y + item.height - 6);
        context.quadraticCurveTo(x + 18 + i * 20, y + 30, x + 24 + i * 20, y + 12);
        context.stroke();
      }
      if (item.hidden) {
        context.fillStyle = '#241608';
        context.beginPath();
        context.ellipse(x + item.width / 2, y + item.height - 18, 22, 16, 0, 0, Math.PI * 2);
        context.fill();
      } else {
        text('HIDE', x + item.width / 2, y - 12, 15, PALETTE.text, 'center', true);
      }
    } else if (item.kind === KIND_CORN) {
      const bobY = y + Math.sin(item.phase) * 4;
      context.fillStyle = PALETTE.corn;
      context.beginPath();
      context.ellipse(x + 15, bobY + 15, 10, 15, 0.2, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.cornHusk;
      context.beginPath();
      context.moveTo(x + 6, bobY + 22);
      context.lineTo(x + 2, bobY + 34);
      context.lineTo(x + 14, bobY + 28);
      context.closePath();
      context.fill();
      context.fillStyle = '#d9a83c';
      for (let i = 0; i < 3; i += 1) {
        context.fillRect(x + 9 + i * 5, bobY + 6, 2, 18);
      }
    } else if (item.kind === KIND_PIE) {
      const bobY = y + Math.sin(item.phase) * 4;
      context.fillStyle = PALETTE.pie;
      context.beginPath();
      context.moveTo(x + 17, bobY + 17);
      context.lineTo(x + 2, bobY + 30);
      context.lineTo(x + 32, bobY + 30);
      context.closePath();
      context.fill();
      context.fillStyle = '#e8a33c';
      context.beginPath();
      context.arc(x + 17, bobY + 17, 15, Math.PI, 0);
      context.fill();
    } else if (item.kind === KIND_FEATHER) {
      const bobY = y + Math.sin(item.phase) * 5;
      context.fillStyle = '#fff3dc';
      context.beginPath();
      context.ellipse(x + 17, bobY + 17, 7, 15, 0.4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.wattle;
      context.beginPath();
      context.ellipse(x + 17, bobY + 17, 3, 10, 0.4, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHeart(x, y, filled) {
    context.fillStyle = filled ? PALETTE.heart : PALETTE.heartEmpty;
    context.beginPath();
    context.moveTo(x + HEART_SIZE / 2, y + HEART_SIZE * 0.85);
    context.bezierCurveTo(x, y + HEART_SIZE * 0.45, x + HEART_SIZE * 0.12, y, x + HEART_SIZE * 0.32, y + HEART_SIZE * 0.2);
    context.bezierCurveTo(x + HEART_SIZE * 0.42, y + HEART_SIZE * 0.08, x + HEART_SIZE / 2, y + HEART_SIZE * 0.2, x + HEART_SIZE / 2, y + HEART_SIZE * 0.28);
    context.bezierCurveTo(x + HEART_SIZE / 2, y + HEART_SIZE * 0.2, x + HEART_SIZE * 0.58, y + HEART_SIZE * 0.08, x + HEART_SIZE * 0.68, y + HEART_SIZE * 0.2);
    context.bezierCurveTo(x + HEART_SIZE * 0.88, y, x + HEART_SIZE, y + HEART_SIZE * 0.45, x + HEART_SIZE / 2, y + HEART_SIZE * 0.85);
    context.closePath();
    context.fill();
  }

  function drawHud(state, muted) {
    context.textBaseline = 'top';
    // A dark strip keeps the HUD readable over any stage.
    context.fillStyle = 'rgba(20, 12, 4, 0.55)';
    context.fillRect(0, 0, FIELD.width, 64);
    text(scoreLabel(Math.floor(state.score)), 24, 16, 30, PALETTE.text, 'left', true);
    text(distanceLabel(`${Math.floor(state.distance)} m  ·  ${STAGES[state.stage].name}`), FIELD.width / 2, 18, 26, PALETTE.text, 'center', true);
    const firstHeart = FIELD.width - 24 - LIVES * (HEART_SIZE + HEART_GAP) + HEART_GAP;
    text('Lives', firstHeart - 14, 18, 24, PALETTE.text, 'right', true);
    for (let life = 0; life < LIVES; life += 1) {
      drawHeart(firstHeart + life * (HEART_SIZE + HEART_GAP), 18, life < state.lives);
    }
    // The farmer meter: how far behind the turkey Farmer Bram is.
    const barX = 24;
    const barY = FIELD.height - 34;
    const barW = 260;
    const barH = 14;
    text('FARMER', barX, barY - 24, 15, PALETTE.danger, 'left', true);
    context.fillStyle = 'rgba(20, 12, 4, 0.6)';
    roundRect(barX, barY, barW, barH, 7);
    context.fill();
    const gapFraction = Math.max(0, Math.min(1, state.gap / 260));
    context.fillStyle = gapFraction > 0.5 ? PALETTE.good : gapFraction > 0.25 ? PALETTE.fire : PALETTE.danger;
    if (gapFraction > 0) {
      roundRect(barX + 2, barY + 2, (barW - 4) * gapFraction, barH - 4, 5);
      context.fill();
    }
    text(state.gap <= 60 ? 'HE IS RIGHT BEHIND YOU!' : 'Keep running!', barX + barW + 14, barY - 2, 16, PALETTE.danger, 'left', true);
    if (muted) text('Muted (M)', FIELD.width - 24, FIELD.height - 30, 15, PALETTE.muted, 'right');
    context.textBaseline = 'alphabetic';
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(x, y, PANEL.width, height, 16);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 46, PALETTE.text, 'center', true);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center', true);
  }

  const TITLE_LINES = [
    'Thanksgiving morning. Farmer Bram is sharpening the carving knife.',
    'Run the farmyard, the barn and the kitchen — reach the Wild Forest!',
    'Jump fences, hay bales and pumpkins. Slide under the washing line.',
    'Dodge the swinging knives. Never let the oven catch you.',
    'Duck into a haystack with Down or H to hide while he searches.',
    'Space / Up / click to jump · Down to slide · H to hide · P to pause',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits for no turkey.'];
  const OVER_LINES = ['', '', ''];
  const ESCAPED_LINES = ['', '', ''];

  /** Paint one frame: the field, the farmer, the turkey, then the HUD or a panel. */
  function draw(state, screen, best, muted) {
    scrollX = state.scrollPx;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 10 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 8 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSky(state.stage);
    drawHills(state.stage);
    drawGround(state);
    const items = state.items;
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      drawItem(item);
    }
    // The farmer is drawn before the turkey so the turkey reads in front.
    drawFarmer(state.farmer, state.farmer.searching > 0);
    const player = state.player;
    // Blink while invulnerable after a hit; hidden inside the haystack.
    if (player.hidden <= 0 && (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1)) {
      drawTurkey(player);
    }
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[6] = bestLabel(best);
      drawPanel("Gobble's Great Escape", TITLE_LINES, 'Press Space or click to run for your life');
      return;
    }
    drawHud(state, muted);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    } else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(Math.floor(state.score));
      OVER_LINES[1] = finalDistanceLabel(`${Math.floor(state.distance)} m through ${STAGES[state.stage].name}`);
      OVER_LINES[2] = bestLabel(best);
      drawPanel('Caught for dinner!', OVER_LINES, 'Press Space or click to run again');
    } else if (screen === SCREEN_ESCAPED) {
      ESCAPED_LINES[0] = finalLabel(Math.floor(state.score));
      ESCAPED_LINES[1] = finalDistanceLabel(`${Math.floor(state.distance)} m — all the way to the Wild Forest`);
      ESCAPED_LINES[2] = bestLabel(best);
      drawPanel('ESCAPED! You made it!', ESCAPED_LINES, 'Press Space or click to run again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
