import { sets } from "./library";

// The kinds of sound that people look for by name, each with a page where the
// same moment can be heard from every preset. A page is only worth having if
// it says something the others don't: what's asked about this kind of sound,
// answered with what's true of these.

export interface SoundKind {
  /** Its address under /library. */
  slug: string;
  /** In a list of them. */
  label: string;
  /** What people search for, with “sound effects” after it. */
  title: string;
  about: string;
  /** From every preset, the first one first. */
  sounds: string[];
  /** Recorded real things that go with them. */
  things?: string[];
  questions: { ask: string; answer: string }[];
}

/** In seconds, with one digit that says something. */
function inSeconds(ms: number, round = Math.round) {
  const step = ms < 95 ? 10 : 100;
  return `${(round(ms / step) * step) / 1000}`;
}
const lengths = (id: string) =>
  sets.map(({ sounds }) => sounds[id].ms).sort((a, b) => a - b);
const half = sets.length >> 1;
/** How long half of them take at most, and the other half at least. */
const atMost = (id: string) => inSeconds(lengths(id)[half - 1], Math.ceil);
const atLeast = (id: string) => inSeconds(lengths(id)[half], Math.floor);
/** The shortest and the longest of a sound, over all presets. */
const from = (id: string) => {
  const all = lengths(id);
  return `${inSeconds(all[0])} to ${inSeconds(all.at(-1)!)} seconds`;
};
const many = sets.length;

export const soundKinds: SoundKind[] = [
  {
    slug: "click-sounds",
    label: "Button clicks",
    title: "Button click",
    about:
      "The same click from felt, stone, paper, glass and a typewriter. Press through them until one feels like your button.",
    sounds: ["click", "press", "release", "double-click", "long-press"],
    questions: [
      {
        ask: "What makes a good button click sound?",
        answer: `It’s short, dry and quiet. People hear it more than anything else in an app, so it has to be over before the next press. Half of the ${many} clicks here take ${atMost("click")} seconds or less. The recorded ones have three takes that play in turn, so ten presses don’t sound like a loop.`,
      },
      {
        ask: "Should every button make a sound?",
        answer:
          "Every button can, if they all share one click. Keep the other sounds for what a button did, like a payment or a message that went out. Links are better left silent, as the next page is answer enough.",
      },
      {
        ask: "Should a click play on press or on release?",
        answer:
          "On release. That’s when a button does something, and until then people can still slide off it. A button that’s held, like push to talk, has two sounds: one as it goes down and one as it comes back up.",
      },
    ],
  },
  {
    slug: "notification-sounds",
    label: "Notifications",
    title: "Notification",
    about:
      "Something new for you, said by a bell, a bird, a piano or a drop of water. Quiet enough for a room with other people in it.",
    sounds: ["notify", "mention", "info", "warning"],
    things: ["desk-bell", "door-knock"],
    questions: [
      {
        ask: "How long should a notification sound be?",
        answer: `Under two seconds, and often far less. The ones here take ${from("notify")}. It’s heard by someone who’s looking at something else, so a shape they can recognise matters more than how loud it is.`,
      },
      {
        ask: "When should an app play a notification sound?",
        answer:
          "When there’s something new that people would want to look up for. Play one for several that come at once, none for what someone did themselves, and keep the mention for messages that are about them.",
      },
      {
        ask: "Can a website play a notification sound by itself?",
        answer:
          "Only after someone has pressed something on it. Browsers keep most pages silent until then, so show the notification as well, and never count on the sound alone.",
      },
    ],
  },
  {
    slug: "success-sounds",
    label: "Success",
    title: "Success",
    about: `It worked, said in ${many} ways, from a piano to three drops of water. People know before they’ve read a word.`,
    sounds: ["success", "complete", "found"],
    things: ["stamp", "pencil-tick"],
    questions: [
      {
        ask: "What makes a sound feel like success?",
        answer: `It goes up and is left to ring, where an error is low and stops. The ones here take ${from("success")}, as good news may take longer than a click.`,
      },
      {
        ask: "Which actions deserve a success sound?",
        answer:
          "Those that people waited for, or weren’t sure about: a save, a form, an upload. If anyone can see at once that it worked, like a switch that moved, the switch’s own sound is enough.",
      },
      {
        ask: "What’s the difference between success and complete?",
        answer:
          "Success is for one thing that worked. Complete is for the last of many, like a list with everything ticked or a long upload. Used that way, people learn which of the two means they’re finished.",
      },
    ],
  },
  {
    slug: "error-sounds",
    label: "Errors",
    title: "Error",
    about:
      "It didn’t work, said once and without shouting. Low, short, and never a buzzer.",
    sounds: ["error", "refuse", "not-found", "warning"],
    things: ["safe-stuck", "knob-end"],
    questions: [
      {
        ask: "What should an error sound like?",
        answer: `Low, short and calm. People hear it when they’re already annoyed, so it says no once and stops. Half of the errors here are over in ${atMost("error")} seconds.`,
      },
      {
        ask: "Should a form play a sound for every wrong field?",
        answer:
          "No, once, when it’s sent and something is missing. A sound for each field while someone is still typing is a scolding. For something that can’t be dropped or pressed there, the softer refuse is enough.",
      },
      {
        ask: "Is an error sound enough by itself?",
        answer:
          "Never. Some people have their sound off, and some can’t hear it. The screen has to say the same thing: what went wrong, and what to do about it.",
      },
    ],
  },
  {
    slug: "toggle-sounds",
    label: "Switches",
    title: "Toggle switch",
    about:
      "On and off as a pair, so people hear which way it went. With a real wall switch and the knob of a car radio.",
    sounds: ["toggle-on", "toggle-off", "check", "uncheck", "select"],
    things: ["light-on", "light-off", "radio-on", "radio-off"],
    questions: [
      {
        ask: "Should on and off have different sounds?",
        answer:
          "Yes. It’s the one place where sound says more than a click: people know which way a switch went without looking back at it. On should go up and off come down, and both should be from the same preset.",
      },
      {
        ask: "What’s a good sound for a dark mode switch?",
        answer:
          "A real switch on a wall. There’s one here, made from recordings of it going on and off, and it goes with any preset. Play it as the theme changes, on for light and off for dark.",
      },
      {
        ask: "Do checkboxes need another sound than switches?",
        answer:
          "It helps, as they do different things. A switch acts right away, and a checkbox marks something as done or chosen. In a list where people tick ten in a row, the sound for ticking is heard ten times, so take a preset where it’s short.",
      },
    ],
  },
  {
    slug: "typing-sounds",
    label: "Typing",
    title: "Typing and keyboard",
    about:
      "Keys, digits and Enter in every preset, and a real typewriter with its bell and carriage.",
    sounds: ["key", "backspace", "enter", "digit"],
    things: ["type-key", "type-space", "type-return", "type-bell"],
    questions: [
      {
        ask: "Should typing in an app make a sound?",
        answer:
          "Only for people who ask for it. They’d hear it more than everything else together, so have it off at first. In a writing app it can be a mode of its own, with a key for each letter and the carriage for a new line.",
      },
      {
        ask: "How do I keep typing sounds from repeating?",
        answer:
          "Record more than one of each and play them in turn. The real typewriter key here has six takes, no two of them the same, and the player picks the next one by itself.",
      },
      {
        ask: "Should a PIN sound the same for every digit?",
        answer:
          "Yes. With a tone for each number, like on an old phone, anyone nearby could hear the code. One sound for all of them still tells people that a digit went in.",
      },
    ],
  },
  {
    slug: "hover-sounds",
    label: "Hover and sliders",
    title: "Hover and slider",
    about:
      "The quietest sounds there are, for a pointer passing by and each step of a slider.",
    sounds: ["hover", "slide", "step-up", "step-down"],
    things: ["knob-tick", "radio-tune"],
    questions: [
      {
        ask: "Should a website have hover sounds?",
        answer:
          "Not unless people turn them on. A pointer crosses a dozen things on its way to one, and each would make a sound. They suit games and portfolios, where looking around is the point. Here nothing in a preset is quieter.",
      },
      {
        ask: "What should a slider sound like?",
        answer: `A tick for each step, so short that many of them in a row still sound like one movement. Half of the ones here take ${atMost("slide")} seconds or less. A slider without steps is better left silent.`,
      },
      {
        ask: "Do hover sounds work on phones?",
        answer:
          "No, as nothing hovers over a touchscreen. Don’t let a tap play the hover sound and then the click, which is what happens when both are tied to the same element.",
      },
    ],
  },
  {
    slug: "message-sounds",
    label: "Messages",
    title: "Message",
    about:
      "Off it goes, and one comes in. For chats, comments, likes and reactions.",
    sounds: ["send", "receive", "mention", "reaction", "like"],
    things: ["bubble-pop"],
    questions: [
      {
        ask: "Should sent and received messages sound different?",
        answer:
          "Yes, or people can’t tell their own message from an answer. Play send as it leaves, and receive as one arrives, both from the same preset so that they sound like two sides of one conversation.",
      },
      {
        ask: "When should a chat stay silent?",
        answer:
          "When several messages come in at once, play one. For a conversation that isn’t open, use the notification in place of receive. And what someone sent from their phone needn’t sound on their laptop.",
      },
      {
        ask: "What sound should a like make?",
        answer: `A small one, as people like many things in a row. Half of the likes here are over in ${atMost("like")} seconds. Leave taking it back silent, or play the plain click.`,
      },
    ],
  },
  {
    slug: "payment-sounds",
    label: "Payments",
    title: "Payment",
    about:
      "The card went through, or it didn’t. With coins, and an old till that springs open.",
    sounds: ["paid", "declined", "coupon", "add"],
    things: ["till-open", "till-key", "coin-toss", "coin-land"],
    questions: [
      {
        ask: "When should a payment sound play?",
        answer:
          "When the payment has gone through, and not when the button is pressed. The button has its click, then comes the wait, and paid is the answer. If it plays early and the card is refused, people stop trusting it.",
      },
      {
        ask: "What should a declined card sound like?",
        answer:
          "Discreet, as someone may be standing at a counter. It’s a sound of its own here and not the plain error, because it means something else: try another card, not try again.",
      },
      {
        ask: "What else in a checkout can have a sound?",
        answer:
          "Something landing in the bag, and a discount code that works. That one is the best moment in a checkout, and nearly always silent.",
      },
    ],
  },
  {
    slug: "game-sounds",
    label: "Games",
    title: "Game UI",
    about:
      "Levels, goals and celebrations that match the menus around them, with cards, coins and stars to go with any style.",
    sounds: ["level-up", "goal", "celebrate", "time-up", "select"],
    things: ["star", "card-deal", "card-flip", "card-shuffle", "coin-toss"],
    questions: [
      {
        ask: "Which sounds does a game’s menu need?",
        answer:
          "Fewer than you’d think: one for moving between options, one for choosing, and one each for opening and closing. Take them from the same preset as the rewards, and the menu sounds like part of the game.",
      },
      {
        ask: "How long can a reward sound be?",
        answer: `The rarer it is, the longer. Celebrations here take up to ${inSeconds(lengths("celebrate").at(-1)!)} seconds, for what happens once in a while. For a point or a coin, use something as short as a click, or the tenth one is a nuisance.`,
      },
      {
        ask: "Do these work in Unity, Godot and Unreal?",
        answer:
          "They’re MP3 files, which Unity and Godot import as they are. For Unreal, WAV is the safe choice, so convert them first. They’re free for games you sell, too.",
      },
    ],
  },
  {
    slug: "camera-sounds",
    label: "Camera and recording",
    title: "Camera shutter",
    about:
      "A picture is taken, or a recording starts and stops. With the shutters of three real film cameras.",
    sounds: ["shutter", "record", "record-stop", "play", "pause"],
    things: ["film-shutter", "film-wind"],
    questions: [
      {
        ask: "When should a shutter sound play?",
        answer:
          "At the moment the picture is taken, and not when the button is pressed. People hold still until they hear it, so an early one gives you blurred photos.",
      },
      {
        ask: "How do I keep the start sound out of a recording?",
        answer:
          "Play it first, and open the microphone once it’s over. The same goes for the end: close the microphone, then play the stop.",
      },
      {
        ask: "Is there a real camera shutter here?",
        answer:
          "Yes, from three old film cameras, one for each take, and the film being wound on to the next picture. The other shutters are each made in the style of their preset.",
      },
    ],
  },
  {
    slug: "lock-sounds",
    label: "Locks and sign-in",
    title: "Lock and unlock",
    about:
      "Shut and safe, or you’re in. For passwords, codes, faces and front doors.",
    sounds: ["lock", "unlock", "verified", "not-verified"],
    things: ["safe-open", "safe-tick", "door-open", "door-close"],
    questions: [
      {
        ask: "What should unlocking sound like?",
        answer: `Like something opening: up, and a little longer than the lock. Half of the unlocks here take more than ${atLeast("unlock")} seconds and half of the locks more than ${atLeast("lock")}, as one lets you in and the other is just shut.`,
      },
      {
        ask: "When should an app play a lock sound?",
        answer:
          "When it’s really locked. For a door that’s when the lock reports back, and for a vault it’s also when it shuts by itself, so that people know it did.",
      },
      {
        ask: "What about a wrong password?",
        answer:
          "Use not verified, or the plain error, once and quietly. It plays when the whole password has been checked, never while someone types, which would tell others how far they got.",
      },
    ],
  },
  {
    slug: "timer-sounds",
    label: "Timers and alarms",
    title: "Timer and alarm",
    about:
      "Time’s up, from a soft gong to a real timer with a bell. Wound up, ticking and ringing.",
    sounds: ["time-up", "progress", "refresh"],
    things: ["timer-wind", "timer-tick", "timer-ring", "desk-bell"],
    questions: [
      {
        ask: "What’s a good sound for the end of a timer?",
        answer: `One that reaches people in another room without startling those beside it. The ones here take ${from("time-up")}. Play it again every few seconds until someone answers, rather than making it louder.`,
      },
      {
        ask: "Should a timer tick?",
        answer:
          "In the last few seconds it helps, as people get ready. All the way through it makes them nervous, unless that’s the point, like in a quiz.",
      },
      {
        ask: "Will a timer ring in a browser tab I’m not looking at?",
        answer:
          "Yes, if you’ve pressed something on the page before, but it can be a little late, as browsers slow down tabs in the background. Work out the time that’s left from the clock, not by counting seconds.",
      },
    ],
  },
  {
    slug: "menu-sounds",
    label: "Menus and dialogs",
    title: "Menu open and close",
    about:
      "Opening and closing as a pair, for menus, dialogs, drawers and everything that unfolds.",
    sounds: ["open", "close", "expand", "collapse", "dialog", "command"],
    things: ["drawer-open", "drawer-close"],
    questions: [
      {
        ask: "Should opening a menu make a sound?",
        answer:
          "It can, in place of the click and never on top of it. One press is one sound. Then opening and closing are a pair, and people hear which way something went.",
      },
      {
        ask: "Why does a dialog have its own sound?",
        answer: `It asks for an answer, where a menu only offers one. It’s the longer of the two in every preset here: half of the dialogs take more than ${atLeast("dialog")} seconds, and half of the menus more than ${atLeast("open")}.`,
      },
      {
        ask: "What suits a panel that slides in from the side?",
        answer:
          "A drawer. The one here is from an old kitchen cabinet, pulled out and pushed back in. Start it with the movement, and let the panel take about as long as the sound does.",
      },
    ],
  },
  {
    slug: "swipe-sounds",
    label: "Swiping and dragging",
    title: "Swipe and drag",
    about:
      "Next, back, picked up and put down. With real pages that turn, and wood put down on wood.",
    sounds: ["next", "back", "lift", "drop", "snap", "swap", "archive"],
    things: ["page-turn", "page-back", "block-lift", "block-place"],
    questions: [
      {
        ask: "What sounds does drag and drop need?",
        answer: `Two at least: one as something is picked up, and one as it lands. A third for each time the others make room tells people where it would go. That one is heard a lot, so keep it the shortest: half of the ones here are over in ${atMost("swap")} seconds.`,
      },
      {
        ask: "When should a swipe sound play?",
        answer:
          "When it’s decided, which is when the card passes the point of no return or the finger lets go. On the first touch it would also sound for a swipe that’s taken back.",
      },
      {
        ask: "Should a page-turn sound play while scrolling?",
        answer:
          "No. Scrolling is something people do all the time without thinking, and it should stay silent. Play it for going from one page or chapter to the next.",
      },
    ],
  },
  {
    slug: "ai-sounds",
    label: "AI assistants",
    title: "AI chat and assistant",
    about:
      "It’s thinking, it starts to write, and that was all of it. For assistants, agents and suggestions as you type.",
    sounds: [
      "thinking",
      "answer",
      "answer-done",
      "stop",
      "suggestion",
      "accept",
    ],
    questions: [
      {
        ask: "Which moments of an AI chat should have a sound?",
        answer:
          "The first word of the answer, and the end of a long one. That’s what lets people look away while it works. A sound for every word that’s written is tiring within a minute.",
      },
      {
        ask: "What should an assistant sound like while it thinks?",
        answer: `Nearly nothing. The one here takes ${from("thinking")}, so play it every second or so until there’s an answer. Leave it out when answers come within a second or two.`,
      },
      {
        ask: "Should a suggestion make a sound when it appears?",
        answer:
          "Not if it comes with every pause in typing. Play accept when someone takes it, and keep the suggestion itself for those that are rare and worth a look.",
      },
    ],
  },
  {
    slug: "call-sounds",
    label: "Calls and meetings",
    title: "Call and meeting",
    about:
      "Ringing, joining, leaving and the microphone going off. With the receiver of an old phone, picked up and put down.",
    sounds: [
      "ring",
      "call-start",
      "call-end",
      "join",
      "leave",
      "mic-on",
      "mic-off",
    ],
    things: ["phone-lift", "phone-down", "phone-dial"],
    questions: [
      {
        ask: "Should muting the microphone make a sound?",
        answer:
          "Yes, it’s one of the most useful there is. Let off come down and on go up, and people know whether they can be heard without looking for a small icon. Only they should hear it, not the others in the call.",
      },
      {
        ask: "Should everyone hear when someone joins?",
        answer:
          "In a small call, yes. From about ten people on, it’s noise, as they come and go all the time. Play one for all who join in the same few seconds.",
      },
      {
        ask: "How does a ringtone repeat?",
        answer: `The ring here takes ${from("ring")}. Play it, wait about two seconds, and play it again until someone answers. The silence between is what makes it a phone and not an alarm.`,
      },
    ],
  },
  {
    slug: "delete-sounds",
    label: "Delete, copy and undo",
    title: "Delete, copy and undo",
    about:
      "Gone, back again, and now there are two. With a page torn out of a notebook.",
    sounds: ["delete", "undo", "copy", "add"],
    things: ["page-tear", "pencil-line"],
    questions: [
      {
        ask: "What should deleting something sound like?",
        answer:
          "Final, but not alarming. It goes down and ends. If it can be undone, play undo when someone does, and they hear that the mistake is taken back.",
      },
      {
        ask: "Should copying make a sound?",
        answer:
          "Yes, as nothing else on the screen shows that it worked. Play it once the text is really on the clipboard, which can fail, and leave the button’s click out so that only one is heard.",
      },
      {
        ask: "Is a trash can sound a good idea?",
        answer:
          "Crumpled paper is a nice joke once. For something people do every day, a short sound from the same preset as the rest wears better. If you want paper, there’s a real page being torn out here.",
      },
    ],
  },
];

/** The kind a sound belongs to first of all. */
export const kindOfSound = (sound: string) =>
  soundKinds.find(({ sounds }) => sounds.includes(sound));
