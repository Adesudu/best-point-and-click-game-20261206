// main.js — the engine of the last night: the render loop, click-to-walk
// with pending actions on arrival, hotspot hover, scene fades, keyboard,
// and the api the story module speaks through. Painting lives in paint.js,
// people in actors.js, writing in story.js, DOM in ui.js.

import {
  state, resetState, nightfall, saveGame, loadGame, hasSave, clearSave,
} from "./state.js";
import { SCENES, BRAM_AT, CAT_AT, hotspotAt, hotspotLabel, hotspotsIn, clampWalk, actorScale } from "./scenes.js";
import { paintShore, paintCottage, paintLampRoom, STAGE_W, STAGE_H, glow } from "./paint.js";
import { drawWren, drawBram, drawCat } from "./actors.js";
import * as story from "./story.js";
import { createUI } from "./ui.js";
import { startAudio, setMuted, isMuted, setStormLevel, sfx } from "./audio.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("stage");
const ctx = canvas.getContext("2d");

const shot = stageShot(); // null in normal play; a staged scene for screenshots
let frozenTime = shot ? shot.time : null;

const runtime = {
  target: null, // where Wren is walking to
  pending: null, // what she does on arrival
  walkPhase: 0,
  runBoost: 1,
  reach: 0,
  hover: null,
  revealHotspots: false,
  fade: 0, // 0 clear, 1 black
  fadeDirection: 0,
  fadeMidpoint: null,
  catPurrUntil: 0,
  hintLevel: 0,
  hintKey: "",
  stepSoundAt: 0,
  gullAt: 14,
  thunderAt: 40,
  startedAtMs: 0,
};

const ui = createUI({
  onItemClick(itemId) {
    startAudio();
    if (ui.dialogueOpen()) return;
    if (state.selected === itemId) {
      state.selected = null;
      sfx.click();
    } else if (state.selected) {
      // Two objects together: a combination attempt.
      const first = state.selected;
      state.selected = null;
      story.combineItems(first, itemId, api);
    } else {
      state.selected = itemId;
      sfx.click();
    }
    ui.renderInventory();
  },
  onItemExamine(itemId) {
    if (ui.dialogueOpen()) return;
    story.examineItem(itemId, api);
  },
  onChoice(topic) {
    sfx.click();
    topic.run();
    // After the topic's lines, Bram waits for the next question unless
    // the topic ended the conversation.
    if (!topic.endsTalk) {
      const waitForLines = setInterval(() => {
        if (!ui.dialogueOpen()) {
          clearInterval(waitForLines);
          ui.talk(story.bramTopics(api));
        }
      }, 120);
    }
  },
});

// The story module's stage directions.
const api = {
  say: (lines, done) => ui.say(lines, done),
  talk: (topics) => ui.talk(topics),
  sfx,
  refresh() {
    ui.renderInventory();
    ui.renderObjective();
    setStormLevel(nightfall());
    if (!shot) saveGame();
  },
  objectiveLit() {
    sfx.objectiveLit();
    ui.renderObjective();
  },
  petCat() {
    runtime.catPurrUntil = performance.now() / 1000 + 2.4;
  },
  lampLitCelebration() {
    sfx.lampWhoosh();
    setTimeout(() => sfx.boatHorn(), 1600);
    state.ended = true;
    state.stats.finishedAt = Date.now();
    if (!shot) saveGame();
    setTimeout(() => {
      ui.say(story.endingLines(), () => showEndingCard());
    }, 2600);
  },
};

function showEndingCard() {
  const seconds = Math.max(1, Math.round((state.stats.finishedAt - state.stats.startedAt) / 1000));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const timeText = minutes > 0 ? `${minutes} min ${rest} s` : `${rest} seconds`;
  ui.showEnding(
    "The beam turns over black water and the mail boat turns with it, safe into the harbour mouth. " +
      "In the logbook, under fifty years of Bram's handwriting, tonight's entry is already written: " +
      "“Wind rising. Lamp out at dusk. Wren has the light.”",
    `The night took ${timeText}, ${state.stats.clicks} clicks and ${state.stats.hints} hint${state.stats.hints === 1 ? "" : "s"}.`,
  );
}

// ------------------------------------------------------------ movement ---

function walkTo(x, y, pending, run = false) {
  const clamped = clampWalk(state.scene, x, y);
  runtime.target = clamped;
  runtime.pending = pending || null;
  runtime.runBoost = run ? 2.3 : 1;
  if (clamped.x !== state.wren.x) state.wren.facing = clamped.x > state.wren.x ? 1 : -1;
}

function updateWren(dt, t) {
  const wren = state.wren;
  if (!runtime.target) {
    wren.walking = false;
    return;
  }
  const dx = runtime.target.x - wren.x;
  const dy = runtime.target.y - wren.y;
  const distance = Math.hypot(dx, dy);
  const speed = 265 * runtime.runBoost;
  if (distance < 4) {
    wren.x = runtime.target.x;
    wren.y = runtime.target.y;
    runtime.target = null;
    wren.walking = false;
    const pending = runtime.pending;
    runtime.pending = null;
    if (pending) {
      runtime.reach = 1;
      pending();
    }
    return;
  }
  const step = Math.min(distance, speed * dt);
  wren.x += (dx / distance) * step;
  wren.y += (dy / distance) * step;
  wren.walking = true;
  if (Math.abs(dx) > 2) wren.facing = dx > 0 ? 1 : -1;
  runtime.walkPhase += step * 0.075;
  if (t > runtime.stepSoundAt && state.started) {
    runtime.stepSoundAt = t + (runtime.runBoost > 1 ? 0.21 : 0.34);
    sfx.step();
  }
}

// --------------------------------------------------------- scene changes ---

function goToScene(sceneId, spawnName) {
  runtime.fadeDirection = 1;
  runtime.fadeMidpoint = () => {
    state.scene = sceneId;
    const spawn = SCENES[sceneId].spawns[spawnName];
    state.wren.x = spawn.x;
    state.wren.y = spawn.y;
    state.wren.facing = spawn.x > STAGE_W / 2 ? -1 : 1;
    runtime.target = null;
    runtime.pending = null;
    ui.announceScene(SCENES[sceneId].name);
    if (!shot) saveGame();
  };
  sfx.door();
  if (sceneId === "lamp" || spawnName === "fromLamp") setTimeout(() => sfx.stairs(), 350);
}

function updateFade(dt) {
  if (runtime.fadeDirection === 0) return;
  runtime.fade += runtime.fadeDirection * dt * 2.6;
  if (runtime.fade >= 1 && runtime.fadeDirection > 0) {
    runtime.fade = 1;
    runtime.fadeDirection = -1;
    if (runtime.fadeMidpoint) runtime.fadeMidpoint();
    runtime.fadeMidpoint = null;
  } else if (runtime.fade <= 0 && runtime.fadeDirection < 0) {
    runtime.fade = 0;
    runtime.fadeDirection = 0;
  }
}

// ---------------------------------------------------------------- input ---

function stagePoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * STAGE_W,
    y: ((event.clientY - rect.top) / rect.height) * STAGE_H,
  };
}

function interactWith(hotspot) {
  const itemId = state.selected;
  state.selected = null;
  ui.renderInventory();
  story.interact(hotspot.id, itemId, api);
}

canvas.addEventListener("click", (event) => {
  startAudio();
  if (!state.started || runtime.fadeDirection !== 0) return;
  if (ui.dialogueOpen()) {
    ui.advance();
    return;
  }
  state.stats.clicks++;
  const point = stagePoint(event);
  const hotspot = hotspotAt(state.scene, state, point.x, point.y);
  const run = event.detail >= 2;
  if (!hotspot) {
    walkTo(point.x, point.y, null, run);
    return;
  }
  if (hotspot.exit && !state.selected) {
    walkTo(hotspot.walkTo.x, hotspot.walkTo.y, () =>
      goToScene(hotspot.exit.to, hotspot.exit.spawn), run);
    return;
  }
  if (hotspot.walkTo) {
    walkTo(hotspot.walkTo.x, hotspot.walkTo.y, () => interactWith(hotspot), run);
  } else {
    runtime.reach = 1;
    interactWith(hotspot);
  }
});

canvas.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  if (!state.started) return;
  if (state.selected) {
    state.selected = null;
    ui.renderInventory();
    return;
  }
  if (ui.dialogueOpen()) return;
  const point = stagePoint(event);
  const hotspot = hotspotAt(state.scene, state, point.x, point.y);
  if (hotspot) {
    if (hotspot.walkTo) {
      walkTo(hotspot.walkTo.x, hotspot.walkTo.y, () => story.examine(hotspot.id, api));
    } else {
      story.examine(hotspot.id, api);
    }
  }
});

canvas.addEventListener("mousemove", (event) => {
  if (!state.started || ui.dialogueOpen()) {
    runtime.hover = null;
    ui.hideHoverLabel();
    return;
  }
  const point = stagePoint(event);
  const hotspot = hotspotAt(state.scene, state, point.x, point.y);
  runtime.hover = hotspot;
  if (!hotspot) {
    ui.hideHoverLabel();
    return;
  }
  const label = hotspotLabel(hotspot, state);
  if (state.selected) {
    const itemName = state.inventory.includes(state.selected)
      ? document.querySelector(".inv-slot.selected")?.title.split(" — ")[0]
      : null;
    ui.showHoverLabel("Use", `${itemName || "it"} on ${label.name}`, point.x, point.y - 14);
  } else {
    ui.showHoverLabel(label.verb, label.name, point.x, point.y - 14);
  }
});

canvas.addEventListener("mouseleave", () => {
  runtime.hover = null;
  ui.hideHoverLabel();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    event.preventDefault();
    runtime.revealHotspots = true;
    return;
  }
  if (!state.started) return;
  const key = event.key.toLowerCase();
  if (key === "h") askHint();
  else if (key === "m") toggleSound();
  else if (key === "escape") {
    state.selected = null;
    ui.renderInventory();
  } else if (key === " " || key === "enter") {
    if (ui.dialogueOpen()) {
      event.preventDefault();
      ui.advance();
    }
  } else if (/^[1-9]$/.test(key)) {
    const n = Number(key);
    if (ui.chooseByNumber(n)) return;
    const itemId = state.inventory[n - 1];
    if (itemId && !ui.dialogueOpen()) {
      state.selected = state.selected === itemId ? null : itemId;
      sfx.click();
      ui.renderInventory();
    }
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === "Tab") runtime.revealHotspots = false;
});

// -------------------------------------------------------------- buttons ---

function askHint() {
  if (!state.started || ui.dialogueOpen()) return;
  const key = JSON.stringify([state.flags, state.inventory]);
  if (key !== runtime.hintKey) {
    runtime.hintKey = key;
    runtime.hintLevel = 0;
  }
  state.stats.hints++;
  ui.say(story.hintLines(runtime.hintLevel));
  runtime.hintLevel = Math.min(2, runtime.hintLevel + 1);
  sfx.click();
}

function toggleSound() {
  startAudio();
  setMuted(!isMuted());
  ui.setSoundLabel(!isMuted());
}

document.getElementById("btn-hint").addEventListener("click", () => { startAudio(); askHint(); });
document.getElementById("btn-sound").addEventListener("click", toggleSound);
document.getElementById("btn-hotspots").addEventListener("click", () => {
  runtime.revealHotspots = !runtime.revealHotspots;
  sfx.click();
});
document.getElementById("btn-restart").addEventListener("click", () => {
  startAudio();
  clearSave();
  resetState();
  runtime.target = null;
  runtime.pending = null;
  ui.hideEnding();
  beginNight(false);
});
document.getElementById("btn-begin").addEventListener("click", () => {
  startAudio();
  clearSave();
  resetState();
  beginNight(true);
});
document.getElementById("btn-continue").addEventListener("click", () => {
  startAudio();
  if (loadGame()) {
    state.started = true;
    ui.hideTitle();
    ui.renderInventory();
    ui.renderObjective();
    ui.announceScene(SCENES[state.scene].name);
    setStormLevel(nightfall());
  }
});
document.getElementById("btn-again").addEventListener("click", () => {
  clearSave();
  resetState();
  ui.hideEnding();
  beginNight(true);
});
document.getElementById("btn-wander").addEventListener("click", () => {
  ui.hideEnding();
  ui.say([{ who: "", text: "The light turns. The boat comes home. Miso, unimpressed, is already asleep on the warmest step." }]);
});

function beginNight(withIntro) {
  state.started = true;
  state.stats.startedAt = Date.now();
  ui.hideTitle();
  ui.renderInventory();
  ui.renderObjective();
  ui.announceScene(SCENES[state.scene].name);
  setStormLevel(nightfall());
  if (withIntro) {
    state.flags.metBram = true;
    ui.say(story.introLines());
  }
}

// -------------------------------------------------------------- drawing ---

function drawHotspotGlow(hotspot, t, strong) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4.2);
  ctx.save();
  ctx.strokeStyle = `rgba(255,214,140,${strong ? 0.55 + pulse * 0.4 : 0.4})`;
  ctx.lineWidth = strong ? 2.6 : 2;
  ctx.setLineDash([7, 6]);
  ctx.lineDashOffset = -t * 26;
  const r = 12;
  ctx.beginPath();
  ctx.roundRect(hotspot.x + 3, hotspot.y + 3, hotspot.w - 6, hotspot.h - 6, r);
  ctx.stroke();
  ctx.setLineDash([]);
  // Corner sparkles, so usable things twinkle like adventure games promise.
  const cx = hotspot.x + hotspot.w / 2;
  const cy = hotspot.y + 10;
  glow(ctx, cx, cy, 16, "#ffca7a", 0.5 + pulse * 0.3);
  ctx.fillStyle = "#ffe9bb";
  ctx.beginPath();
  const s = 4.6 + pulse * 1.8;
  ctx.moveTo(cx, cy - s);
  ctx.quadraticCurveTo(cx, cy, cx + s, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + s);
  ctx.quadraticCurveTo(cx, cy, cx - s, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - s);
  ctx.fill();
  ctx.restore();
}

function drawScene(t) {
  const view = { night: nightfall(), flags: state.flags, lampLit: state.flags.lampLit };
  if (state.scene === "shore") paintShore(ctx, t, view);
  else if (state.scene === "cottage") paintCottage(ctx, t, view);
  else paintLampRoom(ctx, t, view);

  const speaker = ui.speakerNow ? ui.speakerNow() : "";
  const actors = [];
  if (state.scene === "shore") {
    actors.push({
      y: BRAM_AT.y,
      draw: () => {
        ctx.save();
        ctx.translate(BRAM_AT.x, BRAM_AT.y);
        ctx.scale(actorScale("shore", BRAM_AT.y) * 1.04, actorScale("shore", BRAM_AT.y) * 1.04);
        drawBram(ctx, t, {
          talking: speaker === "Bram",
          hasSpectacles: state.flags.spectaclesGiven,
          lampLit: state.flags.lampLit,
        });
        ctx.restore();
      },
    });
  }
  if (state.scene === "cottage") {
    actors.push({
      y: CAT_AT.y,
      draw: () => {
        ctx.save();
        ctx.translate(CAT_AT.x, CAT_AT.y);
        const purr = performance.now() / 1000 < runtime.catPurrUntil ? 1 : 0;
        drawCat(ctx, t, { purr });
        ctx.restore();
      },
    });
  }
  actors.push({
    y: state.wren.y,
    draw: () => {
      const scale = actorScale(state.scene, state.wren.y);
      ctx.save();
      ctx.translate(state.wren.x, state.wren.y);
      ctx.scale(scale * state.wren.facing, scale);
      drawWren(ctx, t, {
        walkPhase: runtime.walkPhase,
        walking: state.wren.walking,
        talking: speaker === "Wren",
        reach: runtime.reach,
      });
      ctx.restore();
    },
  });
  actors.sort((a, b) => a.y - b.y).forEach((actor) => actor.draw());

  if (state.started && (!ui.dialogueOpen() || shot)) {
    if (runtime.revealHotspots) {
      for (const hotspot of hotspotsIn(state.scene, state)) {
        if (hotspot.w < 500) drawHotspotGlow(hotspot, t, false);
      }
    } else if (runtime.hover && runtime.hover.w < 500) {
      drawHotspotGlow(runtime.hover, t, true);
    }
  }

  if (runtime.fade > 0) {
    ctx.fillStyle = `rgba(5,7,16,${runtime.fade})`;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }
}

// ---------------------------------------------------------------- loop ---

let lastMs = performance.now();
let inventoryTickAt = 0;

function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
  lastMs = nowMs;
  const t = frozenTime !== null ? frozenTime : nowMs / 1000;

  if (frozenTime === null) {
    if (state.started && !ui.dialogueOpen()) updateWren(dt, t);
    else state.wren.walking = false;
    updateFade(dt);
    runtime.reach = Math.max(0, runtime.reach - dt * 1.6);
    // Weather and wildlife, now and then.
    if (state.started && t > runtime.gullAt) {
      runtime.gullAt = t + 16 + Math.random() * 22;
      if (state.scene === "shore") sfx.gull();
    }
    if (state.started && nightfall() > 0.55 && t > runtime.thunderAt) {
      runtime.thunderAt = t + 34 + Math.random() * 40;
      sfx.thunder();
    }
    if (nowMs > inventoryTickAt) {
      inventoryTickAt = nowMs + 90;
      ui.tickInventory(t);
    }
  }
  drawScene(t);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- boot ---

if (shot) {
  state.started = true;
  ui.hideTitle();
  ui.renderInventory();
  ui.renderObjective();
  if (shot.dialogue) {
    ui.say(shot.dialogue);
    ui.advance(); // complete the typewriter for a still frame
  }
  if (shot.hover) {
    runtime.hover = hotspotsIn(state.scene, state).find((h) => h.id === shot.hover) || null;
    // Hover glow is suppressed while dialogue is open in normal play; a
    // staged screenshot wants both, so draw it via the reveal path.
    runtime.revealHotspots = Boolean(shot.reveal);
    requestAnimationFrame(() => {
      const label = hotspotLabel(runtime.hover, state);
      if (label) {
        ui.showHoverLabel(
          label.verb,
          label.name,
          runtime.hover.x + runtime.hover.w / 2,
          runtime.hover.y - 4,
        );
      }
    });
  }
  if (shot.reveal && !shot.hover) runtime.revealHotspots = true;
} else {
  ui.showTitle(hasSave());
  ui.renderInventory();
  ui.renderObjective();
}
requestAnimationFrame(frame);
