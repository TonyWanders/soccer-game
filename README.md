# Lantern League

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/TonyWanders/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/TonyWanders/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete original seven-a-side soccer game that plays offline in a desktop
browser. You lead Lantern City, in amber and teal, against Harbor Rovers in
crimson, over two halves under the floodlights at Lantern Park. Entered in
the make.fun bounty "Make the best soccer game":
https://make.fun/bounty/best-soccer-game-20261207-1600

## How to play

Serve the game folder and open it in Chrome:

    node serve.ts

Then open http://localhost:8080. Pick a difficulty on the menu (Amateur,
Pro or Legend, keys 1 to 3 or a mouse click) and press Enter or click
Kick Off.

- WASD or arrow keys: move your highlighted player
- Shift: sprint, watch the stamina bar
- J or mouse click: pass (a click passes toward that spot)
- L: through ball into space
- Hold Space: charge a shot, release to strike
- K: tackle when defending
- Q: switch to the next nearest player
- P: pause, M: mute the stadium

## Features

- A full match that ends: two halves, a running clock, half time with the
  teams swapping ends, kickoffs after every goal, and a full-time screen
  with possession, shots, shots on target, corners, fouls and scorers.
- Real restarts: throw-ins, corners and goal kicks follow the last touch,
  and hard tackles can give away a foul and a free kick.
- Two seven-player teams in distinct kits with numbers, shadows and
  running animation, plus goalkeepers who track the ball, dive, catch and
  parry.
- AI teammates who hold a 1-2-2-2 shape, shift with the ball and make runs,
  and opponents who press, dribble away from markers, pass under pressure
  and shoot.
- Ball physics with height, bounce, spin, post deflections and a motion
  trail on struck shots.
- A floodlit dusk stadium drawn entirely in code: crowd, banners,
  advertising boards, striped pitch with full markings, nets, confetti and
  a live commentary ticker, score bug and minimap.
- Synthesized stadium sound with WebAudio: whistle, kicks, post pings and
  crowd cheers. No audio files, no images, no network requests.

## Layout

- `game/index.html` and `game/src/main.js`: the playable game, static files
- `main.ts`: hands the game and screenshots in and writes the dossier
- `vendor/makefun-game.ts`: the make.fun kit library, copied unchanged
- `screenshots/`: four real renders of the game
- `serve.ts`: a tiny local server for playing the game
- `shots.json`: the screenshot scenes the game renders for its dossier

Licensed under MIT. See LICENSE.
