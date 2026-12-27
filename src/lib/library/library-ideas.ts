// What to suggest for an app: the sounds that each kind of app has moments for,
// and what's easy to miss there. For the MCP link.

export interface Ideas {
  /** On top of `USUAL`, the most important first. */
  moments: string[];
  /** Sounds of real things that suit it. */
  things: string[];
  ideas: string[];
}

/** What nearly every app has. */
export const USUAL = [
  "click",
  "toggle-on",
  "toggle-off",
  "select",
  "tab",
  "open",
  "close",
  "dialog",
  "success",
  "error",
];

const list = (words: string) => words.split(" ");

export const ideasFor: Record<string, Ideas> = {
  ai: {
    moments: list(
      "thinking answer answer-done stop send suggestion accept copy",
    ),
    things: [],
    ideas: [
      "Play `thinking` every second or so while the model works and `answer` with its first word, so people can look away until it's there.",
      "Play `accept` when Tab takes a suggestion. Leave the suggestion itself silent if it comes with every pause.",
    ],
  },
  finance: {
    moments: list("paid declined digit verified not-verified lock unlock copy"),
    things: list("till-open coin-toss"),
    ideas: [
      "Play `digit` for each number of a code and `verified` at the end, so that a code can be typed without looking.",
      "Keep `declined` for the card and `error` for everything else. They mean different things to someone who's paying.",
    ],
  },
  work: {
    moments: list("check uncheck notify copy undo archive filter sort command"),
    things: [],
    ideas: [
      "People have this open all day. Leave out what's pressed hundreds of times, and keep what tells them that something worked.",
      "Play `undo` with the undo toast, so that a mistake is heard as something that can be taken back.",
    ],
  },
  editor: {
    moments: list(
      "snap swap refuse group ungroup undo zoom-in zoom-out command copy",
    ),
    things: list("knob-tick block-place"),
    ideas: [
      "Play `snap` as something lines up. It's noticed sooner than a guide line, and lets people look at the canvas.",
      "Play `refuse` when something can't be dropped there, before they let go.",
    ],
  },
  writing: {
    moments: list("enter check copy undo archive share"),
    things: list("type-key type-return type-bell pencil-line page-turn"),
    ideas: [
      "Offer a typewriter mode, off at first: `type-key` for each letter and `type-return` for each new line.",
      "Play `pencil-line` when something is crossed off a list.",
    ],
  },
  reading: {
    moments: list("next back like share"),
    things: list("page-turn page-back"),
    ideas: [
      "Play `page-turn` between chapters or pages, and never while someone scrolls.",
      "Keep everything else silent on the page they read.",
    ],
  },
  chat: {
    moments: list("send receive mention reaction notify like join leave"),
    things: list("door-knock"),
    ideas: [
      "Give `mention` to messages that are about them and `receive` to the rest, so they know without looking.",
      "Play `receive` only for the conversation that's open, and `notify` for the others, once for several at a time.",
    ],
  },
  shop: {
    moments: list(
      "add paid coupon declined delete like step-up step-down filter",
    ),
    things: list("till-open zip-up"),
    ideas: [
      "Play `add` as the item lands in the bag, so that people know without the bag having to open.",
      "Play `coupon` when a code takes something off. It's the best moment in a checkout, and usually silent.",
    ],
  },
  food: {
    moments: list("add paid declined complete notify step-up step-down"),
    things: list("desk-bell till-open cork-pop timer-ring"),
    ideas: [
      "Play `desk-bell` when an order is ready. Everyone knows what it means.",
      "In a recipe, play `timer-ring` for a timer, as hands are busy and eyes are elsewhere.",
    ],
  },
  travel: {
    moments: list("found not-found next back paid zoom-in zoom-out"),
    things: list("flap-run stamp"),
    ideas: [
      "Play `flap-run` as departures or prices change, like the board in a station.",
      "Play `stamp` when a trip is booked.",
    ],
  },
  health: {
    moments: list("check uncheck complete goal notify time-up"),
    things: list("water-drop"),
    ideas: [
      "Play `check` for a habit, a dose or a glass of water that's logged, and `goal` when the day is complete.",
      "Never use `error` for a result. Say it in words, in silence.",
    ],
  },
  wellbeing: {
    moments: list("complete goal time-up play pause"),
    things: list("water-drop"),
    ideas: [
      "Play one sound at the start of a session and one at its end, and nothing in between.",
      "Missing a day deserves no sound at all.",
    ],
  },
  learning: {
    moments: list("next complete goal level-up celebrate refuse"),
    things: list("star stamp page-turn"),
    ideas: [
      "Use `refuse` for a wrong answer rather than `error`. It's softer, and it's heard a lot.",
      "Play `star` for each star. It goes a note higher every time.",
    ],
  },
  kids: {
    moments: list("celebrate reaction add drop next"),
    things: list("bubble-pop star block-place zip-up"),
    ideas: [
      "Let everything answer, even what isn't a button: `bubble-pop` for whatever they poke.",
      "Put the mute switch where a parent finds it, on the first screen.",
    ],
  },
  games: {
    moments: list("goal level-up celebrate time-up add refuse"),
    things: list("coin-toss card-deal card-flip"),
    ideas: [
      "Keep `level-up` and `celebrate` rare, or they stop meaning anything.",
      "Play `add` for what's collected, and let several at once overlap.",
    ],
  },
  music: {
    moments: list("play pause next back like record record-stop slide"),
    things: list("knob-tick radio-on radio-tune"),
    ideas: [
      "While music plays, turn the interface down with `setVolume(0.4)`, or off.",
      "Play `knob-tick` for a volume knob, and nothing for a slider that already changes what's heard.",
    ],
  },
  media: {
    moments: list(
      "shutter record record-stop play pause upload progress complete",
    ),
    things: list("film-shutter film-wind"),
    ideas: [
      "Play `record` before the recording starts, or it's in the recording.",
      "Play `complete` when a long export is done, even in another tab.",
    ],
  },
  home: {
    moments: list("step-up step-down slide lock unlock"),
    things: list("light-on light-off door-open door-close knob-tick"),
    ideas: [
      "Play `light-on` when the lamp has really gone on, and not when it's pressed.",
      "Play `lock` when the door has reported that it's locked.",
    ],
  },
  security: {
    moments: list("digit verified not-verified lock unlock copy"),
    things: list("safe-tick safe-open safe-stuck"),
    ideas: [
      "Play `lock` when the vault locks itself, so that people know it did.",
      "Play the same `digit` for every number, so that nobody can hear a code.",
    ],
  },
  portfolio: {
    moments: list("next back copy like"),
    things: list("light-on page-turn drawer-open"),
    ideas: [
      "One sound people remember is enough: `light-on` for a theme switch, or `copy` on the email address.",
      "Start muted if it opens with video, and show the switch.",
    ],
  },
  culture: {
    moments: list("next back zoom-in zoom-out like"),
    things: list("page-turn drawer-open"),
    ideas: [
      "Play `drawer-open` as a collection opens, like the flat files in an archive.",
      "Stay silent on the page of a work.",
    ],
  },
  sport: {
    moments: list("goal level-up time-up complete record"),
    things: list("timer-ring"),
    ideas: [
      "Play `time-up` for intervals, as nobody looks at a screen while running.",
      "Play `step-up` for each rep, so that people can count without counting.",
    ],
  },
  nature: {
    moments: list("refresh zoom-in zoom-out found notify"),
    things: list("water-drop"),
    ideas: [
      "Play `water-drop` when rain is on its way.",
      "Play `refresh` only when someone pulls, and not when it loads by itself.",
    ],
  },
  reminders: {
    moments: list("check uncheck add delete complete notify time-up drop"),
    things: list("timer-wind timer-tick timer-ring desk-bell"),
    ideas: [
      "Play `timer-wind` as a timer is set, and `timer-ring` when it's done.",
      "Play `drop` as something is moved to another day.",
    ],
  },
  video: {
    moments: list("click key next open notify celebrate"),
    things: list("light-on page-turn"),
    ideas: [
      "Put the start of the sound on the frame where the finger lands.",
      "Take all of the clicks from one preset, and let one sound stand out.",
    ],
  },
};

/** Words people use for how something sounds, by the preset's own. */
export const saidFor: Record<string, string> = {
  calm: "calm relax peace sooth gentle serene zen slow mindful tranquil",
  quiet: "quiet subtle discreet understated unobtrusive faint soft background",
  warm: "warm cozy cosy friendly soft human intimate homely comforting",
  clean: "clean simple minimal pure neutral plain",
  precise:
    "precise exact crisp sharp technical professional snappy tight serious trust secure reliable",
  tactile:
    "tactile physical haptic touch clicky mechanical thock analog handmade crafted craft",
  natural:
    "natural organic acoustic earthy real authentic outdoor handmade artisan rustic wooden",
  bright: "bright light clear sparkl fresh glassy airy",
  deep: "deep low heavy dark bass",
  bold: "bold strong loud powerful big confident punchy heavy",
  lively: "lively energetic fast rhythm upbeat dynamic",
  playful: "playful fun cute whimsical quirky joy bubbly silly cheerful",
  elegant:
    "elegant luxury luxurious premium refined classy royal sophisticated fancy",
  modern: "modern futuristic sleek contemporary tech digital",
  retro: "retro vintage nostalgi old 80s 90s classic",
  musical: "musical melod tonal tune music",
  cinematic: "cinematic epic dramatic film trailer",
};

/** Words people use for an app, by its kind. */
export const calledFor: Record<string, string> = {
  ai: "ai assistant chatbot llm copilot agent agents gpt chatgpt model prompt",
  finance:
    "stripe paypal revolut venmo coinbase bank banking neobank fintech payment money invoice invoicing crypto bitcoin wallet budget budgeting trading invest investing investment stock stocks savings expense expenses loan loans mortgage insurance payroll billing accounting accountant tax taxes wealth",
  work: "dashboard admin crm saas project projects kanban scrum sprint analytics business productivity erp team teams office enterprise b2b hr helpdesk ticketing trello jira asana slack recruiting logistics",
  editor:
    "photoshop canva editor design designer canvas code coding developer developers devtool ide terminal api builder whiteboard diagram cms drawing sketching painting illustration vector figma spreadsheet nocode",
  writing:
    "notion note notes write writing writer writers journal journaling diary blog blogging document documents newsletter markdown novel screenplay copywriting",
  reading:
    "read reading reader book books bookshop ebook ebooks audiobook article articles news newspaper library magazine kindle audible goodreads substack comic comics manga rss",
  chat: "chat messag messenger social community communities forum inbox email emails dating friends whatsapp telegram discord twitter instagram tiktok",
  shop: "shop shopping store ecommerce commerce marketplace booking bookings reservation reservations fashion clothes clothing cart checkout product products retail boutique grocery auction beauty cosmetics jewelry jewellery furniture tickets",
  food: "doordash food restaurant restaurants recipe recipes cook cooking chef order ordering coffee cafe tea bakery pizza kitchen meal meals dining delivery takeaway nutrition vegan wine",
  travel:
    "airbnb uber travel traveling travelling trip trips hotel hotels flight flights airline airport map maps transport transit ride taxi cab parking car cars bus train trains metro vacation holiday itinerary tourism tourist sightseeing",
  health:
    "health medic medical medicine medication pill pills fitness doctor doctors dentist nurse patient patients clinic care habit habits hospital therapy calorie calories diet hydration pregnancy period symptom",
  wellbeing:
    "headspace meditat meditation sleep sleeping wellness wellbeing breath breathing therapy yoga mindful mindfulness relaxation bedtime mood gratitude spa selfcare",
  learning:
    "learn learning course courses language languages quiz quizzes education educational school university college classroom study studying student students teacher teachers teach teaching tutor lesson lessons exam exams flashcard flashcards vocabulary math maths trivia duolingo quizlet",
  kids: "kid kids child children childrens toddler toddlers baby babies preschool kindergarten nursery family parent parents parenting",
  games:
    "game games gaming gamer gamers streak reward puzzle puzzles arcade trivia chess rpg shooter platformer roguelike sudoku solitaire esports multiplayer minigame gamified mobile-game",
  music:
    "music musician musicians playlist playlists audio instrument instruments synth song songs drum drums beat beats guitar piano dj karaoke concert concerts band metronome spotify soundcloud",
  media:
    "youtube netflix twitch photo photos photography photographer video videos podcast podcasts camera gallery stream streaming streamer record movie movies film films tv cinema",
  home: "smart smarthome device devices thermostat iot lamp lights lighting appliance appliances doorbell",
  security:
    "password passwords security secure vault auth authenticator authentication lock vpn antivirus privacy",
  portfolio:
    "portfolio personal studio agency landing freelancer freelancers resume cv architect architecture wedding",
  culture:
    "museum museums art artist artists exhibition archive collection theatre theater history heritage",
  sport:
    "strava sport sports workout workouts training trainer running runner runners gym score scores scoreboard football soccer basketball tennis golf cycling dance dancing swimming climbing exercise",
  nature:
    "weather garden gardening plant plants watering outdoor outdoors hike hiking bird birds forest ocean farm farming climate fishing camping animal animals pet pets dog dogs cat cats",
  reminders:
    "calendar timer reminder reminders todo todos task tasks schedule scheduler scheduling planner appointment appointments alarm clock checklist grocer list lists pomodoro stopwatch countdown",
  video:
    "video videos launch promo trailer teaser film commercial ad ads advert advertisement screencast demo intro explainer tutorial keynote",
};

/** What people ask for by name that a preset's own line doesn't say. */
export const knownAs: Record<string, string> = {
  arcade:
    "laser 8bit 16bit bit chiptune pixel pixelated nintendo gameboy nes videogame retro coin blip beep",
  quest:
    "fantasy rpg medieval adventure magic magical epic orchestra orchestral heroic wizard sword",
  lounge:
    "jazz bar rhodes electric keys soul lofi lo-fi chill hotel cocktail smooth groovy",
  upright: "piano pianist keys felt classical ballad",
  kalimba: "thumb mbira african lullaby",
  marimba: "marimba xylophone mallet mallets percussion tropical iphone",
  "music-box": "lullaby toy ballerina nursery wind-up tiny",
  nylon: "guitar acoustic strings string ukulele folk plucked pluck harp",
  tabla: "tabla drum drums percussion indian india hand",
  bronze: "gong bowl bowls singing tibetan temple zen metal metallic chime",
  camera: "camera shutter photography lens leica film",
  paper: "paper pages page cards origami stationery book letter",
  porcelain: "porcelain ceramic china cup tea plate",
  latch: "latch metal metallic lock mechanical steel hinge click",
  denim: "denim fabric cloth textile jeans zip fashion clothes",
  water:
    "underwater sea sonar water drop drops drip droplet liquid aqua ocean rain pool",
  wren: "bird birds birdsong chirp tweet whistle songbird",
  grove: "leaves forest wood woods insect insects cricket jungle garden",
  frost: "ice icy frozen snow winter cold crystal christmas",
  ember: "fire fireplace campfire crackle crackling flame match cosy",
  pebble: "stone stones rock rocks pebbles gravel beach marble",
  bamboo: "bamboo wind chime chimes japanese zen flute asian",
  vault: "vault safe bank heavy metal steel heist door",
  cassette: "cassette tape walkman vhs analog analogue 80s 90s player deck",
  reel: "film cinema movie cinematic trailer whoosh swoosh projector",
  typewriter: "typewriter typing type vintage newsroom keys",
  cafe: "cafe coffee espresso barista cup spoon",
  baroque:
    "harpsichord classical baroque royal palace strings court organ mozart",
  watchmaker: "watch clock clockwork gears gear ticking mechanical rolex swiss",
  teahouse: "tea japan japanese asian koto zen ceremony",
  storybook: "cartoon fairy fairytale story toy children whimsical comic",
  workshop: "tool tools hammer wood carpenter craft bench garage",
  carnival: "circus fair funfair party parade carousel festival clown",
  wood: "wood wooden woodblock timber oak",
  glass: "glass crystal glassy bottle",
  bubble: "bubble bubbles bubbly pop soap",
  soft: "soft felt pillow muted gentle",
  bell: "bell bells chime chimes ding glockenspiel",
  switch: "switch switches mechanical clicky",
  air: "air airy wind breath breeze whoosh swoosh blow",
  keys: "keyboard mechanical thock thocky clack clacky cherry keycaps",
  halo: "glow glint futuristic scifi sci-fi synth synthesizer apple",
};
