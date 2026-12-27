import type { SetId } from "./library";

// What a preset's own page says about it. Each is true of how it's made, in
// `library/`, so read its recipes there before changing one.

export interface Story {
  /** What people would search for: “piano”, before “UI sounds”. */
  like: string;
  /** What you hear in it, and what its moments are. */
  text: string;
}

export const stories: Record<SetId, Story> = {
  halo: {
    like: "modern",
    text: "Made of light rather than of things. Soft tones sit over the ring of thin glass, with a low push under the moments that matter. Success climbs and is left to glow, and an error is two low tones that stop. When something’s deleted, air goes by.",
  },
  marimba: {
    like: "marimba",
    text: "Soft mallets on bars of rosewood. A press is short, on a bar that a finger stops, and what has something to say is left to ring: success is C, E and G, one after the other. An error is two bars right next to each other, hit hard.",
  },
  kalimba: {
    like: "kalimba",
    text: "Thumbs on steel tines, on a small wooden box. You hear the box first and then the note, and a thumb stops what rings. Success is three tines going up. An error is a tine that’s stopped too soon, twice.",
  },
  "music-box": {
    like: "music box",
    text: "A steel comb, a drum with pins, and the box they’re screwed to. It’s so pure and so small because a tooth’s overtones are too far away to be heard as part of its note. An error is the drum stuck on one tooth, and when something’s deleted, the box runs down.",
  },
  nylon: {
    like: "guitar",
    text: "A classical guitar, mostly stopped by the palm, so a click is short and only good news rings. An error is two dead strings. Notifications are harmonics: a finger rests on the string, and only a bell is left of the note.",
  },
  tabla: {
    like: "tabla",
    text: "The two drums of a tabla. The small one sings, as the black paste in the middle of its skin pulls its pitches into line. The low one bends under the heel of the hand, and it’s what success ends on, climbing.",
  },
  bronze: {
    like: "gong and singing bowl",
    text: "Small bowls and flat gongs. Bronze hardly loses any of its sound, so a hand has to stop each of them, and no casting is quite round, which gives every note a slow shimmer. An error is two that don’t agree, stopped with the flat of the hand.",
  },
  camera: {
    like: "mechanical",
    text: "A steel shutter, dials that click into place, a button with a half press, and a small metal case around it all. Success is a soft shutter with bright notes over it. An error is the blades catching, twice, with nothing getting through.",
  },
  paper: {
    like: "paper",
    text: "Cards, pages and a fingertip on a wooden desk, with almost no notes. What rises and falls is the brush of the paper, as it goes by faster or slower. An error is a short tear. Something deleted is crumpled, thrown, and lands in the bin.",
  },
  porcelain: {
    like: "porcelain",
    text: "A cup rings like a small bell. What it holds sets its note, and what it stands on stops it. Success is three taps with the spoon, going up. An error is a dull cup with a crack in it, and then a lower one.",
  },
  latch: {
    like: "lock and key",
    text: "The ironwork of a door: metal slides, a spring lets go, a tongue lands in its plate, and last the wood behind it answers, low and slow. A notification is the door meeting the bell above it. An error is a handle that goes down while nothing gives.",
  },
  denim: {
    like: "zip and fabric",
    text: "Zips, press studs and heavy cloth. A zip has no note of its own: its teeth go by one at a time, and a faster hand makes them a higher buzz. Success is a press stud and two small taps. An error is the zip getting stuck.",
  },
  water: {
    like: "water",
    text: "What you hear of a drop is the bubble it pulls under, and a smaller bubble is a higher note. Success is three drops into a glass, each higher than the last. Something deleted goes down the drain.",
  },
  wren: {
    like: "bird",
    text: "A garden early in the day. The small bird is quick and high, the blackbird whistles lower, and a dove says that something’s wrong. Deleting something startles one of them off its perch.",
  },
  grove: {
    like: "forest",
    text: "Under the trees, with leaves, twigs and a hollow log. Success is three knocks on the log, going up. An error is a twig that snaps, twice. A notification is a woodpecker.",
  },
  frost: {
    like: "ice and snow",
    text: "Thin ice rings a little like glass, only duller and shorter. Snow is a great many small breaks, no two the same size, and under it all a frozen lake answers. Success is three taps on the ice, going up. An error is the ice cracking, twice.",
  },
  ember: {
    like: "campfire",
    text: "A match, a small fire and its iron. Every crack is a pocket of steam that opens, and the flame under it only flutters. An error is water on the fire. A notification is two taps on the pot: it’s ready.",
  },
  pebble: {
    like: "stone",
    text: "What you hear of a river stone is the click of it being pushed aside, and its size is its pitch. Only long, flat stones have a note, like those in a stone chime, and they’re the ones that say when something worked. Something deleted is a spilled handful.",
  },
  bamboo: {
    like: "bamboo",
    text: "Canes that knock together in a garden. You hear two things at once: the wood, which stops soon, and the air shut inside it, which holds the note. Success is three canes, going up, with a breath through the last. A notification is two.",
  },
  vault: {
    like: "bank safe",
    text: "A bank’s safe, in a room of concrete. The dial and the tumblers are small and quick. Then steel as thick as an arm lands, and the whole door answers under it. An error is the handle stopping against the bolts.",
  },
  cassette: {
    like: "tape deck",
    text: "A tape deck from about 1983. Its keys are long levers, so a press is plastic, then steel, then the whole case. Its notes come off a tape that wavers. An error plays, and drags. Something deleted is the tape being eaten.",
  },
  reel: {
    like: "cinematic",
    text: "What a launch film sounds like: air that moves with the picture, a rise that makes you wait, and a hit that lands on the cut. Success is all of them in a row. An error is two dark stabs, and when something’s deleted, everything falls away.",
  },
  quest: {
    like: "fantasy game",
    text: "What an adventurer carries, in a hall of stone. Success is three notes on a harp. An error is a blade turned away by a shield. Something deleted is a flask, thrown at the wall, and a notification is something small and bright that found you.",
  },
  upright: {
    like: "piano",
    text: "A soft piano in a small room. A finger on a key is mostly wood, and what’s said is said in chords, the way a pianist would: a question stays open, an answer comes home, and something that’s off stops its strings. Its pedals and the pages on its stand are in it too.",
  },
  typewriter: {
    like: "typewriter",
    text: "A writer’s desk. What you press is a key, what worked is the bell at the end of a line, and what went wrong is two keys that jam. It counts and never sings: what tells two moments apart is their rhythm. Something deleted is torn off and crumpled.",
  },
  lounge: {
    like: "jazz",
    text: "The last set of the night. Hands snap, brush and tap, a vibraphone answers in jazz chords, and a double bass says where home is. Everything swings, so the second of two is always a little late.",
  },
  cafe: {
    like: "coffee shop",
    text: "A corner table, and the counter behind it. What you touch is cups, spoons and saucers. Success is a spoon on three glasses, each filled differently. A notification is the bell on the counter, a payment is the till, and what takes a while is steam and beans.",
  },
  baroque: {
    like: "harpsichord",
    text: "A writing room in an old house. A harpsichord can’t play louder or softer, so it says things with ornaments: a trill when something worked, and a diminished chord for trouble. What you touch is brass clasps, a quill and velvet.",
  },
  watchmaker: {
    like: "clock and watch",
    text: "A bench under a lamp. It tells you things the way a repeating watch tells the time in the dark: by how many strikes, and on which of its two gongs. The larger moments are the quarters that tower clocks have struck since 1793. Everything else is a small steel part that clicks into place.",
  },
  teahouse: {
    like: "zither",
    text: "A small room with doors made of paper. After a string is plucked, the left hand bends it: a yes is a note that’s pushed up to where it belongs, and a no is one that’s let go of. Around the zither are clay cups, water and bamboo.",
  },
  storybook: {
    like: "cartoon",
    text: "A picture book that’s read out loud, with a few musicians beside it. The mouse is a plucked violin, the bird a recorder, the bear a bassoon, and whatever falls is a whistle that slides. It’s timed the way cartoons are, with a gap before the joke.",
  },
  workshop: {
    like: "tool",
    text: "A carpenter’s bench. A nail sounds higher the further it’s in, a ratchet only turns one way, and when something’s done, a hammer comes down on the anvil and bounces. An error is a bent nail. Something deleted is sawn off.",
  },
  carnival: {
    like: "percussion",
    text: "A street band, coming round the corner, without a note in it. What tells you something is the rhythm, and whose drum it is: an open hand is a yes, and a hand that stays on the skin is a no. Success is a roll that ends on a cowbell.",
  },
  wood: {
    like: "wood",
    text: "A hard stick on a small block, on a desk. Each sound is over at once, and as much knock as note. It has the least to say about itself of all of them, so it suits an app that’s open the whole day.",
  },
  glass: {
    like: "glass",
    text: "A fingernail on a wine glass: high, clean and slow to fade. Because it rings on, it’s at its best where people press few things and each one matters, and less so in a tool with a hundred buttons.",
  },
  bubble: {
    like: "bubble",
    text: "Small pops. Each one rises a little for as long as it rings, as a bubble does when it nears the top. It’s friendly without playing a tune, which is why it goes with chats and with apps for children.",
  },
  soft: {
    like: "soft",
    text: "A felt mallet on something low, where only the deepest part of what it strikes rings. There’s nothing sharp in it, so it’s one for the evening, for reading and for falling asleep.",
  },
  bell: {
    like: "bell",
    text: "A handbell, with a hand on it sooner than most ringers would. Its click is half a second long, the longest of all presets, so take it for reminders and timers rather than for buttons that people press all day.",
  },
  arcade: {
    like: "8-bit",
    text: "An old console’s pulse wave, which jumps up an octave as fast as those machines could change notes. Coins, levels and streaks are what it was made for, and it makes an ordinary form feel like a game.",
  },
  switch: {
    like: "crisp click",
    text: "A plastic key that touches, then lands a hundredth of a second later on a plate that rings a bit. You hear both, and that’s what makes a press feel exact. For dashboards, controls and tools.",
  },
  air: {
    like: "whoosh",
    text: "Something passing by: louder and higher the faster it goes, and without a note in it. It goes with things that move, such as pages, maps and panels, and is easy to forget about, which is a good thing in an app.",
  },
  keys: {
    like: "keyboard",
    text: "A keyboard, one key at a time and close by. It’s the preset for people who like the sound of typing, in a code editor or a page to write on.",
  },
};
