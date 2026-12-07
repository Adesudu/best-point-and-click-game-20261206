// ui.js — the page furniture around the painting: the dialogue panel with
// its typewriter and conversation choices, Wren's satchel strip, the
// objective lamps in the header, and the hover label that names whatever
// answers back. The engine in main.js owns the game; this owns the DOM.

import { ITEMS, state, lampNeeds } from "./state.js";
import { drawItemIcon } from "./actors.js";

const $ = (id) => document.getElementById(id);

export function createUI(handlers) {
  const els = {
    stage: $("stage"),
    hoverLabel: $("hover-label"),
    sceneName: $("scene-name"),
    dialogue: $("dialogue"),
    speaker: $("dialogue-speaker"),
    text: $("dialogue-text"),
    choices: $("dialogue-choices"),
    next: $("dialogue-next"),
    inventory: $("inventory"),
    selectedNote: $("selected-note"),
    objectiveText: $("objective-text"),
    titleScreen: $("title-screen"),
    endingScreen: $("ending-screen"),
    endingStory: $("ending-story"),
    endingStats: $("ending-stats"),
    btnContinue: $("btn-continue"),
    btnSound: $("btn-sound"),
  };

  // ------------------------------------------------------------ dialogue ---
  let queue = [];
  let current = null;
  let typed = 0;
  let typeTimer = null;
  let onDone = null;
  let choosing = false;

  function dialogueOpen() {
    return !els.dialogue.hidden;
  }

  function showLine(line) {
    current = line;
    typed = 0;
    els.speaker.textContent = line.who || "";
    els.text.className = line.who ? "" : "narration";
    els.text.textContent = "";
    els.choices.innerHTML = "";
    els.next.style.visibility = "visible";
    clearInterval(typeTimer);
    typeTimer = setInterval(() => {
      typed = Math.min(line.text.length, typed + 2);
      els.text.textContent = line.text.slice(0, typed);
      if (typed >= line.text.length) clearInterval(typeTimer);
    }, 16);
  }

  // Speak a list of lines, then run `done`. Clicking hurries the typewriter,
  // then advances. While dialogue is open the stage waits.
  function say(lines, done) {
    queue = [...lines];
    onDone = done || null;
    choosing = false;
    els.dialogue.hidden = false;
    advance();
  }

  function advance() {
    if (choosing) return;
    if (current && typed < current.text.length) {
      typed = current.text.length;
      els.text.textContent = current.text;
      clearInterval(typeTimer);
      return;
    }
    const next = queue.shift();
    if (next) {
      showLine(next);
      return;
    }
    current = null;
    els.dialogue.hidden = true;
    const done = onDone;
    onDone = null;
    if (done) done();
  }

  // Conversation choices replace the next-arrow until one is picked.
  function talk(topics) {
    choosing = true;
    els.dialogue.hidden = false;
    els.speaker.textContent = "Wren";
    els.text.className = "";
    els.text.textContent = "What shall I ask him?";
    els.next.style.visibility = "hidden";
    els.choices.innerHTML = "";
    topics.forEach((topic, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "choice";
      const key = document.createElement("span");
      key.className = "choice-key";
      key.textContent = String(index + 1);
      button.append(key, document.createTextNode(topic.label));
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        choosing = false;
        els.choices.innerHTML = "";
        handlers.onChoice(topic);
      });
      els.choices.appendChild(button);
    });
  }

  function chooseByNumber(n) {
    if (!choosing) return false;
    const buttons = els.choices.querySelectorAll(".choice");
    if (n >= 1 && n <= buttons.length) {
      buttons[n - 1].click();
      return true;
    }
    return false;
  }

  els.dialogue.addEventListener("click", () => advance());

  // ----------------------------------------------------------- inventory ---
  let iconCanvases = new Map();

  function renderInventory() {
    els.inventory.innerHTML = "";
    iconCanvases = new Map();
    if (state.inventory.length === 0) {
      const empty = document.createElement("span");
      empty.className = "inv-empty";
      empty.textContent = "Empty, for now. The night will fill it.";
      els.inventory.appendChild(empty);
    }
    state.inventory.forEach((itemId, index) => {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "inv-slot" + (state.selected === itemId ? " selected" : "");
      slot.title = `${ITEMS[itemId].name} — click to use, right-click to look`;
      slot.setAttribute("role", "listitem");
      const canvas = document.createElement("canvas");
      canvas.width = 58;
      canvas.height = 58;
      const key = document.createElement("span");
      key.className = "inv-key";
      key.textContent = String(index + 1);
      slot.append(canvas, key);
      slot.addEventListener("click", (event) => handlers.onItemClick(itemId, event));
      slot.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        handlers.onItemExamine(itemId);
      });
      els.inventory.appendChild(slot);
      iconCanvases.set(itemId, canvas.getContext("2d"));
    });
    els.selectedNote.textContent = state.selected
      ? `Using the ${ITEMS[state.selected].name}… click where it belongs`
      : "";
    els.stage.classList.toggle("carrying", Boolean(state.selected));
    tickInventory(performance.now() / 1000);
  }

  function tickInventory(t) {
    for (const [itemId, ctx] of iconCanvases) {
      ctx.clearRect(0, 0, 58, 58);
      drawItemIcon(ctx, itemId, t);
    }
  }

  // ----------------------------------------------------------- objective ---
  function renderObjective() {
    const needs = lampNeeds();
    for (const key of ["wick", "oil", "flame"]) {
      document.getElementById(`obj-${key}`).classList.toggle("lit", needs[key]);
    }
    els.objectiveText.textContent = state.flags.lampLit
      ? "The light turns again"
      : "Relight the great lamp";
  }

  // --------------------------------------------------------- hover label ---
  function showHoverLabel(verb, name, stageX, stageY) {
    els.hoverLabel.innerHTML = "";
    const verbSpan = document.createElement("span");
    verbSpan.className = "verb";
    verbSpan.textContent = `${verb} `;
    els.hoverLabel.append(verbSpan, document.createTextNode(name));
    const rect = els.stage.getBoundingClientRect();
    const wrap = els.stage.parentElement.getBoundingClientRect();
    const px = ((rect.left - wrap.left) + (stageX / 960) * rect.width);
    const py = ((rect.top - wrap.top) + (stageY / 540) * rect.height);
    els.hoverLabel.style.left = `${px}px`;
    els.hoverLabel.style.top = `${py}px`;
    els.hoverLabel.hidden = false;
    els.stage.classList.add("hot");
  }

  function hideHoverLabel() {
    els.hoverLabel.hidden = true;
    els.stage.classList.remove("hot");
  }

  let sceneNameTimer = null;
  function announceScene(name) {
    els.sceneName.textContent = name;
    els.sceneName.hidden = false;
    els.sceneName.style.opacity = "1";
    clearTimeout(sceneNameTimer);
    sceneNameTimer = setTimeout(() => {
      els.sceneName.style.opacity = "0";
    }, 2600);
  }

  // ------------------------------------------------------ title / ending ---
  function showTitle(hasSaveGame) {
    els.titleScreen.hidden = false;
    els.btnContinue.hidden = !hasSaveGame;
  }
  function hideTitle() {
    els.titleScreen.hidden = true;
  }
  function showEnding(story, stats) {
    els.endingStory.textContent = story;
    els.endingStats.textContent = stats;
    els.endingScreen.hidden = false;
  }
  function hideEnding() {
    els.endingScreen.hidden = true;
  }
  function setSoundLabel(on) {
    els.btnSound.textContent = on ? "Sound: on" : "Sound: off";
  }

  return {
    els,
    say,
    talk,
    speakerNow: () => (current ? current.who : ""),
    advance,
    chooseByNumber,
    dialogueOpen,
    renderInventory,
    tickInventory,
    renderObjective,
    showHoverLabel,
    hideHoverLabel,
    announceScene,
    showTitle,
    hideTitle,
    showEnding,
    hideEnding,
    setSoundLabel,
  };
}
