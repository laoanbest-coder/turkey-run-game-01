// Gobble's Great Escape — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The turkey runs at a fixed screen x; the world scrolls past it. */
export const TURKEY_X = 300;

export const TURKEY = {
  width: 64,
  height: 62,
  slideHeight: 34,
  jumpVelocity: 980,
  gravity: 2700,
  slideTime: 0.5,
  invulnerable: 1.6,
};

/** The farmer chases from behind. `gap` is the pixel distance between the
 *  farmer's front and the turkey's back; 0 means he has caught the turkey. */
export const FARMER = {
  startGap: 230,
  maxGap: 260,
  caughtGap: 42,
  hitLoss: 58,
  cornGain: 5,
  hideGain: 70,
  recoverPerSecond: 9,
};

export const LIVES = 3;

/** Distance in metres at which each stage begins; the last one is the forest gate. */
export const STAGES = [
  { name: 'Farmyard', start: 0, speed: 330, spawn: 1.15 },
  { name: 'The Barn', start: 500, speed: 390, spawn: 0.95 },
  { name: 'The Kitchen', start: 1100, speed: 450, spawn: 0.86 },
];
export const ESCAPE_DISTANCE = 1700;

/** Metres the turkey covers per pixel of scroll. */
export const METRES_PER_PIXEL = 0.055;

export const OBSTACLE = {
  /** Seconds between spawns shrink as the run goes on. */
  minInterval: 0.95,
  intervalShrinkPerMetre: 0.00012,
};

export const SCORE = {
  perMetre: 1,
  corn: 25,
  pie: 50,
  feather: 0,
  hide: 15,
  stageBonus: 250,
};

/** How many obstacles, pickups and effects can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 48;

export const PALETTE = {
  backdrop: '#241608',
  // Farmyard dawn.
  skyTop: '#f7b267',
  skyBottom: '#f4845f',
  sun: '#ffe9a8',
  hillFar: '#b5651d',
  hillNear: '#8a4b2a',
  ground: '#7a4a21',
  groundTop: '#a06a35',
  grass: '#c98a3d',
  // The Barn.
  barnSkyTop: '#6b3f22',
  barnSkyBottom: '#3d2412',
  barnGround: '#4a2c14',
  barnGroundTop: '#6b4423',
  beam: '#2e1a0c',
  // The Kitchen.
  kitchenSkyTop: '#8a5a3b',
  kitchenSkyBottom: '#5a3a28',
  kitchenGround: '#6e4a30',
  kitchenGroundTop: '#8a6238',
  tile: '#d9c9a8',
  // Characters and props.
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  tail: ['#c96f2e', '#e8a33c', '#a83c2a', '#d2691e', '#7a3b1e'],
  turkeyHead: '#e8e0d0',
  turkeyBeak: '#e8a33c',
  wattle: '#e5534b',
  turkeyLeg: '#e8a33c',
  farmerShirt: '#4a6fa5',
  farmerOveralls: '#3b5a8a',
  farmerSkin: '#e8b98a',
  farmerHat: '#d9c25a',
  farmerBoot: '#4a2c14',
  knifeBlade: '#dfe3ea',
  knifeHandle: '#3a2a1a',
  fence: '#8a6238',
  hay: '#e8c25a',
  hayDark: '#c9a13c',
  pumpkin: '#e8722a',
  pumpkinDark: '#b85a1e',
  corn: '#f2c94c',
  cornHusk: '#7a9a4a',
  pie: '#c96f2e',
  oven: '#3a3a40',
  ovenDoor: '#1a1a1e',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  pot: '#5a5a62',
  panel: 'rgba(32, 18, 6, 0.88)',
  panelEdge: '#e8a33c',
  text: '#fff3dc',
  muted: '#e8c9a0',
  danger: '#ff6b4a',
  good: '#9ad06b',
  heart: '#e5534b',
  heartEmpty: '#5a3a28',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobbles-great-escape.best';
