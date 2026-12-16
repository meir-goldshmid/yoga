# נשימה · Yoga PWA

A personal Hebrew (RTL) yoga app, built as a gift. Static files only, no build step, hosted on GitHub Pages and installable as a PWA.

## What's inside
- **30 guided routines** (morning, sun and moon salutations, healthy back, bedtime, hips, strength & balance, warriors, twists, 10-minute core, neck & shoulders, period comfort, headache relief, after travel, a full class, yin, prenatal-gentle and more), filterable by theme, with a session player: animated figure that morphs between poses, countdown ring, inhale/exhale guide, halfway encouragement, optional background sound, Hebrew voice cues (if the device has a Hebrew voice), bells, vibration, screen wake lock, right/left sides, short/normal/long length.
- **3D figure**: a lit 3D mannequin on a yoga mat (three.js, bundled in `js/vendor`, loaded only when a 3D view opens). Drag to turn, double-tap to reset. Used on the welcome screen, the pose page, the quiz and in the player; toggle with the "3D" chip or in Settings. Ten outfits (including rainbow) and six skin tones, closed-eye face, hair, floating light motes that move with the breath, a camera swing between poses. Three-quarter camera angle so her face shows (mirrored for the left side), a ponytail with swing physics, brows and a smile, a softer feminine shape, muscle-shaped limbs, hands with thumbs, heels, a face with nose, ears and blinking eyes, fabric sheen, a soft contact shadow; transitions flow from the trunk out to the hands and feet, and the breath moves the head and arms. Falls back to the 2D drawing without WebGL.
- **7 multi-day programmes** (7 days to start, 14 days healthy back, 21 days strength, 30-day habit, calm week, good-sleep week, 10 days flexibility) with progress, "next day" card on the home screen.
- **Practice generator**: pick 10–60 minutes, a focus and a level; it builds a warm-up → standing → floor → cool-down sequence from the library. Shuffle, play, or save as your own flow.
- **86-pose library**: animated figures, steps, benefits, cautions, focus tags, search, categories, favourites, previous/next, "practise this pose now".
- **Learn tab**: 10 short Hebrew lessons (what yoga is, breath, safety, home practice, sun salutation, alignment, lower back, meditation, props, the eight limbs), each with a 3-question quiz, and a "which pose is this?" game.
- **Body map** (`#/body`, `js/bodymap.js`, `js/muscles.js`): tap areas on a front/back body (neck, shoulders, arms, chest, upper/lower back, belly, waist, hip flexors, glutes, inner/front/back thigh, calves) or pick a preset (after a day at the computer, lower back, after a run…). Lists matching poses and builds a practice for those areas. Each pose page shows where it works.
- **Levels**: her practice level (beginner/intermediate/advanced, asked on welcome, in Settings) sets the generator and body-map practices; poses and routines filter by level. Ten growth levels (`js/levels.js`, sprout → star) from points for minutes, sessions, badges and lessons, with a level-up celebration and a suggestion to try the next practice level.
- **Favourites and history**: heart a routine to pin it on the Practice tab; home offers to repeat the last routine; the progress page charts how she felt after recent sessions.
- **Custom flow builder**.
- **Breathing**: box, soft box, 4-7-8, coherent, long exhale, energising, physiological sigh, alternate nostril, humming bee — with an animated breathing orb.
- **Meditation**: timer with interval bells and synthesised ambient sound (waves, rain, forest birds, fire, singing bowls, deep tone), plus 3 guided meditations (body scan, loving-kindness, breath counting) shown as captions and spoken when a Hebrew voice exists.
- **Progress**: weekly goal ring, streak (Shabbat doesn't break it, optional), week chart, 18-week heatmap, 27 badges, journal with mood and notes, confetti.
- **Voice**: everything spoken has a vocalized (nikud) version in `js/nikud.js` so text-to-speech pronounces it correctly; the screen shows plain text. The app picks the best Hebrew voice (neural/natural first); Settings lets her choose the voice, speed, turn nikud off, and play a sample. When spoken text changes, add its vocalized form to `js/nikud.js`.
- **Settings**: goal, sounds, voice, 3D figure, theme (auto/light/dark), app colours (colourful = each tab its own colour, or one accent), pregnancy mode (flags poses that need adapting), daily calendar reminder (.ics), backup export/import.

All data stays in the phone's localStorage. Nothing is sent anywhere.

## Design
Palettes chosen in Settings (default "Sunrise": coral, dusk navy and warm cream; also Dusk, Sea and Forest), each with a dark mode, Frank Ruhl Libre for titles and Rubik for text, quiet bordered cards. The app's own pose figures are the imagery: routine cards show their signature pose, breathing exercises show their rhythm, lessons and programmes use numerals. Three tabs: Today (week strip, one practice with a start button, programmes), Practice (routines, plus breathing, poses and lessons, body areas, generator), Me (progress, journal). Copy terms: שיעור = a ready routine, רצף = one she built, תרגול = the activity, פרק = a lesson, רמה = practice level, שלב = growth stage.

## Personalise
Edit `js/config.js` (the gift note, signature and app name). Bump `CACHE` in `sw.js` when you change files so installed copies update.

## Run locally
```
python -m http.server 8790
```
Open http://127.0.0.1:8790. The service worker only registers on HTTPS (GitHub Pages).

## Not verified
Tested in headless Chrome at 390 px (all screens, a full session, toggles, dark mode, 3D with software WebGL). Not tested on a real iPhone or Android, real Hebrew speech, real vibration, or home-screen install.

General guidance, not medical advice. The pose cautions and pregnancy flags have not been reviewed by a yoga teacher or clinician.

### Round 7
- Home: "איך את מרגישה עכשיו?" picker that opens a matching routine.
- Player: +15 s button to stay longer in a pose.
- Progress: monthly challenge (8/12/16 practice days by level) and her most-practised poses.
- Two new lessons: sleep, and yoga during the workday (12 in total).

### Round 8
- Hold challenge (`#/hold/<pose>`) for 16 strength and balance poses, with a personal best per pose and "השיאים שלי" on the progress page.
- "תרגול הפתעה" on home: a random routine at her level that she hasn't done this week.
- Four routines (34 in total): warm-up before a run, sun salutation B, 5 minutes for the back, open hips.
- Two breathing exercises (11 in total): triangle breathing, breathing for sleep.

### Round 9: simpler
- Three tabs instead of five, and a short home screen: this week, one practice to start, programmes with days left.
- "להתחיל" on home starts playing at once. With an active programme it plays the next day.
- Folded by default: routine length and sound, the feel picker and surprise practice (Practice tab), growth stages, badges, heatmap and charts (Me tab).
- Moved: pose of the day to the lessons page, daily intention to Me. Removed: the daily phrase and the growth-stage pill on home.

### Round 10: a real-looking woman, and a plainer design
- The 3D figure is now a human body with skin, hair and sportswear, posed for all 86 poses (`js/body3d.js`, `js/pose3d.js`, `model/`). If the model or WebGL fails, the 2D figure is shown instead.
- The body, skin, hair and clothes come from [MakeHuman](http://www.makehumancommunity.org/) and are CC0. `tools/bake-figure.py <MakeHuman assets folder> model` rebuilds `model/`.
- `img/poses/` holds one picture of her per pose. `tools/pose-photos.html` renders them (`window.ids`, `window.photo(id)`); redo them after changing a pose.
- New default look "סטודיו": white page, one typeface, thin lines instead of cards, no emoji. Anyone on the old default moves to it once; the old palettes are still in Settings.
- Confetti only for the weekly goal, a finished programme or a new hold record.
- New logo: the letter נ drawn as a person sitting and reaching for her toes (`icons/`).
