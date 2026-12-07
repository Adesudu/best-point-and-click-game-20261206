// state.js — everything the night remembers: where Wren stands, what she
// carries, which puzzle threads are tied off, and how the evening is scored.
// The story module reads and writes flags; the painters only read them.

export const ITEMS = {
  brassKey: {
    name: "brass key",
    look: "A small brass key, warm from Bram's coat pocket. It smells faintly of pipe smoke and paraffin.",
  },
  spareWick: {
    name: "spare wick",
    look: "A fresh cotton wick, trimmed and ready, folded in brown paper. Bram keeps them like other men keep love letters.",
  },
  oilCanEmpty: {
    name: "oil can (empty)",
    look: "The lamp's oil can. Empty enough to ring when you shake it — and the great lamp drinks deep.",
  },
  oilCanFull: {
    name: "oil can (full)",
    look: "Full to the brim with golden lamp oil. Heavy, sloshing, and exactly what the dark lamp is thirsting for.",
  },
  wrench: {
    name: "wrench",
    look: "Bram's good wrench, heavy as a promise. If something on Gullrock won't turn, this is what argues with it.",
  },
  dampMatches: {
    name: "damp matches",
    look: "A box of matches swollen with sea-damp. The heads crumble at a touch. No flame will come from these tonight.",
  },
  spectacles: {
    name: "Bram's spectacles",
    look: "Bram's spectacles, one arm mended with twine. Without them the old keeper squints at the world like it owes him money.",
  },
  stormLighter: {
    name: "storm lighter",
    look: "Bram's brass storm lighter. It has lit pipes in gales that tore roofs off. It will light a lamp.",
  },
};

export function freshState() {
  return {
    scene: "shore",
    wren: { x: 470, y: 452, facing: 1, walking: false },
    inventory: [],
    selected: null,
    flags: {
      metBram: false,
      heardNeeds: false,
      spectaclesTaken: false,
      spectaclesGiven: false,
      lighterGiven: false,
      matchesKnown: false,
      askedFlame: false,
      coatSearched: false,
      drawerOpen: false,
      wickTaken: false,
      canTaken: false,
      toolboxOpened: false,
      tapFixed: false,
      canFilled: false,
      wickFitted: false,
      oilPoured: false,
      lampLit: false,
      catPetted: 0,
      logbookRead: false,
      noteRead: false,
    },
    stats: { clicks: 0, hints: 0, startedAt: 0, finishedAt: 0 },
    started: false,
    ended: false,
  };
}

export const state = freshState();

export function resetState() {
  const fresh = freshState();
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
}

export function has(itemId) {
  return state.inventory.includes(itemId);
}

export function give(itemId) {
  if (!has(itemId)) state.inventory.push(itemId);
}

export function take(itemId) {
  state.inventory = state.inventory.filter((id) => id !== itemId);
  if (state.selected === itemId) state.selected = null;
}

export function swapItem(fromId, toId) {
  const at = state.inventory.indexOf(fromId);
  if (at >= 0) state.inventory[at] = toId;
  else give(toId);
  if (state.selected === fromId) state.selected = toId;
}

// The three things the lamp needs, for the header lamps and the hint ladder.
export function lampNeeds() {
  const f = state.flags;
  return {
    wick: f.wickFitted || has("spareWick"),
    oil: f.oilPoured || has("oilCanFull"),
    flame: f.lampLit || has("stormLighter"),
  };
}

export function allNeedsMet() {
  const needs = lampNeeds();
  return needs.wick && needs.oil && needs.flame;
}

// How far the evening has darkened, 0 at dusk to 1 in full storm-night.
// The painters blend the sky with it; the mail boat creeps closer with it.
export function nightfall() {
  const f = state.flags;
  let steps = 0;
  if (f.metBram) steps++;
  if (f.wickTaken) steps++;
  if (f.canFilled) steps++;
  if (f.spectaclesGiven) steps++;
  if (f.wickFitted && f.oilPoured) steps++;
  return Math.min(1, steps / 5);
}

const SAVE_KEY = "lantern-keeper-last-night-save-v1";

export function saveGame() {
  try {
    const copy = JSON.parse(JSON.stringify(state));
    copy.selected = null;
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
  } catch {
    // A browser that refuses storage still plays the whole night.
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== "object" || !saved.flags) return false;
    resetState();
    Object.assign(state, saved);
    state.selected = null;
    return true;
  } catch {
    return false;
  }
}

export function hasSave() {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear in a browser without storage.
  }
}
