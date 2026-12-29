# Taptitaptap

A calm browser game for toddlers. Tap a character to hear its sound and see it move. Drag characters with a finger or mouse. There is no score or goal.

Taptitaptap 1.3.0 adds a child lock, spoken object names, bigger tap areas, interactive backgrounds, peek-a-boo covers, easier drawing, soap bubbles, and a parent settings panel. The six object worlds, drawing boards, crash and fire play, dinosaur chomp, and cute hugs stay as they were. Gentle mode is off by default, so fire and dinosaur eating behave as before.

## Play

- Tap a character to play its sound and animation. After the sound, a spoken word names the object.
- Drag a character to move it. Tap areas are a little larger than the pictures, and a slightly moving tap still counts as a tap.
- In Vehicles, bumping two vehicles makes a cartoon crash and a little fire. Drag the fire truck to a burning vehicle to spray water.
- In Dinosaurs, drag one dinosaur onto another to chomp and swallow it. After a meal the eater sometimes burps or farts. Reset brings eaten dinosaurs back.
- In Cute Animals, drag one animal onto another for a hug, a kiss, and hearts.
- Tap a cloud to make rain, a tree or bush to drop fruit or leaves, and the sun to turn the scene to night. Tap the moon to bring the day back. Dinosaurs also have a volcano that puffs smoke. Vehicles and Construction have a traffic light that changes colour.
- Each object world has peek-a-boo covers such as barn doors, a bush, a cloud, a garage door, a big leaf, or a dinosaur egg. Tap or drag a cover open to find a hidden friend.
- Soap bubbles sometimes float up. Tap a bubble to pop it.
- The round picture buttons at the top switch worlds, including a white drawing board and a black drawing board.
- On a drawing board, each new stroke gets the next bright colour and a thick line. A parent can show the colour dots in settings.
- Each drawing board keeps its picture when you visit another world and come back.

## Grown-up controls

Reset, sound, fullscreen, and the gear use a child lock. Tap the same button three times within about a second. One or two taps only wiggle the button and show small dots.

The gear in the lower-left corner opens parent settings:

- Spoken words: English, Finnish, or Off
- Burp and fart sounds on or off
- Gentle mode: vehicles get muddy instead of catching fire, the fire truck washes them, and eaten dinosaurs pop back out
- Drawing palette visible
- Soap bubbles on or off
- Play timer: off, 10, 20, or 30 minutes. When time is up the scene turns to night. Triple-tap the gear to continue.
- Pin screen / Unpin in the Android app
- Credits

## Publish

The game is static: HTML, CSS, JavaScript, pictures, and sounds. No build step is required on the server. Character backgrounds are transparent, and animations are transparent WebP sheets, so they work in iPhone Safari and Android Chrome. Each world has a landscape background and a portrait background.

Unpack the game into a folder such as `elainpeli`, for example:

`https://joni.rapanen.fi/elainpeli/`

Every path is relative, so the game works in a subdirectory. It also works by opening `index.html` as a local file.

## Sounds

The game plays files in `assets/audio/*.mp3` and spoken names in `assets/audio/words/en/` and `assets/audio/words/fi/`, plus a few short sounds made with the Web Audio API. It does not play video or a video soundtrack. Sources and licenses are in `CREDITS.md`.

## Files

- `index.html` game
- `credits.html` sound sources
- `css/game.css`
- `js/sprites.js`
- `js/themes.js`
- `js/parent.js`
- `js/draw.js`
- `js/world.js`
- `js/game.js`
- `assets/img/` backgrounds and character stills
- `assets/anim/` transparent animation sheets
- `assets/audio/` character sounds
- `assets/audio/words/` spoken names
- `assets/fonts/Fredoka.woff2`
- `android/` offline Android app. GitHub Pages still serves the root `index.html`.

## Android

The notes in `android/` explain how to build a signed `Taptitaptap.apk`. The app contains the whole game, works without a network, and does not request the `INTERNET` permission. The back button stays inside the game. Parent settings can pin the screen after the usual Android confirmation.
