// story.js — the writing and the puzzle logic of the last night. Every
// hotspot answers here: examinations, uses, item-on-thing combinations,
// Bram's conversation (he remembers what Wren has done), the escalating
// hints, and the lighting of the lamp. The engine passes an `api` with
// say/narrate/talk for dialogue and hooks for sound and the ending.

import { ITEMS, state, has, give, take, swapItem, lampNeeds } from "./state.js";

const W = (text) => ({ who: "Wren", text });
const B = (text) => ({ who: "Bram", text });
const N = (text) => ({ who: "", text });

export function introLines() {
  return [
    N("Gullrock, an hour before dark. The wind is rehearsing."),
    W("Bram? The lamp room's gone black. The great lamp is out."),
    B("Aye. Wick burnt to a stump, oil run dry, and these hands—"),
    B("Fifty years I've lit her, Wren. Tonight my hands won't. Yours must."),
    W("The mail boat comes through the storm at full dark. If she can't see the light—"),
    B("Then she finds the rocks instead. So. Wick, oil, and a flame, girl. That's the whole of it."),
    N("Click to walk. Click things to use them; right-click to look closely. Bram knows where everything lives — ask him."),
  ];
}

// ------------------------------------------------------------ Bram talks ---

// Conversation topics, rebuilt from the flags each time so Bram remembers:
// what Wren carries, what she has fixed, and what she still owes the lamp.
export function bramTopics(api) {
  const f = state.flags;
  const topics = [];
  if (f.lampLit) {
    topics.push({
      label: "“She's lit, Bram.”",
      run: () =>
        api.say([
          W("She's lit, Bram. Turning like she never stopped."),
          B("I saw. Whole shore saw. The mail boat's answering with her horn, did you hear?"),
          B("Keeper's work, Wren. Whatever the mainland papers say, that's what it is."),
        ]),
    });
    topics.push({
      label: "“What happens tomorrow?”",
      run: () =>
        api.say([
          W("What happens tomorrow? The inspector comes on the morning tide."),
          B("He'll find a lit lamp, a tidy log, and an old man who'll tell him his apprentice kept the light."),
          B("Then we'll argue about tea. He makes it weak as dishwater."),
        ]),
    });
  } else {
    if (!f.heardNeeds) {
      topics.push({
        label: "“What does the lamp need?”",
        run: () => {
          f.heardNeeds = true;
          api.say([
            W("Tell me exactly. What does she need?"),
            B("Three things. A fresh wick — spares are in the cottage drawer, locked. Key's in my coat pocket, hanging by the window."),
            B("Oil — the can's by the barrel in the cottage corner. Mind the tap, it's rusted sulky."),
            B("And a flame to light her with. Matches on the mantel, unless the sea-damp's got them again."),
            W("Wick, oil, flame. And then up the stairs and light her before full dark."),
            B("That's the whole of it. The rest is just an old man watching."),
          ]);
        },
      });
    }
    if (has("spectacles")) {
      topics.push({
        label: "“I found your spectacles.”",
        run: () => giveSpectacles(api),
      });
    }
    if (f.matchesKnown && !has("stormLighter") && !f.lighterGiven) {
      topics.push({
        label: "“The matches are soaked through.”",
        run: () => askAboutFlame(api),
      });
    }
    if (f.wickTaken && !f.wickFitted) {
      topics.push({
        label: "“I've got the spare wick.”",
        run: () =>
          api.say([
            W("I've got the spare wick, Bram."),
            B("Good. Trim's already cut. Seat her in the burner before the oil, mind — oil first and she'll drown and smoke."),
          ]),
      });
    }
    if (has("oilCanFull")) {
      topics.push({
        label: "“The can's full.”",
        run: () =>
          api.say([
            W("The can's full to the brim."),
            B("Then mind the stairs with it. Sixty-one steps, and every one of them has tripped a keeper."),
          ]),
      });
    }
    topics.push({
      label: "“Tell me about the mail boat.”",
      run: () =>
        api.say([
          W("Who's on the mail boat tonight?"),
          B("Letters, lamp oil, my pension, and young Tom Ashworth coming home to marry the schoolteacher."),
          B("Half the island's waiting on that boat, Wren. No pressure, mind."),
          W("None at all. Thanks, Bram."),
        ]),
    });
    topics.push({
      label: "“Are your hands really that bad?”",
      run: () =>
        api.say([
          W("Are your hands really that bad? You mended the boat last week."),
          B("Mending's forgiving. A wick wants a surgeon's fingers and the lamp wants them tonight."),
          B("Besides. A keeper should know when to hand over the matches. Or the lighter, as may be."),
        ]),
    });
  }
  topics.push({
    label: "“Back to work, then.”",
    run: () =>
      api.say([
        f.lampLit
          ? B("Aye. She'll want trimming at midnight. I'll wake you.")
          : B("Aye. Wick, oil, flame. I'll be here, being ornamental."),
      ]),
    endsTalk: true,
  });
  return topics;
}

function giveSpectacles(api) {
  const f = state.flags;
  take("spectacles");
  f.spectaclesGiven = true;
  api.sfx.pickup();
  const lines = [
    W("Your spectacles, Bram. They were in the rowboat, under the bench."),
    B("Ha! Fell out of my pocket mending her this morning. Squinting at the world all day like it owed me money."),
  ];
  if (f.askedFlame && !f.lighterGiven) {
    f.lighterGiven = true;
    give("stormLighter");
    lines.push(
      B("Now then — a flame. Take my storm lighter. Lit pipes in gales that tore roofs off; it'll light a lamp."),
      W("Bram, I can't take your—"),
      B("You can and you will. Bring it back with the light burning. That's the bargain."),
      N("Wren takes the storm lighter. Wick, oil, flame — the satchel grows heavier with purpose."),
    );
    api.objectiveLit("flame");
  } else {
    lines.push(B("That's the world back in focus. Thank you, girl."));
  }
  api.say(lines);
  api.refresh();
}

function askAboutFlame(api) {
  const f = state.flags;
  f.askedFlame = true;
  if (f.spectaclesGiven) {
    f.lighterGiven = true;
    give("stormLighter");
    api.say([
      W("The mantel matches are soaked through, Bram. The heads crumble."),
      B("Sea-damp. Gets everything on this rock except my stubbornness."),
      B("Take my storm lighter, then. Lit pipes in gales that tore roofs off; it'll light a lamp."),
      W("I'll bring it back with the light burning."),
      B("That's the bargain. Mind you do."),
    ]);
    api.objectiveLit("flame");
    api.refresh();
  } else {
    api.say([
      W("The mantel matches are soaked through, Bram. The heads crumble."),
      B("Sea-damp. Hmm. My storm lighter would do it — but I'd want to see your face when I hand it over, and I can't see a blessed thing."),
      B("Lost my spectacles this morning. Somewhere about the boat, I was mending her. Fetch them and the lighter's yours."),
      W("Spectacles first, then. The rowboat."),
    ]);
  }
}

export function talkToBram(api) {
  const f = state.flags;
  if (!f.metBram) {
    f.metBram = true;
    api.say(introLines(), () => api.talk(bramTopics(api)));
    return;
  }
  const greeting = f.lampLit
    ? [B("Keeper Wren. Has a ring, doesn't it?")]
    : has("spectacles")
      ? [B("Is that my spectacles I see glinting? Or is the squinting making things up again?")]
      : f.spectaclesGiven
        ? [B("Wren. How goes the great work?")]
        : [B("Wren. Mind the tide pools, they're showing off tonight.")];
  api.say(greeting, () => api.talk(bramTopics(api)));
}

// ------------------------------------------------------------- examining ---

const EXAMINATIONS = {
  bram: () => [
    N("Bram Hallow, keeper of Gullrock for fifty years. The beard is famous on three islands. The hands, tonight, are the problem."),
  ],
  rowboat: () =>
    state.flags.spectaclesTaken
      ? [N("The rowboat 'Patience', half-mended. Bram talks to her more than to most people.")]
      : [N("The rowboat 'Patience'. Something glints under the bench seat — glass, catching the last of the sun.")],
  toolbox: () => [
    N("Bram's toolbox, red paint worn to the wood. Everything in its place, oiled and argued with regularly."),
  ],
  tidepools: () => [
    N("Tide pools holding pieces of sky. A crab no bigger than a thumbnail is defending one like a castle."),
    W("Hold the fort, captain. I'm on lighthouse duty."),
  ],
  cottageWindow: () => [
    N("Lamplight, curtains, and Miso's silhouette already claiming the warmest chair. Home, in one window."),
  ],
  greatLamp: () =>
    state.flags.lampLit
      ? [N("The beam sweeps the water, patient as a heartbeat. Gullrock is itself again.")]
      : [
          N("The lamp room is a dark eye in the tower's head. Every ship for twenty miles is used to that light."),
          W("Wick, oil, flame. Before full dark."),
        ],
  mailBoat: () => {
    const needs = lampNeeds();
    const ready = [needs.wick, needs.oil, needs.flame].filter(Boolean).length;
    if (state.flags.lampLit) {
      return [N("The mail boat turns for the harbour mouth, horn sounding, following Wren's light home.")];
    }
    return [
      N(
        ready === 0
          ? "The mail boat, a smudge of lights on the horizon. She is coming whether the lamp is ready or not."
          : ready < 3
            ? "The mail boat, closer now, her lights doubled in the swell. The storm is walking her toward the rocks."
            : "The mail boat, very close now. Everything she needs is in Wren's satchel — the lamp room is waiting.",
      ),
    ];
  },
  sea: () => [
    N("The sea is putting on its storm face. Whitecaps, a rising wind, and gulls heading inland to argue about it."),
  ],
  stove: () => [
    N("The iron stove, cold. Bram lets it die in the evenings to save coal, and the kettle sulks about it."),
    W("No help for damp matches here. Not without kindling, coal, and an hour I don't have."),
  ],
  matches: () =>
    has("dampMatches")
      ? [N("The mantel: a candlestick, a photograph of a young Bram with a full head of hair, and a ring where the matchbox sat.")]
      : [N("A box of matches on the mantel, beside Bram's photograph. The cardboard feels soft. Too soft.")],
  tableNote: () =>
    state.flags.noteRead
      ? [N("Bram's note, in his careful keeper's hand. Wick, oil, flame — and a postscript about Miso.")]
      : [N("A note in Bram's careful hand, weighted down by his mug.")],
  coat: () =>
    state.flags.coatSearched
      ? [N("Bram's coat. It smells of pipe smoke, paraffin, and fifty winters of weather.")]
      : [N("Bram's heavy coat on its hook. One pocket bulges, just a little, the way pockets do when they hold a key.")],
  drawer: () =>
    state.flags.drawerOpen
      ? [N("The wick drawer, open. Folded wicks in brown paper, each labelled with the year, like vintages.")]
      : [N("The wick drawer. Locked, with a brass keyhole polished by decades of thumbs.")],
  cabinet: () => [
    N("The cabinet holds lamp spares, and the clock says twenty to the storm. Bram winds it every Sunday and trusts it over the mainland."),
  ],
  barrel: () =>
    state.flags.tapFixed
      ? [N("The oil barrel, tap bright where the wrench argued. It drips, patient, waiting for the can.")]
      : [N("A barrel of lamp oil, stencilled GULLROCK. The tap at its foot is furred with rust.")],
  oilCanFloor: () => [N("The lamp's oil can, empty enough to ring. The great lamp drinks deep; this is its cup.")],
  cat: () => [
    N("Miso, orange, unbothered, sovereign of the rug. She has seen keepers come and go and found them all adequate staff."),
  ],
  window: () => [
    N("Through the cottage window: the sea going dark, the mail boat's lights, and weather coming to visit."),
  ],
  stairDoor: () => [
    N("The stair door. Sixty-one steps up to the lamp room, worn in the middle by fifty years of Bram."),
  ],
  shoreDoor: () => [N("The shore door, with Bram's sou'wester on its peg and the evening on the other side.")],
  greatLens: () => {
    const f = state.flags;
    if (f.lampLit) return [N("The great lens turns, throwing Wren's flame twenty miles out to sea. It is the most beautiful machine on the island.")];
    const parts = [];
    parts.push(
      f.wickFitted
        ? "A fresh wick sits trimmed in the burner."
        : "The burner holds a wick burnt to a black stump.",
    );
    parts.push(
      f.oilPoured
        ? "The font glints with fresh oil."
        : "The oil font is dry as a church on Monday.",
    );
    return [
      N(`The great Fresnel lens, a beehive of glass prisms around a cold lamp. ${parts.join(" ")}`),
      W(
        f.wickFitted && f.oilPoured
          ? "Wick seated, oil poured. All she wants now is a flame."
          : "Wick first, then oil, then flame. In that order, or she smokes.",
      ),
    ];
  },
  logbook: () => [
    N("The keeper's logbook, open at tonight. Fifty years of weather, wrecks that didn't happen, and tea taken."),
  ],
  barometer: () => [
    N("The barometer needle is falling like it's late for something. STORM, says the dial, in case the window was ambiguous."),
  ],
  oilShelf: () => [
    N("Spare cans, funnels, trimming scissors — the lamp room's armoury, each thing labelled in Bram's hand."),
  ],
  lampWindow: () =>
    state.flags.lampLit
      ? [N("Rain on the glass, the beam sweeping through it, and below, the mail boat turning for home.")]
      : [N("Rain beginning on the glass, the sea black below, and somewhere in it a boat trusting this tower.")],
  stairHatch: () => [N("The stair hatch. Sixty-one steps down, and Miso will be sitting on the warmest one.")],
};

export function examine(hotspotId, api) {
  const lines = EXAMINATIONS[hotspotId];
  if (lines) api.say(lines());
}

// -------------------------------------------------------------- using ---

const REFUSALS = [
  "That won't help the lamp, and the lamp is the whole evening.",
  "Wren considers it, and files it under 'not tonight'.",
  "No. Wick, oil, flame — in that order, and nothing sideways.",
  "Bram would have a saying for that. It would not be encouraging.",
];
let refusalAt = 0;

export function refuse(api, specific) {
  api.sfx.refuse();
  api.say([W(specific || REFUSALS[refusalAt++ % REFUSALS.length])]);
}

// The main verb: click a hotspot with nothing selected, or with an item.
// Returns true when the interaction was handled.
export function interact(hotspotId, itemId, api) {
  const f = state.flags;

  // Item-on-hotspot combinations first.
  if (itemId) return useItemOn(itemId, hotspotId, api);

  switch (hotspotId) {
    case "bram":
      talkToBram(api);
      return true;

    case "rowboat":
      if (!f.spectaclesTaken) {
        f.spectaclesTaken = true;
        give("spectacles");
        api.sfx.pickup();
        api.say([
          N("Under the bench seat, where they fell this morning: Bram's spectacles, one arm mended with twine."),
          W("There you are. The old man has been squinting at the world all day."),
        ]);
        api.refresh();
      } else {
        examine("rowboat", api);
      }
      return true;

    case "toolbox":
      if (!has("wrench")) {
        f.toolboxOpened = true;
        give("wrench");
        api.sfx.drawer();
        api.say([
          N("The toolbox opens on oiled hinges. Hammers, twine, a tin of screws — and Bram's good wrench, heavy as a promise."),
          W("If something on this rock won't turn, this argues with it. Borrowing you, Bram."),
        ]);
        api.refresh();
      } else {
        api.say([N("Twine, screws, a spare hinge. Nothing the lamp is asking for.")]);
      }
      return true;

    case "matches":
      if (!has("dampMatches")) {
        give("dampMatches");
        f.matchesKnown = true;
        api.sfx.pickup();
        api.say([
          N("Wren shakes the box. It rattles damply. The first match's head crumbles between her fingers."),
          W("Soaked through. Sea-damp's been at them. No flame here — I need another way to light her."),
          N("Bram might know. Bram usually knows."),
        ]);
        api.refresh();
      } else {
        examine("matches", api);
      }
      return true;

    case "tableNote":
      f.noteRead = true;
      api.say([
        N("“Wren — if the lamp's out and my hands are at it again: spare wicks in the drawer (key in my coat), oil in the barrel (mind the tap), matches on the mantel. Feed Miso. — B.”"),
        W("Feed Miso. Even in an emergency, the chain of command holds."),
      ]);
      return true;

    case "coat":
      if (!f.coatSearched) {
        f.coatSearched = true;
        give("brassKey");
        api.sfx.pickup();
        api.say([
          N("Coat pocket: a stub of pencil, a fishhook, three buttons — and a small brass key, warm from the wool."),
          W("The drawer key. Bram keeps his whole system in this coat."),
        ]);
        api.refresh();
      } else {
        examine("coat", api);
      }
      return true;

    case "drawer":
      if (f.wickTaken) {
        examine("drawer", api);
      } else if (f.drawerOpen) {
        f.wickTaken = true;
        give("spareWick");
        api.sfx.pickup();
        api.say([
          N("A fresh wick, trimmed and folded in brown paper, labelled in Bram's hand: 'For a bad night.'"),
          W("Tonight qualifies. One of three, Bram. Wick — done."),
        ]);
        api.objectiveLit("wick");
        api.refresh();
      } else if (has("brassKey")) {
        unlockDrawer(api);
      } else {
        api.sfx.refuse();
        api.say([
          N("Locked. The keyhole is brass and patient."),
          W("The key lives in Bram's coat pocket. Everything of Bram's lives in that coat."),
        ]);
      }
      return true;

    case "oilCanFloor":
      if (!f.canTaken) {
        f.canTaken = true;
        give("oilCanEmpty");
        api.sfx.pickup();
        api.say([
          N("The oil can rings hollow when Wren lifts it. Empty as a promise from the mainland."),
          W("Barrel's right there. All I need is for its tap to cooperate."),
        ]);
        api.refresh();
      }
      return true;

    case "barrel":
      if (f.canFilled) {
        examine("barrel", api);
      } else if (!f.tapFixed) {
        api.sfx.refuse();
        api.say([
          N("Wren grips the tap wheel and heaves. It does not move. It does not even consider moving."),
          W("Rusted shut. This wants a wrench, and Bram's toolbox is down by the boat."),
        ]);
      } else if (has("oilCanEmpty")) {
        fillOilCan(api);
      } else if (has("oilCanFull")) {
        api.say([W("The can's already full. The lamp gets this lot; the barrel keeps the rest.")]);
      } else {
        api.say([W("The tap drips, ready. Now I need the oil can — it lives by the barrel. Usually.")]);
      }
      return true;

    case "cat": {
      f.catPetted++;
      api.sfx.catPurr();
      api.petCat();
      const lines = [
        [N("Miso leans into Wren's hand and purrs like a small engine. The storm can wait thirty seconds.")],
        [W("Yes, you're in charge. We all know. The lamp still needs lighting.")],
        [N("Miso closes her eyes. Somewhere in the purr is approval, or a demand for fish. With Miso it is hard to tell.")],
      ];
      api.say(lines[Math.min(f.catPetted - 1, lines.length - 1)]);
      return true;
    }

    case "greatLens":
      return tendLamp(null, api);

    case "logbook":
      f.logbookRead = true;
      api.say([
        N("Tonight's page, in Bram's hand: 'Wind rising. Lamp out at dusk. Hands bad. Wren has the light.'"),
        W("“Wren has the light.” No pressure, then."),
        N("Below, older entries: 'Mail boat late. Lamp trimmed. Tea.' Fifty years of nights that ended safely."),
      ]);
      return true;

    default:
      examine(hotspotId, api);
      return true;
  }
}

function unlockDrawer(api) {
  const f = state.flags;
  f.drawerOpen = true;
  api.sfx.unlock();
  api.say([
    N("The brass key turns like it was oiled yesterday. Bram oils everything except, apparently, barrel taps."),
    W("Open. And there they are — wicks in brown paper, labelled like vintages."),
  ]);
  api.refresh();
}

function fillOilCan(api) {
  const f = state.flags;
  f.canFilled = true;
  swapItem("oilCanEmpty", "oilCanFull");
  api.sfx.pour();
  api.say([
    N("The tap turns, oil glugs golden into the can, and the cottage fills with the smell of paraffin and purpose."),
    W("Full to the brim. Two of three — oil, done. Mind the stairs, Wren."),
  ]);
  api.objectiveLit("oil");
  api.refresh();
}

// Tending the great lamp: the order matters, and Bram's teaching with it.
function tendLamp(itemId, api) {
  const f = state.flags;
  if (f.lampLit) {
    examine("greatLens", api);
    return true;
  }
  if (itemId === "spareWick" || (!itemId && has("spareWick") && !f.wickFitted)) {
    f.wickFitted = true;
    take("spareWick");
    api.sfx.click();
    api.say([
      N("Wren lifts the chimney, draws out the burnt stump, and seats the fresh wick in the burner, trimmed edge up, exactly as taught."),
      W("Wick seated. Now oil — and only now oil."),
    ]);
    api.refresh();
    return true;
  }
  if (itemId === "oilCanFull" || (!itemId && has("oilCanFull") && f.wickFitted && !f.oilPoured)) {
    if (!f.wickFitted) {
      refuse(api, "Oil before the wick and she'll drown and smoke. Bram's first rule. Wick first.");
      return true;
    }
    f.oilPoured = true;
    swapItem("oilCanFull", "oilCanEmpty");
    api.sfx.pour();
    api.say([
      N("Oil pours in a slow golden thread. The font fills, the wick drinks, and the lamp smells ready."),
      W("Wick, oil… and now all she wants is a flame."),
    ]);
    api.refresh();
    return true;
  }
  if (itemId === "stormLighter" || (!itemId && has("stormLighter") && f.wickFitted && f.oilPoured)) {
    if (!f.wickFitted || !f.oilPoured) {
      const missing = !f.wickFitted ? "a fresh wick" : "oil in the font";
      refuse(api, `Not yet — she still wants ${missing}. A flame now would just light the dark briefly.`);
      return true;
    }
    lightTheLamp(api);
    return true;
  }
  if (itemId === "dampMatches") {
    refuse(api, "The damp matches crumble against the striker. No flame will come from these tonight.");
    return true;
  }
  examine("greatLens", api);
  return true;
}

function lightTheLamp(api) {
  const f = state.flags;
  f.lampLit = true;
  api.sfx.lighterStrike();
  api.say(
    [
      N("The storm lighter clicks. A flame stands up in the glass, tall and steady, and takes the wick."),
      W("Come on. Come on, old girl—"),
      N("The lens catches it, multiplies it, and throws it twenty miles out to sea. The clockwork engages. The beam begins to turn."),
      W("There you are. There you are!"),
      N("Far below, thin through the wind, the mail boat answers with her horn."),
    ],
    () => api.lampLitCelebration(),
  );
  api.refresh();
}

// ------------------------------------------------------- item on thing ---

function useItemOn(itemId, hotspotId, api) {
  const f = state.flags;
  const item = ITEMS[itemId];

  if (hotspotId === "greatLens") return tendLamp(itemId, api);

  if (itemId === "brassKey" && hotspotId === "drawer") {
    if (!f.drawerOpen) unlockDrawer(api);
    else api.say([W("Already open. The key can rest.")]);
    return true;
  }
  if (itemId === "wrench" && hotspotId === "barrel") {
    if (!f.tapFixed) {
      f.tapFixed = true;
      api.sfx.wrenchTurn();
      api.say([
        N("The wrench bites, Wren leans her whole weight in — and with a shriek of rust, the tap wheel turns."),
        W("There! Sulky, Bram said. He undersold it. Now — the can, under the tap."),
      ]);
      api.refresh();
    } else {
      api.say([W("The tap turns freely now. The wrench has made its point.")]);
    }
    return true;
  }
  if (itemId === "oilCanEmpty" && hotspotId === "barrel") {
    if (!f.tapFixed) {
      refuse(api, "The can is ready; the tap is not. Rusted shut — it wants Bram's wrench from the toolbox by the boat.");
    } else {
      fillOilCan(api);
    }
    return true;
  }
  if (itemId === "spectacles" && hotspotId === "bram") {
    giveSpectacles(api);
    return true;
  }
  if (itemId === "dampMatches" && hotspotId === "stove") {
    refuse(api, "The stove is cold and the matches are damp. Two problems that refuse to solve each other.");
    return true;
  }
  if (itemId === "stormLighter" && hotspotId === "stove") {
    refuse(api, "Lighting the stove would take kindling, coal, and time the mail boat isn't offering. The lamp first.");
    return true;
  }
  if (itemId === "wrench" && hotspotId === "drawer") {
    refuse(api, "Force the drawer and Bram will hear it from the shore. The key is in his coat, like everything else.");
    return true;
  }
  if (itemId === "brassKey" && hotspotId === "stairDoor") {
    refuse(api, "The stair door isn't locked. It never is. Keepers don't lock the way to the light.");
    return true;
  }
  if (hotspotId === "cat") {
    api.sfx.catPurr();
    api.petCat();
    api.say([N(`Miso inspects the ${item.name} with one eye, finds it beneath her, and goes back to sleep.`)]);
    return true;
  }
  if (hotspotId === "bram") {
    api.say([
      B(`What's that, the ${item.name}? Aye, useful thing. Put it where the lamp wants it, girl.`),
    ]);
    return true;
  }
  refuse(api, `The ${item.name} has no business there. The lamp is the whole evening.`);
  return true;
}

// Combining two satchel objects, for the players who try everything.
export function combineItems(firstId, secondId, api) {
  const pair = [firstId, secondId].sort().join("+");
  if (pair === "dampMatches+stormLighter") {
    api.say([
      W("Dry the matches with the lighter? The lighter is the better flame. The matches can retire."),
    ]);
    return true;
  }
  if (pair === "oilCanEmpty+spareWick") {
    api.say([W("Soak the wick in the can? Bram would rise from his chair. Wick in the burner, oil in the font.")]);
    return true;
  }
  refuse(api, "Those two have nothing to say to each other tonight.");
  return true;
}

export function examineItem(itemId, api) {
  api.say([N(ITEMS[itemId].look)]);
}

// --------------------------------------------------------------- hints ---

// The next honest step, in three strengths: a nudge, a direction, and
// Bram-grade plain speaking. The ladder follows the flags, so a hint is
// never about a puzzle already solved.
export function hintLines(level) {
  const f = state.flags;
  const step = (nudge, direction, plain) => [nudge, direction, plain][Math.min(level, 2)];

  if (f.lampLit) {
    return [N("The lamp is lit and turning. Go down and tell Bram — he will pretend he wasn't worried.")];
  }
  if (f.wickFitted && f.oilPoured && has("stormLighter")) {
    return [W(step(
      "Everything is ready. The lamp room is waiting for one small click.",
      "Up the stairs, to the great lamp, and use the storm lighter on her.",
      "Lamp room. Click the great lamp. Light her. The mail boat is watching.",
    ))];
  }
  if (!f.wickTaken) {
    if (!f.coatSearched) {
      return [W(step(
        "The spare wicks are locked away, and Bram keeps his whole system in one place.",
        "The wick drawer is in the cottage. Its key is in Bram's coat pocket, hanging by the window.",
        "Cottage: search Bram's coat for the brass key, then unlock the wick drawer and take the spare wick.",
      ))];
    }
    if (!f.drawerOpen) {
      return [W(step(
        "A brass key, a locked drawer. The evening writes itself.",
        "Use the brass key on the wick drawer in the cottage.",
        "Cottage: click the wick drawer with the brass key selected, then take the spare wick.",
      ))];
    }
    return [W("The drawer stands open and the wick is right there. Take it.")];
  }
  if (!f.canFilled && !f.oilPoured) {
    if (!f.canTaken) {
      return [W(step(
        "Oil next. The can lives where the oil lives.",
        "The empty oil can stands by the barrel in the cottage corner. Take it.",
        "Cottage corner: take the oil can beside the barrel.",
      ))];
    }
    if (!f.tapFixed) {
      if (!has("wrench")) {
        return [W(step(
          "The barrel tap is rusted shut. Something heavy and argumentative is required.",
          "Bram's toolbox sits by the rowboat on the shore. His good wrench is inside.",
          "Shore: open the toolbox by the boat, take the wrench, then use it on the oil barrel in the cottage.",
        ))];
      }
      return [W(step(
        "Wrench in hand, rusted tap in the cottage. An argument is scheduled.",
        "Use the wrench on the oil barrel to free its tap.",
        "Cottage: select the wrench, click the oil barrel, then fill the can at the tap.",
      ))];
    }
    return [W(step(
      "The tap turns and drips, patient. The can is empty. You see where this goes.",
      "Use the empty oil can on the barrel to fill it.",
      "Cottage: select the oil can, click the barrel. Full can, second of three.",
    ))];
  }
  if (!has("stormLighter")) {
    if (!f.matchesKnown) {
      return [W(step(
        "Wick and oil are in hand. A flame is the third thing — the cottage keeps matches.",
        "The matches are on the mantel above the stove. Take them and see.",
        "Cottage: take the matches from the mantel. Then we shall see what the sea-damp has done.",
      ))];
    }
    if (!f.askedFlame) {
      return [W(step(
        "Damp matches, no flame. Bram has lit pipes in gales; ask him.",
        "Go down to the shore and tell Bram the matches are soaked through.",
        "Shore: talk to Bram and choose 'The matches are soaked through.'",
      ))];
    }
    if (!f.spectaclesTaken) {
      return [W(step(
        "Bram wants his spectacles before he hands over the lighter. He lost them mending something.",
        "Search the rowboat on the shore — something glints under the bench seat.",
        "Shore: click the rowboat to take Bram's spectacles, then give them to him.",
      ))];
    }
    if (!f.spectaclesGiven) {
      return [W("Spectacles in the satchel, Bram on the shore. Give them to him and the lighter is yours.")];
    }
    return [W(step(
      "Bram can see again, and the matches are still damp. Remind him.",
      "Tell Bram about the soaked matches; he will lend the storm lighter.",
      "Shore: talk to Bram, choose 'The matches are soaked through.'",
    ))];
  }
  // Has wick, oil and flame in some form; the lamp room is the answer.
  if (!f.wickFitted) {
    return [W(step(
      "Everything is in the satchel. The lamp wants them in order: wick, oil, flame.",
      "Up the cottage stairs to the lamp room, and tend the great lamp.",
      "Lamp room: click the great lamp to fit the wick, again to pour the oil, once more with the lighter.",
    ))];
  }
  if (!f.oilPoured) {
    return [W("The wick is seated. Pour the oil next — click the great lamp with the full can.")];
  }
  return [W("Wick seated, oil poured, lighter in hand. Light her.")];
}

export function endingLines() {
  return [
    N("The beam turns over black water, and the mail boat turns with it, safe into the harbour mouth."),
    B("Fifty years I kept that light, and it never once lit itself. Tonight it had help."),
    W("Wick, oil, flame. That's the whole of it, you said."),
    B("Aye. And a keeper to do it. The log will say so, Wren. I already wrote it."),
  ];
}
