// Words without their endings, for the library's search: “deleted”, “deleting” and
// “deletion” are one word there.

/** Forms that no rule gets to. */
const FORMS: Record<string, string> = Object.fromEntries(
  Object.entries({
    send: "sent",
    call: "phoning phoned phones",
    reply: "replies replied replying",
    pay: "paid",
    win: "won winning winner",
    lose: "lost losing loses",
    leave: "left leaving",
    go: "went gone goes going",
    do: "did does doing",
    throw: "threw thrown",
    take: "took taken taking",
    hang: "hung",
    write: "wrote written writing",
    begin: "began begun beginning",
    choose: "chose chosen choosing choice",
    find: "found finding",
    hide: "hid hidden hiding",
    show: "shown",
    speak: "spoke spoken",
    fall: "fell fallen",
    break: "broke broken breaking",
    stick: "stuck",
    draw: "drew drawn",
    hold: "held",
    buy: "bought",
    sell: "sold selling",
    catch: "caught",
    ring: "rang rung",
    make: "made making",
    run: "ran running",
    come: "came coming",
    rise: "rose risen",
    tear: "tore torn",
    wake: "woke woken",
    get: "got gotten getting",
    drag: "dragged dragging",
    die: "died dying dead",
    build: "built",
    shut: "shutting",
    spin: "spun",
    quit: "quitting",
    lift: "lifted",
    fail: "failure failing unsuccessful unsuccessfully",
    complete: "completion",
    delete: "deletion",
    expire: "expiration expiry",
    success: "succeed succeeded successful successfully succes",
    receive: "receipt recieve recieved",
    notify: "notification notifications notif notifs notifying",
    apply: "application applied",
    app: "apps",
    message: "msg msgs messaging",
    picture: "pic pics",
    photo: "photograph photography",
    button: "btn btns",
    favourite: "favorite favorites favourites fav favs",
    color: "colour",
    booking: "booked bookings",
    cancel: "cancellation cancelled canceled",
  }).flatMap(([word, forms]) =>
    forms
      .split(" ")
      .filter(Boolean)
      .map((form) => [form, word]),
  ),
);

/** A word without its ending. Both sides go through it, so it needn't be one. */
export function stem(word: string): string {
  let w = FORMS[word] ?? word;
  if (w.length < 4) return w;
  const cut = (end: RegExp, to = "", least = 3) => {
    const short = w.replace(end, to);
    if (short === w || short.length < least || !/[aeiouy]/.test(short))
      return false;
    w = short;
    return true;
  };
  if (!cut(/ies$/, "y") && !cut(/(ss|x|ch|sh|zz)es$/, "$1"))
    if (!/(ss|us|is)$/.test(w)) cut(/s$/);
  if (FORMS[w]) w = FORMS[w];
  cut(/(?:ful)?ly$/, "", 4);
  cut(/fulness$|ful$|ness$/, "", 4);
  if (cut(/ied$/, "y") || cut(/(?:ing|ed)$/))
    // “Tapped” was “tap”, and “saved” was “save”.
    w = /([^aeiouylsz])\1$/.test(w)
      ? w.slice(0, -1)
      : w.replace(/^([^aeiou]*[aeiou][^aeiouwxy])$/, "$1e");
  cut(/(?:is|iz)e?$/, "iz", 5);
  if (w.length > 4) w = w.replace(/e$/, "");
  return FORMS[w] ?? w;
}

/** Said around what's meant. */
export const SMALL = new Set(
  "a an the of to for with my mine i we us our me you your it its is are was were be been being am this that these those when whenever while if as and or so then there here any some want wants need needs needed look looking get gets getting got have has having had do does did will would could should shall may might must please sound sounds effect effects sfx audio noise ui ux interface user users someone somebody anyone person people customer customers visitor thing something anything stuff just really very too quite also where which who what how can by at from into onto about their them they he she him her his during happen happens happened happening kind type im id ive using use used case event moment state action trigger triggered triggers".split(
    " ",
  ),
);
