// What people call each sound, for the search. Terms are parted by commas, and
// can be a few words. The first list is what it is or what sets it off, so one of
// those finds it alone. The second only helps to choose between those that were
// found. The endings of words, typing mistakes and words written together or
// apart are taken care of in library-search.ts, so one form of each is enough.

import type { MomentId } from "./library";

export type Said = [is: string, helps?: string];

/** The sounds that every preset has. */
export const saidOf: Record<MomentId, Said> = {
  hover: [
    "hover, mouse over, mouse enter, rollover, roll over, pointer over, cursor over, point at, pass over, focus",
    "highlight, mouse, cursor, pointer, link",
  ],
  click: [
    "click, tap, button, btn, cta, press button, submit button, button pressed, button press, on click, touch, clicker, tick sound, pop",
    "press, push, link, icon, primary, default, generic, short, touch screen, haptic",
  ],
  press: [
    "press down, mouse down, pointer down, touch start, push down, press and hold, hold down, push to talk, walkie talkie, key down, press in",
    "press, push, hold, button, down, haptic",
  ],
  release: [
    "release, let go, release push to talk, mouse up, pointer up, touch end, key up, lift finger, press up",
    "button, up, hold, end",
  ],
  "double-click": [
    "double click, double tap, dbl click, click twice, tap twice, two clicks, rename, edit in place, inline edit",
    "twice, double, edit, folder",
  ],
  "long-press": [
    "long press, long tap, press and hold, tap and hold, hold to, context menu, right click, peek, force touch, haptic touch",
    "hold, long, haptic, vibrate, buzz, options",
  ],
  "toggle-on": [
    "toggle, switch, turn on, switch on, toggle on, enable, activate, power on, flip on, opt in, switch flipped, dark mode, night mode, light mode, theme",
    "on, setting, preference, start, active, control, wifi, bluetooth, mode",
  ],
  "toggle-off": [
    "toggle, switch, turn off, switch off, toggle off, disable, deactivate, power off, flip off, opt out, shut off, dark mode, night mode, light mode, theme",
    "off, setting, preference, control, inactive, wifi, bluetooth, mode",
  ],
  check: [
    "check, checkbox, check box, check off, tick, tick box, tick off, checkmark, check mark, mark as done, mark done, mark complete, task done, todo, to do, checklist, task, done",
    "complete, finish, list, item, box, habit, select all, agree, accept terms, consent",
  ],
  uncheck: [
    "uncheck, untick, unmark, unselect, deselect, clear checkbox, checkbox off, checkbox cleared, remove check, uncheck box, mark as not done, unfinish",
    "checkbox, clear, task, todo, box",
  ],
  select: [
    "select, choose, pick, option, radio, radio button, radio group, choice, segment, segmented control, chip, highlight, multiple choice, select menu, picker, choose answer, quiz option, swatch",
    "list, item, dropdown, answer, size, color, tag, tile, card",
  ],
  slide: [
    "slide, slider, range, scrub, scrubber, seek, drag slider, volume, volume slider, brightness, wheel, picker wheel, scroll wheel, scroll, detent, adjust, dial",
    "drag, step, value, haptic, move, level, date picker, time picker",
  ],
  "step-up": [
    "increase, increment, plus, step up, raise, one more, count up, add one, quantity, stepper, number up, volume up, turn up, higher, spin button, counter, upvote, vote up",
    "up, more, number, amount, quantity, higher, vote",
  ],
  "step-down": [
    "decrease, decrement, minus, step down, lower, reduce, one less, count down one, subtract, stepper, quantity, number down, volume down, turn down, spin button, counter, downvote, vote down",
    "down, less, fewer, number, amount, quantity, vote",
  ],
  key: [
    "key, keyboard, type, typing, keystroke, key press, key down, letter, text field, text input, input, input field, text box, textbox, textarea, character, write, writing, typing indicator, on change, form field",
    "text, field, press, word, enter text, name, email, search, click clack, mechanical",
  ],
  backspace: [
    "backspace, erase, delete letter, delete character, delete text, remove letter, clear text, rub out, delete key, keyboard delete, clear input, clear field",
    "text, key, letter, character, typing, clear, typo",
  ],
  enter: [
    "enter, enter key, return, return key, hit enter, press enter, submit, submit form, confirm input, new line, line break, search submit",
    "form, send, go, line, key, keyboard, confirm, search",
  ],
  tab: [
    "tab, tab bar, switch tab, change tab, switch between page, switch between tab, switch between screen, switch section, navigation, navigate, nav, navbar, nav bar, change page, switch page, page change, page transition, screen transition, bottom nav, menu tab, route change, sidebar link, switch view, change view, whoosh",
    "page, section, screen, transition, bar, link, move, between, view",
  ],
  next: [
    "next, forward, go forward, next page, next slide, next step, continue, proceed, swipe, swipe right, swipe left, carousel, slideshow, slide show, gallery, onboarding, wizard, skip, advance, story, whoosh, swoosh",
    "page, slide, step, image, photo, right, arrow, card, screen, flow",
  ],
  back: [
    "back, go back, previous, previous page, prev, back button, return to, step back, backwards, last page, earlier, swipe back, swipe right, navigate back",
    "page, slide, step, left, arrow, carousel, swipe, screen",
  ],
  refresh: [
    "refresh, reload, pull to refresh, new version loaded, list loaded, feed updated, pull down, sync, synchronise, synchronize, update, renew, load again, restart, reset, retry, try again, regenerate, fetch, spin",
    "pull, feed, new, data, page, latest, again, load, app",
  ],
  open: [
    "open, dropdown, drop down, popover, pop over, popup menu, menu, open menu, menu open, hamburger, hamburger menu, select menu, show menu, combobox, tooltip, launch, launch app, start app, app open, appear, show, startup, start up, boot, slide in, whoosh",
    "list, show, options, more, app, panel, sidebar, start",
  ],
  close: [
    "close, dismiss, close menu, menu close, exit, quit, hide, disappear, close popup, close modal, dismiss modal, dismiss sheet, close sheet, hide sheet, slide out, close dialog, close window, x button, cancel, escape, esc, close app, app close, shut, close tab, nevermind, minimize, minimise",
    "menu, window, popup, modal, dialog, dropdown, tab, panel, away, out",
  ],
  expand: [
    "expand, accordion, unfold, show more, read more, see more, disclosure, open section, show details, tree view, maximize, maximise, full screen, fullscreen, enlarge, reveal, drill down, open accordion, collapsible",
    "more, details, section, faq, row, bigger, open, panel",
  ],
  collapse: [
    "collapse, fold, show less, see less, accordion close, close accordion, close section, hide details, exit full screen, shrink, collapsible, roll up",
    "less, details, section, accordion, row, smaller, hide, panel",
  ],
  dialog: [
    "dialog, dialogue, modal, popup, pop up, open modal, open popup, sheet, bottom sheet, action sheet, alert dialog, confirm dialog, confirmation dialog, are you sure, overlay, lightbox, prompt, window open, pop out",
    "confirm, open, window, box, appear, slide up, permission, cookie, banner",
  ],
  lift: [
    "lift, pick up, grab, drag, drag start, start drag, start dragging, drag and drop, draggable, dragging, take hold, move item, move card, kanban, reorder",
    "start, move, card, item, hold, board, begin",
  ],
  drop: [
    "drop, drag end, drag and drop, drop file, release drag, put down, place, let go of, let go of file, let go of card, drop zone, dropped, land, move to, move card, moved, kanban, drop item",
    "place, move, card, item, end, column, board, put, release",
  ],
  add: [
    "add, add to cart, add to bag, add to basket, add to trolley, cart, basket, bag, trolley, put in cart, create, new item, insert, plus, append, include, add to list, add item, add to wishlist, create new, new, add task, new task, add friend, follow, subscribe, new file, new project, buy",
    "item, list, cart, shop, more, product, task, wishlist, collection, playlist, contact",
  ],
  delete: [
    "delete, remove, trash, bin, rubbish, garbage, recycle bin, throw away, discard, get rid, rid, erase, uninstall, destroy, wipe, clear all, empty trash, empty cart, junk, dispose, dump, remove from cart, remove item, take out, unfollow, unsubscribe, block, terminate, deactivate account, crumple, deletion",
    "clear, item, file, app, account, away, gone, permanently, cart, basket, disappear",
  ],
  copy: [
    "copy, clipboard, copy link, copy to clipboard, copy code, duplicate, clone, paste, cut, ctrl c, cmd c, copy text, copy button",
    "link, code, text, url, snippet",
  ],
  undo: [
    "undo, revert, cancel last, last thing, restore, redo, rollback, roll back, bring back, take back, ctrl z, cmd z, recover, reverse, undelete, unarchive, put back, unsend, revoke",
    "back, last action, mistake, change, version, again",
  ],
  like: [
    "like, heart, favourite, favorite, fav, star, love, bookmark, save for later, save post, add to favorites, wishlist, wish list, thumbs up, upvote, pin, double tap heart, kudos",
    "post, photo, button, social, song, rate, instagram, follow",
  ],
  success: [
    "success, succeed, successful, save, saved, save changes, it worked, worked, changes safe, all safe, saved safely, confirm, confirmation, confirmed, submitted, submit form, form sent, form submitted, ok, okay, approve, approved, accepted, all good, done, positive, correct, right answer, correct answer, yes, valid, booked, booking confirmed, order placed, order confirmed, ding, tada, updated, published, account created, signed up, sign up, register, registration, created, connected, good job, well done, connection restored, back online, reconnect, restored, passed, went well, resolved, applied, yay",
    "good, complete, form, changes, go through, green, happy, positive feedback, feedback, booking, order, settings, profile",
  ],
  error: [
    "error, fail, failure, failed, wrong, invalid, mistake, incorrect, went wrong, go wrong, bug, crash, broken, problem, issue, oops, uh oh, whoops, oh no, unsuccessful, not work, not save, not send, 404, 500, exception, offline, no internet, no connection, connection lost, lose connection, disconnect, time out, timeout, timed out, session expired, expired, wrong answer, unable, bad request, required field, missing field, too big, too large, file rejected, upload rejected, server down, denied, negative, buzzer, buzz, game over, lost, not load, not connect, not submit, network, validation, bad, unavailable, not available, out of stock, sold out",
    "form, validation, red, bad, field, email, server, page, sad, upload, shake, missing, empty",
  ],
  warning: [
    "warning, warn, caution, attention, careful, alert, are you sure, danger, dangerous, risk, unsaved, unsaved changes, low battery, battery low, low storage, storage full, running out, limit reached, almost full, cannot undo, cannot reverse, irreversible, about to expire, expiring, heads up, critical, urgent, emergency, important, weak password, session about to expire, inactivity, limit",
    "confirm, before, low, almost, near, yellow, battery, destructive, leave, soon",
  ],
  info: [
    "info, information, just heads up, heads up banner, heads up toast, tip, hint, help, notice, message banner, banner, toast, snackbar, snack bar, toast message, tooltip, announcement, note, fyi, did you know, status, neutral, update available, news, what's new, changelog",
    "message, new, notification, popup, appear, bar",
  ],
  progress: [
    "progress, progress bar, loading, load, loader, percent, percentage, processing, step complete, step done, step finished, spinner, in progress, buffering, loading bar, loading screen, wait, waiting, installing, saving, checkpoint",
    "bar, step, upload, download, stage, skeleton",
  ],
  complete: [
    "complete, completed, finish, inbox zero, all cleared, finished, done, ready, all done, loading finished, loading done, loaded, upload complete, upload finished, all uploaded, everything uploaded, uploaded, export done, export, exported, download complete, task complete, everything done, processing done, finalise, finalize, finished loading, installed, installation, build finished, deploy, deployed, order ready, lesson complete, course complete, import done, render, rendered, conclude, end",
    "all, whole, list, task, job, upload, download, process, last, over, onboarding",
  ],
  notify: [
    "notification, notify, notified, push notification, push, bell, badge, new notification, ping, ding, alert, inbox, new email, email arrive, mail, reminder, remind, new order, incoming, news, new post, new follower, chime, unread, breaking news, event reminder, someone followed, new update, arrive, delivery, arrived, order arrived, bell icon",
    "new, alert, message, arrive, phone, dot, red dot, update, order, bell",
  ],
  send: [
    "send, sent, send message, message sent, send email, email sent, post, submit post, tweet, send button, send money, swoosh, whoosh, deliver, reply, mail sent, invite sent, forward message, dispatch, comment, submit comment, publish post, send file, transfer",
    "message, email, chat, mail, text, dm, form, out, money, go",
  ],
  receive: [
    "receive, receive message, new message, incoming message, message received, message arrive, message come in, get message, chat message, new chat, new text, text message, sms, dm, direct message, chat, reply received, someone reply, message in, message, new dm, new reply",
    "incoming, text, reply, new, conversation, arrive, get, bubble, ping",
  ],
  lock: [
    "lock, locked, log out, logout, sign out, signout, log off, lock screen, screen lock, secure, make private, private, encrypt, end session, padlock, protect",
    "screen, phone, door, security, account, session, secret, password",
  ],
  unlock: [
    "unlock, unlocked, log in, login, sign in, signin, log on, logged in, access, access granted, welcome, welcome back, authenticate, authentication, open lock, decrypt, padlock open, enter app, unlock feature, unlock content",
    "phone, door, screen, account, password, session, security, grant, let in",
  ],
  celebrate: [
    "celebrate, celebration, congratulations, congrats, confetti, achievement, trophy, medal, win, winner, victory, milestone, award, party, birthday, fanfare, hooray, hurray, woohoo, yay, tada, big win, jackpot, prize, reward, first sale, anniversary, graduate, triumph, applause, badge earned, earn badge",
    "badge, unlock, big, finish, complete, special, earn, fireworks",
  ],
  thinking: [
    "thinking, think, ai thinking, ai working, generating, generate, processing, waiting for answer, ai loading, working on it, bot typing, typing indicator, is typing, reasoning, searching, calculating, analysing, analyzing, computing, wait, idle, ambient, loop, loading loop",
    "ai, wait, loading, assistant, bot, model, agent, loading, spinner",
  ],
  answer: [
    "answer, ai answer, ai reply, ai response, response, bot reply, bot answer, assistant reply, answer start, ai start, ai talk, ai speak, assistant start, assistant talk, bot start, stream, response arrive, chatbot reply, ai, chatbot, assistant, bot, voice assistant",
    "ai, start, begin, reply, message, gpt, assistant, bot, agent",
  ],
  "answer-done": [
    "answer done, answer complete, answer finished, ai done, ai finished, response complete, response done, generation complete, generation done, stream end, stream finished, ai complete, agent done, agent finished, bot done, bot finished, chatbot finished, chatbot done, finish writing, finished typing, stop typing",
    "ai, done, finished, end, complete, answer, response, reply, assistant, agent",
  ],
  stop: [
    "stop, stop generating, cancel, abort, halt, interrupt, stop ai, stop response, end generation, kill, cancel upload, stop button, cancel request, force stop",
    "ai, generation, end, pause, process, upload, request",
  ],
  suggestion: [
    "suggestion, suggest, recommend, recommend reply, ai recommend, recommendation, autocomplete, auto complete, ghost text, code completion, prediction, predictive text, smart reply, ai suggestion, inline suggestion, idea, autosuggest",
    "ai, text, hint, appear, code, copilot, type, tip",
  ],
  accept: [
    "accept, accept suggestion, take autocomplete, use autocomplete, autocomplete accepted, apply suggestion, use suggestion, take suggestion, tab to accept, accept completion, insert suggestion, accept change, agree, accept invite, accept request, accept cookies, accept terms, apply change",
    "suggestion, tab, ai, code, apply, completion, yes",
  ],
  "mic-on": [
    "microphone, mic, unmute, mic on, microphone on, turn on mic, start talking, start listening, listening, voice input, voice command, dictate, dictation, speech, voice, speak, talk",
    "on, voice, call, audio, assistant, start, meeting",
  ],
  "mic-off": [
    "microphone, mic, mute, muted, mic off, microphone off, turn off mic, stop listening, silence, mute myself, mute button, sound off",
    "off, voice, call, audio, meeting, silent, quiet, volume",
  ],
  ring: [
    "ring, ringing, ringtone, incoming call, phone call, call, someone calling, video call, phone ring, call me, someone call, call come in, calling, facetime, incoming video call, telephone, dial tone",
    "phone, incoming, video, voice, telephone, answer, caller",
  ],
  "call-start": [
    "call start, start call, answer call, call answered, pick up call, pick up phone, pick up meeting, pick up video call, start meeting, start video call, call connected, accept call, begin call, join call, call accepted, call begin, connect call",
    "call, answer, phone, video, connect, meeting, begin, start",
  ],
  "call-end": [
    "call end, end call, hang up, hangup, call finished, call over, call dropped, call disconnected, leave call, reject call, decline call, call ended, finish call, call declined, missed call",
    "call, phone, disconnect, end, video, over, meeting, drop",
  ],
  join: [
    "join, someone join, user join, join meeting, join room, join call, enter room, member join, new member, player join, new player, come online, online, user online, participant, enter meeting, enter chat, guest arrive, collaborator, multiplayer, connect, new user, user connected",
    "meeting, room, call, team, group, enter, arrive, player, document, live, friend",
  ],
  leave: [
    "leave, left, someone leave, user left, leave meeting, leave room, exit room, exit call, go offline, user offline, player left, leave chat, participant left, member left, quit room, leave group, churn, goodbye, bye, disconnect, user disconnected",
    "meeting, room, call, group, offline, exit, player, out, chat, member, peer, user",
  ],
  paid: [
    "paid, pay, payment, purchase, checkout, buy, bought, sale, payment success, payment successful, payment complete, payment go through, payment received, transaction, transaction complete, order paid, money, cash, cha ching, chaching, ka ching, kaching, credit card, apple pay, google pay, contactless, invoice paid, donate, donation, subscription, subscribe, refund, earn money, get money, money received, sold, tip, transfer money, deposit, top up, withdraw",
    "success, order, card, go through, complete, shop, store, price, confirm, bank, transfer, coin, receipt, approve",
  ],
  declined: [
    "declined, payment declined, payment failed, payment fail, card declined, card rejected, card refused, insufficient funds, not enough money, payment error, transaction failed, transaction declined, payment not go through, reject, rejected, refused, purchase failed, checkout failed, checkout error, overdrawn, broke",
    "payment, card, money, checkout, fail, transaction, bank, error, funds, purchase, order",
  ],
  coupon: [
    "coupon, promo, promo code, discount, voucher, gift card, gift, code applied, apply code, coupon applied, coupon code, deal, special offer, offer, free shipping, redeem, points, loyalty points, cashback, referral, bonus",
    "code, apply, sale, price, shop, save money, percent off, cheap",
  ],
  swap: [
    "swap, reorder, rearrange, drag over, make way, out of way, move aside, shuffle around, move around, trade places, switch places, sort by hand, drag past, exchange, shift, make room, switch position, change order",
    "drag, move, item, list, order, position, place, tile",
  ],
  snap: [
    "snap, snap to grid, align, alignment, magnet, magnetic, dock, fit, lock into place, click into place, snap into place, guide, grid, attach, stick",
    "grid, place, guide, drag, position, canvas, puzzle, piece, edge",
  ],
  refuse: [
    "refuse, not allowed, not allow, forbidden, blocked, no permission, permission denied, access denied, not possible, cannot drop, cannot move, cannot, disabled button, disabled, dead end, end of list, not here, invalid move, illegal move, wrong place, invalid drop, prohibited, restricted, unauthorized, unauthorised, read only, nope",
    "drop, move, drag, place, invalid, wrong, no, stop, limit, permission",
  ],
  group: [
    "group, merge, combine, stack, bundle, put together, join together, cluster, link together, connect items, group layers, make folder, create folder, attach, unite",
    "layers, items, folder, together, select, tabs, cards",
  ],
  ungroup: [
    "ungroup, split, separate, break apart, unmerge, unlink, detach, take apart, pull apart, unstack, divide, disconnect items, unbundle",
    "layers, items, apart, group, screen",
  ],
  "zoom-in": [
    "zoom, zoom in, magnify, enlarge, pinch, pinch out, bigger, closer, scale up, larger, magnifier",
    "in, map, canvas, image, photo, more, big",
  ],
  "zoom-out": [
    "zoom, zoom out, pinch in, shrink, shrink map, smaller, scale down, overview, bird view, far away, reduce size",
    "out, map, canvas, image, photo, less, small",
  ],
  archive: [
    "archive, archived, swipe away, swipe email, swipe out, out of inbox, put away, inbox zero, clear inbox, clear notifications, clear notification, dismiss notification, snooze, file away, hide post, store away, move to archive, mark as read, swipe to dismiss, swipe left",
    "email, mail, inbox, away, notification, dismiss, later, old, chat, clean",
  ],
  command: [
    "command, command menu, command palette, cmd k, ctrl k, spotlight, search bar, search box, open search, quick search, launcher, shortcut, keyboard shortcut, hotkey, search, quick action, search field, search icon",
    "open, menu, keyboard, quick, find, bar",
  ],
  found: [
    "found, find, match, search came back, came back with, search returned, returned result, search result, result, results found, search success, got results, discover, discovered, item found, search complete, locate, matched, it's a match, hit, detected",
    "search, item, success, filter, new",
  ],
  "not-found": [
    "not found, no result, no results, nothing found, nothing match, nothing come up, nothing, no match, empty, empty state, empty search, search fail, search failed, page not found, 404, zero results, not find, nothing here, does not exist, missing",
    "search, page, none, nothing, list, blank",
  ],
  filter: [
    "filter, filter applied, apply filter, price range, apply chip, narrow down, refine, facet, category, categories, tag, tags, filter results, filter list",
    "apply, list, search, results, option, only, chip",
  ],
  sort: [
    "sort, sort by, order by, reorder table, by date, by name, by price, sort table, sort list, sort column, ascending, descending, arrange, alphabetical, organize, organise, ranking, column header, tidy",
    "table, list, column, order, a to z, change, price",
  ],
  upload: [
    "upload, uploading, upload start, attach, attach file, attachment, import, send file, choose file, add photo, upload photo, upload file, upload image, backup, back up, cloud, sync to cloud",
    "file, image, photo, start, document, cloud, drive, begin",
  ],
  download: [
    "download, downloaded, download file, save file, save image, save to device, save as, export, export file, install, install app, get file, download complete, download finished, download done, print",
    "file, image, pdf, complete, app, save, device, cloud",
  ],
  share: [
    "share, share link, publish, invite, invite friend, send link, share button, share sheet, go live, post story, repost, retweet, forward, release, public, embed, airdrop, broadcast, launch, ship",
    "link, friend, social, post, public, story, article, team, website",
  ],
  digit: [
    "digit, pin, pin code, passcode, number pad, keypad, numpad, otp, one time code, one time password, verification code, enter code, dial pad, dial number, calculator, enter pin, type number, 2fa code, security code, enter number, numeric",
    "number, code, enter, press, key, phone, password, type",
  ],
  verified: [
    "verified, verify, verification, fingerprint match, face match, face id, faceid, touch id, fingerprint, biometric, recognized, recognised, identity, id check, code accepted, correct code, correct password, right password, correct pin, email verified, authenticated, 2fa, two factor, access granted, passkey, scan, scanned, qr code, verified account, security check, password accepted, password correct",
    "code, accept, correct, success, login, security, account, face, finger, check, id",
  ],
  "not-verified": [
    "not verified, wrong password, wrong code, wrong pin, incorrect password, incorrect pin, incorrect code, invalid password, invalid code, password error, password wrong, password incorrect, password fail, password not match, login failed, login fail, login error, sign in failed, face not recognized, fingerprint not recognized, face not match, fingerprint not match, biometric not match, biometric fail, access denied, authentication failed, verification failed, bad password, failed login, wrong username, face id failed, unverified, invalid login, unauthorized",
    "wrong, password, pin, code, login, face, fingerprint, fail, security, denied, incorrect, try again",
  ],
  play: [
    "play, play video, play music, start video, start music, play button, resume, playback, music start, video start, press play, start playing, media player, music player, video player, podcast, unpause, song, audio player, start game, game start",
    "video, music, start, song, media, movie, player, begin",
  ],
  pause: [
    "pause, paused, freeze, pause video, pause music, stop video, stop music, stop playing, music stop, video stop, pause button, media player, music player, video player, hold, pause game, game pause",
    "video, music, stop, song, media, player, game",
  ],
  record: [
    "record, recording, start recording, capture audio, capture video, start capture, record start, screen recording, screen recorder, voice memo, voice note, voice message, voice recording, record video, record audio, rec, go live, on air, filming, film, live stream",
    "start, video, audio, voice, camera, screen, begin, red",
  ],
  "record-stop": [
    "stop recording, recording stop, record stop, end recording, recording finished, recording end, recording done, finish recording, finish voice memo, end voice memo, voice memo done, recording saved, stop filming, end live stream",
    "stop, end, video, audio, voice, recording, finish, screen",
  ],
  shutter: [
    "shutter, camera, photo, take photo, take picture, picture, snapshot, capture, screenshot, screen shot, selfie, snap photo, photo taken, picture taken, photograph, camera click, scan document, screen capture, screen grab, photo booth",
    "take, image, click, film, scan, screen",
  ],
  "time-up": [
    "time up, time's up, timer, timer done, timer end, timer finished, alarm, alarm clock, countdown, countdown end, countdown finished, time over, out of time, stopwatch, clock, wake up, pomodoro, break over, time out, bid ended, timer goes off, cooking done, deadline, end of round, round over, interval",
    "end, done, finished, zero, minute, second, clock, ring, over, reminder, session",
  ],
  mention: [
    "mention, mentioned, tagged, tag someone, tag me, at sign, someone mention, ping me, called out, assigned, assign, task assigned, assigned to me, new comment, comment, someone comment, comment received, reply to me, someone tagged, quote",
    "name, someone, comment, me, slack, team, notification, you",
  ],
  reaction: [
    "reaction, react, emoji, emoticon, applause, clap, clapping, thumbs up, high five, cheer, wave, laugh, raise hand, emoji reaction, someone react, someone like, got a like, sticker, gif",
    "message, post, heart, someone, like, live, meeting, fun",
  ],
  goal: [
    "goal, goal reached, reach goal, target, target reached, streak, daily goal, daily streak, habit, steps goal, close ring, hit target, habit complete, objective, workout complete, workout done, workout finished, quest complete, mission complete, mission accomplished, quest, challenge complete, personal best, new record, high score, set done, rep, finish line",
    "reach, daily, day, complete, done, fitness, week, achieve, score, run",
  ],
  "level-up": [
    "level up, level complete, next level, new level, rank up, xp, gain xp, experience points, promotion, upgrade, power up, powerup, evolve, unlock level, premium, go pro, upgrade plan, plan upgraded, skill up, stage clear, new rank, points, score, score point, earn points, gain points, level passed, level cleared, extra life",
    "game, level, unlock, new, badge, player, progress, up, rank, gamification",
  ],
};

/**
 * Real things. They only come up for the thing itself, by any of its names, and
 * what's done with it says which of its sounds is meant.
 */
export const thingsSaidOf: Record<string, Said> = (() => {
  const all: Record<string, Said> = {};
  const add = (names: string, sounds: Record<string, string>) => {
    for (const [id, does] of Object.entries(sounds)) all[id] = [names, does];
  };
  add(
    "page, page flip, page turn, turn page, flip page, book, notebook, paper, magazine, diary, sheet of paper",
    {
      "page-turn": "turn, flip, next, open, read, swipe",
      "page-back": "back, previous, turn back, flip back",
      "page-tear": "tear, rip, torn, tear off, throw away, shred, delete",
    },
  );
  add(
    "pencil, pen, handwriting, handwritten, chalk, crayon, scribble, draw, sketch, signature, sign document, write by hand, cross out, cross off, strike through, strikethrough",
    {
      "pencil-tick": "tick, check, mark, write, done, draw, sign, scribble",
      "pencil-line":
        "cross out, cross off, strike, strikethrough, line, underline, draw, scratch out",
    },
  );
  add(
    "light, light switch, lamp, light bulb, lightbulb, wall switch, room light, smart light, dark mode, light mode, night mode, theme switch",
    { "light-on": "on, turn on, light", "light-off": "off, turn off, dark" },
  );
  add(
    "drawer, cupboard, cabinet, desk drawer, sidebar, side panel, furniture",
    {
      "drawer-open": "open, slide out, pull, show",
      "drawer-close": "close, shut, push, hide",
    },
  );
  add("safe, vault, combination lock, safe dial, bank safe, strongbox, bolt", {
    "safe-tick": "dial, turn, tick, number, rotate, combination",
    "safe-open": "open, unlock, correct, bolt",
    "safe-stuck": "stuck, wrong, locked, handle, rattle, jam",
  });
  add(
    "door, doorbell, front door, gate, doorway, knock, waiting room, waiting in, lobby, wait to join, ask to join, admit, let in",
    {
      "door-knock": "knock, bell, waiting, someone, visitor, ask, request",
      "door-open": "open, enter, let in, creak, come in, handle",
      "door-close": "close, shut, slam, leave, exit",
    },
  );
  add("zip, zipper, unzip, compress, zip file, zip up, extract, bag, jacket", {
    "zip-up": "close, up, compress, pack, file",
    "zip-down": "open, unzip, down, extract, unpack",
  });
  add("typewriter, type writer, old typewriter, carriage return", {
    "type-key": "key, type, letter, press, click",
    "type-space": "space, bar, thud",
    "type-bell": "bell, ding, end, line",
    "type-return": "return, carriage, enter, new line",
  });
  add("stamp, rubber stamp, passport, seal, stamp of approval, postmark", {
    stamp: "approve, press, down, paper, thud, document",
    "stamp-ink": "ink, pad, lift",
  });
  add("knob, rotary knob, dial, rotary, volume knob, encoder, turn dial", {
    "knob-tick": "turn, step, tick, volume, rotate, click",
    "knob-end": "end, limit, maximum, stop, minimum",
  });
  add(
    "kitchen timer, egg timer, timer, clock, ticking, tick tock, clock tick, alarm clock, stopwatch, metronome, pomodoro",
    {
      "timer-tick": "tick, tock, second, clock, countdown",
      "timer-ring": "ring, alarm, done, up, bell, end, wake",
      "timer-wind": "wind, set, start, crank",
    },
  );
  add(
    "camera, film camera, polaroid, old camera, analog camera, shutter, photo, disposable camera, dslr, photography, camera shutter, instant camera",
    {
      "film-shutter": "shutter, click, take, picture, photo, snap",
      "film-wind": "wind, next, roll, advance, film",
    },
  );
  add(
    "radio, old radio, static, fm, am, tuner, transistor, tuning, white noise",
    {
      "radio-on": "on, turn on, start, power",
      "radio-tune": "tune, static, station, noise, change, between",
      "radio-off": "off, turn off, stop",
    },
  );
  add(
    "flap board, split flap, departure board, departures, airport board, train station, flip board, solari, flip clock, scoreboard",
    { "flap-run": "flip, change, update, turn, airport, train" },
  );
  add(
    "phone, telephone, old phone, rotary phone, landline, vintage phone, phone dial, handset, receiver, payphone",
    {
      "phone-dial": "dial, number, rotary, digit",
      "phone-lift": "pick up, lift, answer, off hook",
      "phone-down": "hang up, put down, end, slam",
    },
  );
  add(
    "cash register, till, cash drawer, register, cashier, cha ching, chaching, ka ching, kaching, cash, shop counter",
    {
      "till-open": "open, paid, sale, money, ching, drawer, payment, ding",
      "till-key": "key, number, press, amount, button",
    },
  );
  add(
    "coin, coins, coin flip, penny, money, heads or tails, change, coin toss",
    {
      "coin-toss": "toss, flip, throw, spin",
      "coin-land": "land, drop, collect, fall, earn, drop, get",
    },
  );
  add(
    "card, playing card, deck, deck of cards, poker, blackjack, solitaire, card game, casino, shuffle, tarot, flashcard, flash card",
    {
      "card-deal": "deal, draw, throw, give",
      "card-flip": "flip, turn, reveal, show, turn over",
      "card-shuffle": "shuffle, mix, deck, random, riffle",
    },
  );
  add(
    "block, wooden block, wood block, brick, jenga, building block, toy, lego, tetris, tower, dominoes, chess, board game, chess piece",
    {
      "block-place": "place, put, drop, stack, move, land, piece",
      "block-lift": "lift, pick up, take, grab",
      "block-fall": "fall, collapse, tumble, crash, over, down, topple",
    },
  );
  add(
    "desk bell, reception bell, hotel bell, service bell, bell, counter bell, front desk, reception, concierge, call bell, doorbell, order ready, ding",
    { "desk-bell": "ring, ding, hotel, help, service, order" },
  );
  add(
    "cork, champagne, wine, bottle, wine bottle, prosecco, open bottle, uncork, toast drink",
    {
      "cork-pop": "pop, open, celebrate, launch",
      "cork-twist": "twist, squeak",
    },
  );
  add(
    "water, water drop, droplet, pour, pouring, glass of water, drink, drinking, drip, liquid, hydration, splash, rain, water glass",
    {
      "water-drop": "drop, pour, drip, glass, drink, log",
      "water-full": "full, goal, done, splash",
    },
  );
  add("bubble, bubbles, bubble wrap, soap, balloon, fizz, pop balloon", {
    "bubble-pop": "pop, burst, dismiss, click",
    "bubble-more": "more, rise, blow, new, appear",
  });
  add("star, star rating, rating, rate, review, stars, five stars, feedback", {
    star: "give, rate, five, score, review, click",
  });
  return all;
})();
