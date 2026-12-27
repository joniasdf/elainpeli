# Taptitaptap

A calm browser game for toddlers. Tap a character to hear its sound and see it move. Drag characters with a finger or mouse. There is no score, timer, or goal.

Taptitaptap 1.2.0 adds five extra worlds beside the farm: Vehicles, Construction, Exotic Animals, Dinosaurs, and Cute Animals. Picture buttons switch worlds. A reset button puts everyone back. Two drawing boards, white and black, let a child draw with a finger.

## Play

- Tap a character to play its sound and animation.
- Drag a character to move it.
- In Vehicles, bumping two vehicles makes a cartoon crash and a little fire. Drag the fire truck to a burning vehicle to spray water.
- In Dinosaurs, drag one dinosaur onto another to chomp and swallow it. After a meal the eater sometimes burps or farts. Reset brings eaten dinosaurs back.
- In Cute Animals, drag one animal onto another for a hug, a kiss, and hearts.
- The round picture buttons at the top switch worlds, including a white drawing board and a black drawing board.
- On a drawing board, drag a finger to draw. Several fingers can draw at once. The round color dots pick a crayon, including a rainbow crayon.
- Each drawing board keeps its picture when you visit another world and come back.
- The speaker button turns sound on or off.
- The circular arrow resets the current world, or clears the current drawing board.
- The fullscreen button appears when the browser supports it.

## Publish

The game is static: HTML, CSS, JavaScript, pictures, and sounds. No build step is required on the server. Character backgrounds are transparent, and animations are transparent WebP sheets, so they work in iPhone Safari and Android Chrome. Each world has a landscape background and a portrait background.

Unpack the game into a folder such as `elainpeli`, for example:

`https://joni.rapanen.fi/elainpeli/`

Every path is relative, so the game works in a subdirectory. It also works by opening `index.html` as a local file.

## Sounds

The game plays only files in `assets/audio/*.mp3`, plus a few short sounds made with the Web Audio API. It does not play video or a video soundtrack. Sources and licenses are in `CREDITS.md`.

## Files

- `index.html` game
- `credits.html` sound sources
- `css/game.css`
- `js/sprites.js`
- `js/themes.js`
- `js/draw.js`
- `js/game.js`
- `assets/img/` backgrounds and character stills
- `assets/anim/` transparent animation sheets
- `assets/audio/` character sounds
- `assets/fonts/Fredoka.woff2`
- `android/` offline Android app. GitHub Pages still serves the root `index.html`.

## Android

The notes in `android/` explain how to build a signed `Taptitaptap.apk`. The app contains the whole game, works without a network, and does not request the `INTERNET` permission.
