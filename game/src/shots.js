// shots.js — deterministic staged scenes for the entry's screenshots.
// Opening the game with ?shot=cover (or cottage, lamp, beam) sets the
// flags, satchel, positions and dialogue for that moment and freezes the
// animation clock, so the screenshots are honest renders of the game's own
// code at a chosen instant. Normal play never passes a shot parameter.

import { state, give } from "./state.js";

const STAGED = {
  // The cover: dusk on the shore, Bram mid-sentence, Wren's satchel already
  // holding the evening's work, hotspots twinkling.
  cover() {
    state.scene = "shore";
    state.flags.metBram = true;
    state.flags.heardNeeds = true;
    state.flags.wickTaken = true;
    state.flags.coatSearched = true;
    state.flags.drawerOpen = true;
    state.flags.canTaken = true;
    state.flags.toolboxOpened = true;
    give("spareWick");
    give("oilCanEmpty");
    give("wrench");
    state.wren.x = 448;
    state.wren.y = 468;
    state.wren.facing = -1;
    return {
      time: 12.34,
      hover: "bram",
      reveal: true,
      dialogue: [
        { who: "Bram", text: "Wick, oil, and a flame, girl. That's the whole of it — and the mail boat won't wait for dark." },
      ],
    };
  },

  // The cottage: drawer open, key spent, damp matches discovered.
  cottage() {
    state.scene = "cottage";
    state.flags.metBram = true;
    state.flags.heardNeeds = true;
    state.flags.coatSearched = true;
    state.flags.drawerOpen = true;
    state.flags.matchesKnown = true;
    state.flags.canTaken = true;
    give("brassKey");
    give("dampMatches");
    give("oilCanEmpty");
    state.wren.x = 566;
    state.wren.y = 496;
    state.wren.facing = 1;
    return {
      time: 21.7,
      hover: "drawer",
      reveal: true,
      dialogue: [
        { who: "Wren", text: "Spare wicks in brown paper, labelled like vintages. 'For a bad night.' Tonight qualifies." },
      ],
    };
  },

  // The lamp room at the moment of lighting: lens blazing, beam turning.
  lamp() {
    state.scene = "lamp";
    state.flags.metBram = true;
    state.flags.heardNeeds = true;
    state.flags.wickTaken = true;
    state.flags.canTaken = true;
    state.flags.canFilled = true;
    state.flags.spectaclesTaken = true;
    state.flags.spectaclesGiven = true;
    state.flags.lighterGiven = true;
    state.flags.wickFitted = true;
    state.flags.oilPoured = true;
    state.flags.lampLit = true;
    give("stormLighter");
    give("oilCanEmpty");
    give("wrench");
    state.wren.x = 632;
    state.wren.y = 494;
    state.wren.facing = -1;
    return {
      time: 8.9,
      hover: "greatLens",
      reveal: false,
      dialogue: [
        { who: "", text: "The lens catches the flame, multiplies it, and throws it twenty miles out to sea." },
      ],
    };
  },

  // The shore again, light turning, Bram saying the quiet part aloud.
  beam() {
    state.scene = "shore";
    state.flags.metBram = true;
    state.flags.heardNeeds = true;
    state.flags.wickTaken = true;
    state.flags.canTaken = true;
    state.flags.canFilled = true;
    state.flags.spectaclesTaken = true;
    state.flags.spectaclesGiven = true;
    state.flags.lighterGiven = true;
    state.flags.wickFitted = true;
    state.flags.oilPoured = true;
    state.flags.lampLit = true;
    give("stormLighter");
    give("wrench");
    state.wren.x = 428;
    state.wren.y = 470;
    state.wren.facing = -1;
    return {
      time: 5.6,
      hover: "greatLamp",
      reveal: false,
      dialogue: [
        { who: "Bram", text: "Keeper's work, Wren. Whatever the mainland papers say, that's what it is." },
      ],
    };
  },
};

export function stageShot() {
  const name = new URLSearchParams(window.location.search).get("shot");
  if (!name || !STAGED[name]) return null;
  return STAGED[name]();
}
