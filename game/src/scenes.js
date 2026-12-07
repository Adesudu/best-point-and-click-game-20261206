// scenes.js — the geography of Gullrock: where Wren may walk in each scene
// and every hotspot that answers back, with the verb its label promises.
// The story module decides what each hotspot does; this file only says
// where things are and what they are called as the night changes them.

export const SCENES = {
  shore: {
    name: "Gullrock Shore",
    walkBand: { minY: 430, maxY: 510, minX: 46, maxX: 914 },
    spawns: {
      start: { x: 470, y: 462 },
      fromCottage: { x: 664, y: 484 },
    },
  },
  cottage: {
    name: "The Keeper's Cottage",
    walkBand: { minY: 454, maxY: 514, minX: 44, maxX: 916 },
    spawns: {
      fromShore: { x: 120, y: 486 },
      fromLamp: { x: 856, y: 486 },
    },
  },
  lamp: {
    name: "The Lamp Room",
    walkBand: { minY: 460, maxY: 514, minX: 52, maxX: 908 },
    spawns: {
      fromCottage: { x: 836, y: 492 },
    },
  },
};

// Bram stands by the boat all evening; Miso rules the rug.
export const BRAM_AT = { x: 338, y: 458 };
export const CAT_AT = { x: 408, y: 502 };

function spot(id, scene, rect, verb, label, walkTo, extra = {}) {
  return { id, scene, ...rect, verb, label, walkTo, ...extra };
}

export const HOTSPOTS = [
  // ------------------------------------------------------------- shore ---
  spot("bram", "shore", { x: 306, y: 302, w: 68, h: 158 }, "Talk to", "old Bram",
    { x: 392, y: 478 }),
  spot("rowboat", "shore", { x: 132, y: 412, w: 232, h: 60 }, "Search", "the rowboat",
    { x: 262, y: 496 }),
  spot("toolbox", "shore", { x: 368, y: 438, w: 80, h: 44 }, "Open", "Bram's toolbox",
    { x: 408, y: 502 }),
  spot("tidepools", "shore", { x: 36, y: 474, w: 258, h: 52 }, "Look at", "the tide pools",
    { x: 150, y: 500 }),
  spot("cottageDoor", "shore", { x: 676, y: 384, w: 62, h: 94 }, "Go into", "the cottage",
    { x: 700, y: 486 }, { exit: { to: "cottage", spawn: "fromShore" } }),
  spot("cottageWindow", "shore", { x: 610, y: 372, w: 56, h: 62 }, "Look through", "the cottage window",
    { x: 636, y: 484 }),
  spot("greatLamp", "shore", { x: 770, y: 36, w: 72, h: 78 }, "Look up at", "the great lamp",
    { x: 806, y: 486 }),
  spot("mailBoat", "shore", { x: 540, y: 258, w: 400, h: 56 }, "Look out at", "the mail boat",
    null),
  spot("sea", "shore", { x: 0, y: 312, w: 540, h: 96 }, "Look out at", "the rising sea",
    null),

  // ----------------------------------------------------------- cottage ---
  spot("shoreDoor", "cottage", { x: 12, y: 190, w: 86, h: 262 }, "Go out to", "the shore",
    { x: 104, y: 488 }, { exit: { to: "shore", spawn: "fromCottage" } }),
  spot("stove", "cottage", { x: 100, y: 292, w: 168, h: 162 }, "Look at", "the cold stove",
    { x: 176, y: 478 }),
  spot("matches", "cottage", { x: 106, y: 252, w: 56, h: 34 }, "Take", "the matches",
    { x: 150, y: 478 }),
  spot("tableNote", "cottage", { x: 296, y: 356, w: 196, h: 52 }, "Read", "Bram's note",
    { x: 392, y: 478 }),
  spot("coat", "cottage", { x: 558, y: 188, w: 92, h: 196 }, "Search", "Bram's coat",
    { x: 606, y: 482 }),
  spot("drawer", "cottage", { x: 650, y: 394, w: 130, h: 92 }, "Open", "the wick drawer",
    { x: 712, y: 498 }),
  spot("cabinet", "cottage", { x: 650, y: 268, w: 130, h: 124 }, "Look at", "the cabinet and clock",
    { x: 712, y: 498 }),
  spot("barrel", "cottage", { x: 780, y: 330, w: 98, h: 138 }, "Use", "the oil barrel",
    { x: 820, y: 494 }),
  spot("oilCanFloor", "cottage", { x: 730, y: 404, w: 62, h: 74 }, "Take", "the oil can",
    { x: 756, y: 496 }),
  spot("cat", "cottage", { x: 360, y: 432, w: 96, h: 76 }, "Pet", "Miso the cat",
    { x: 352, y: 504 }),
  spot("window", "cottage", { x: 430, y: 98, w: 144, h: 164 }, "Look out of", "the window",
    { x: 500, y: 480 }),
  spot("stairDoor", "cottage", { x: 888, y: 174, w: 68, h: 280 }, "Go up to", "the lamp room",
    { x: 874, y: 488 }, { exit: { to: "lamp", spawn: "fromCottage" } }),

  // ---------------------------------------------------------- lamp room ---
  spot("greatLens", "lamp", { x: 380, y: 128, w: 200, h: 266 }, "Tend", "the great lamp",
    { x: 480, y: 498 }),
  spot("logbook", "lamp", { x: 72, y: 358, w: 188, h: 52 }, "Read", "the keeper's logbook",
    { x: 168, y: 488 }),
  spot("barometer", "lamp", { x: 112, y: 230, w: 76, h: 76 }, "Look at", "the barometer",
    { x: 150, y: 486 }),
  spot("oilShelf", "lamp", { x: 694, y: 296, w: 200, h: 66 }, "Look at", "the oil shelf",
    { x: 792, y: 488 }),
  spot("lampWindow", "lamp", { x: 30, y: 48, w: 900, h: 200 }, "Look out at", "the storm",
    null),
  spot("stairHatch", "lamp", { x: 790, y: 456, w: 170, h: 84 }, "Go down to", "the cottage",
    { x: 852, y: 500 }, { exit: { to: "cottage", spawn: "fromLamp" } }),
];

// Some labels change with the story: a locked drawer, a taken can, a lit lamp.
export function hotspotLabel(hotspot, state) {
  const f = state.flags;
  switch (hotspot.id) {
    case "drawer":
      if (f.wickTaken) return { verb: "Look into", name: "the wick drawer" };
      if (f.drawerOpen) return { verb: "Take", name: "the spare wick" };
      return { verb: "Open", name: "the locked wick drawer" };
    case "oilCanFloor":
      return f.canTaken ? null : { verb: "Take", name: "the oil can" };
    case "matches":
      return state.inventory.includes("dampMatches")
        ? { verb: "Look at", name: "the mantel" }
        : { verb: "Take", name: "the matches" };
    case "rowboat":
      return f.spectaclesTaken
        ? { verb: "Look at", name: "the rowboat" }
        : { verb: "Search", name: "the rowboat" };
    case "toolbox":
      return state.inventory.includes("wrench")
        ? { verb: "Look into", name: "Bram's toolbox" }
        : { verb: "Open", name: "Bram's toolbox" };
    case "coat":
      return f.coatSearched
        ? { verb: "Look at", name: "Bram's coat" }
        : { verb: "Search", name: "Bram's coat pockets" };
    case "barrel":
      if (f.canFilled) return { verb: "Look at", name: "the oil barrel" };
      if (f.tapFixed) return { verb: "Fill the can at", name: "the oil barrel" };
      return { verb: "Use", name: "the oil barrel" };
    case "greatLens":
      if (f.lampLit) return { verb: "Admire", name: "the burning lamp" };
      return { verb: "Tend", name: "the great lamp" };
    case "greatLamp":
      return f.lampLit
        ? { verb: "Look up at", name: "the turning light" }
        : { verb: "Look up at", name: "the dark lamp" };
    case "bram":
      return f.lampLit
        ? { verb: "Talk to", name: "Bram, keeper again" }
        : { verb: "Talk to", name: "old Bram" };
    default:
      return { verb: hotspot.verb, name: hotspot.label };
  }
}

export function hotspotsIn(sceneId, state) {
  return HOTSPOTS.filter(
    (h) => h.scene === sceneId && hotspotLabel(h, state) !== null,
  );
}

// Topmost hotspot under a point: later definitions win, except the wide
// background views (sea, storm) which always sit underneath.
const BACKGROUND_SPOTS = new Set(["sea", "mailBoat", "lampWindow"]);

export function hotspotAt(sceneId, state, x, y) {
  const spots = hotspotsIn(sceneId, state);
  let background = null;
  for (let i = spots.length - 1; i >= 0; i--) {
    const h = spots[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
      if (BACKGROUND_SPOTS.has(h.id)) {
        if (!background) background = h;
        continue;
      }
      return h;
    }
  }
  return background;
}

// Keep a walk target inside the scene's floor, shrinking Wren with depth.
export function clampWalk(sceneId, x, y) {
  const band = SCENES[sceneId].walkBand;
  return {
    x: Math.max(band.minX, Math.min(band.maxX, x)),
    y: Math.max(band.minY, Math.min(band.maxY, y)),
  };
}

export function actorScale(sceneId, y) {
  const band = SCENES[sceneId].walkBand;
  const depth = (y - band.minY) / (band.maxY - band.minY);
  return 0.8 + depth * 0.3;
}
