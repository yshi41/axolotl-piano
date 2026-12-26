# Axolotl Piano Pond

A piano and music-theory game for young children: 27 levels in five worlds, led by a pet axolotl that hatches, grows and reads everything aloud. Answers can be given three ways:

- on the keys drawn on the screen (or the computer's letter keys),
- ~~on a **real piano**, heard through the microphone~~ (switched off in 15.1, see below),
- on a **USB piano keyboard**.

Play it at **https://yshi41.github.io/axolotl-piano/** (GitHub Pages, from the `main` branch of this repo). Saves are kept by the save service at `https://piano-pond-saves.yshi41.workers.dev`.

The game is one page, `index.html`, plus two helper files it loads if they are there: `ear.js` (the microphone) and `midi.js` (USB keyboards). Without them it plays as before.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole game: levels, drawing, sound, the "How do you play?" panel |
| `ear.js` | The listening engine. Works out which piano key was struck from the microphone |
| `midi.js` | USB piano keyboards (Web MIDI), written for the Yamaha P71 and the M-Audio Keystation Mini 32 MK3 |
| `voice/` | The axolotl's recorded lines, one mp3 per level, made by `tools/make-voice.py` |
| `worker/` | The save service (a Cloudflare Worker with a D1 database) |
| `scan/` | The scanner: a song from a picture or PDF of sheet music, read on the device (below, Songs from paper). AGPL-3.0, its own page |
| `tools/build-scan.mjs` | Rebuilds the scanner's reader, drawing and PDF parts and its models from their sources |
| `test/` | Tests (below) |
| `sw.js` | The offline worker: keeps the game, its recordings and fonts on the device (below) |
| `tools/stamp.mjs` | Marks a new version so open devices pick it up, and writes the offline worker's file list |
| `manifest.webmanifest`, `icon*.png`, `icon.svg` | So the game can sit on a phone's home screen, full screen, held either way up |

## Playing on a real piano

**Switched off (15.1, 12/25).** Yan: "Forget the microphone detection component, inactivate it, and don't continually update it." The game never starts listening and never asks for the microphone; the panel (now the **USB keyboard** button) has only the keys on the screen and a USB keyboard, and a saved "listen" setting is ignored. `ear.js` and the code stay as they were. `window.PP_MIC=true` before the page loads brings it back (the tests do this). Its checks run only when asked for: `node test/ear-e2e.mjs mic` (or `PP_MIC=1`); the normal runs play those keys on a stand-in USB keyboard. What follows describes it as it was.

Tap **Real piano** on the map (or the small piano button while playing), then **Listen to my piano**. The browser asks once for the microphone. Put the phone or laptop on or near the piano.

- One key at a time. Chords played together are not sorted out.
- The **Sound check** asks for Middle C three times. It checks that the piano is heard, learns how far the piano is from standard pitch, and offers to shift by a key if the whole piano is tuned low or high.
- The axolotl reads the lessons aloud, but is quiet while a level waits for an answer: the question and any hint are on the screen, and **Read it to me** reads them on request.
- The game plays notes (and talks, when asked) through the same device. The ear knows that sound (it is fed a copy) and tells it apart from the piano. On a loud phone speaker right next to its own microphone this is the hard case: turn the volume down a little, or use headphones.
- A wrong note is only marked wrong when the ear is sure: a clear piano tone, heard in a quiet moment. Anything doubtful is let go without a word. Grown-ups can switch on "Never mark a note I hear as wrong".
- A right letter in the wrong octave gets "Right letter! Try the one higher up", not a miss: a real piano has more keys than the picture.
- **Record 30 seconds to send** saves a sound file (microphone on the left, the game's own sound on the right). If notes are being missed on your piano, that file is what is needed to fix it.

The microphone needs the game's own web address. Inside a Claude artifact the microphone is blocked.

## Playing on a USB keyboard

Plug it in, tap **Real piano**, then **Connect a USB keyboard**. Chrome and Edge ask once for permission. No driver is needed: Windows, macOS, ChromeOS and Android handle a standard USB-MIDI keyboard themselves.

- **Yamaha P71** (the same piano as the P-45): shows up as "Digital Piano". It has its own speakers, so the game stays silent when a key is pressed.
- **M-Audio Keystation Mini 32 MK3**: 32 keys, C3 (the C below middle C) to G5 at its usual octave. It makes no sound of its own, so the game plays each note. In a level its first two octaves, C to C, line up with the keys in the picture. Its OCTAVE buttons move every key without telling the computer; the game follows from the keys it sees, and "Find its first key" (press the far-left key) makes it exact.
- Any other USB-MIDI keyboard works; the panel asks once whether it makes its own sound.
- iPhone, iPad and Safari cannot reach a USB keyboard from a web page. Play on the keys on the screen there.

While a USB keyboard is being played the microphone is ignored, so a digital piano's speakers are not counted twice.

**On an Android phone** (12/24): use Chrome (Firefox on a phone has no USB keyboards). Plug the keyboard in with a USB-C cable or an adapter (OTG), before or after opening the game. Tap **Real piano**: the USB keyboard comes first in the panel, and **Connect a USB keyboard** asks once. A toast says when a keyboard connects or is unplugged; plugging it back in just works. The screen is kept on while a keyboard is connected, since nobody touches it while playing. Once allowed, the game connects again by itself at the next visit (at the first tap). The home-screen app and offline play work the same way: the browser handles the keyboard, and midi.js is kept for offline. If USB keyboards were blocked, the panel says how to allow them in Chrome's Site settings.

Tested only with a stand-in keyboard in a test browser (test/midi.test.mjs, and the phone part of test/ear-e2e.mjs). A real phone with the Keystation has not been tried.

## Switching players

The player's name at the top of the map is the **Name ⇄ Switch** button (19.1, Yan 12/26: "There's no way for me to change players"; before, the only way was a Players button among the map's buttons, and tapping the axolotl or the name opened the Closet). From any screen it is two taps: **Map**, then the name, then pick a player on "Who's playing?". Leaving for the map stops whatever was running; picking a player always lands on the map, never Free play. Stars, progress, recordings, Recital, Learn and Cascade results stay with each player.

## Free play

**Free play** on the map is a plain piano: no questions, no axolotl, no spoken intro, and no letters on the keys. Short messages (recording saved, song finished) show in a line above the staff.

**Free play stands alone (16.1).** Yan, 12/26: "Free play really should be standalone." It opens only from its button on the map, and its Map button goes back to the map. Nothing else starts from it or runs inside it: Songs, Sight reading and Rhythm each have their own button on the map, and each runs on its own screen, titled with its name, without Free play's Record, Sustain and My recordings buttons. Closing their menu goes to the map. Free play's Sustain and a recording in progress are switched off when another screen opens, and nothing from a mode carries into Free play (each screen starts afresh: speed back to Moderato, no song or lesson running). Should a mode ever start while Free play is up, the screen turns into that mode's own screen at once (`fpApart`), so a mode never shows inside Free play. Before 16.1 every mode ran inside the Free play screen: Songs was reached only through Free play's ♫ Songs button, and a 📖 Lessons button there held both courses.

- The keyboard in the picture has 32 keys, C3 to G5, like the Keystation. With the Keystation plugged in it shows the keys where they really are and moves when its OCTAVE buttons are pressed (as soon as a key outside the old range is played).
- A note rings for as long as its key is held (on the screen, the computer keyboard or a USB keyboard) and dies away like a piano string.
- Sustain: the **Sustain** button, the space bar, or a sustain pedal on the USB keyboard keep notes ringing after the keys are let go.
- Chords: keys pressed together sound together, sit in one column on the staff, and are named when they are a common chord (major, minor, diminished, augmented, sus, sevenths).
- Everything played runs along a large grand staff, newest on the right; notes from middle C up are on the treble staff. Note heads are solid white with no letters (14.3, Yan: "Make the notes on the scales cleaner and easier to read and see. Don't add a ton of extraneous stuff"); **⚙ More → Letters** puts each letter inside its note head, in Free play and every lesson. The note to play next is pink, held notes yellow, right notes green, wrong ones a red ring.
- Each note rises out of its key as a glowing bar in the letter's own colour (C red, round the colour wheel to B), with the note's name inside. The bar grows while the key is held and floats away when it is let go. Notes on the staff are drawn solid and crisp, without glow. Every key throws sparks and a ring of light, harder when played harder on a USB keyboard. A named chord flares and chimes softly two octaves up. The notes ring in a small hall. A combo counter runs while the notes keep coming, and every 50 notes brings a sparkle run and fireworks. With "reduce motion" switched on in the device, the sparks and fireworks stay off.

- **The buttons** (16.1): **📼 My recordings**, **● Record**, **Sustain**, the Speed button, **Metronome** and **⚙ More**. More opens the ones used less often: Hide letters, Fingering, Piano sound and the keys button (32/44/49/88). On the Songs, Sight reading, Rhythm and Test tools screens the first button opens that screen's menu (**♫ Songs**, **☰ Sight reading**, …) and reads **■ Stop song** while something runs: it stops it and opens the menu it came from (15.4); Record, Sustain and My recordings are not there.
- **Record**: press Record, play, press Stop recording. The song is kept on this device for that player (up to 24 songs; they do not go to the save service). **📼 My recordings** (Free play) plays them back or deletes them; a recording plays in Free play, and Stop or Pick another goes back to the list, whose closing returns to Free play.
- **Songs** (14.2, Yan: "a lot of stuff that doesn't belong in that menu") holds songs only: a tab for each group (First songs, Holiday, Fun, Pop, Folk, Classical). It opens from **Songs** on the map (16.1); My recordings moved to Free play. Each song is one line (its name, who wrote it, stars, New, and a warning if it needs more keys than the piano on the screen shows); tapping it opens its choices: its versions, Listen, Learn, Recital, Sheet music, its speed and which keyboards it fits. The notes on how Learn, Recital and Sheet music work are behind **?**. The open tab is kept while the game is open (`SPK`, `SPO`, `SPH`). Before 14.2 the shelf showed both courses and every song with all its buttons at once. A song's choices: each with **Listen** (it plays itself on the keys), **Play along** (the next key glows and waits; the right letter in any octave counts; where a step has several keys, each of its letters must be played) and **Learn** (below).
  - **Songs for both hands** (16.0, 12/25; Yan: "these songs in the library are also incomplete" / "there needs to be different variations of each song with beginner, intermediate, and expert difficulty" / "why is every song only one handed? songs are played with two hands" / "adapt to the number of keys on the keyboard"). The first five: **Twinkle Twinkle**, **Ode to Joy**, **Old MacDonald**, **Jingle Bells** and **Für Elise**. Each is the whole song (Twinkle all six lines; Ode to Joy the whole theme, A A B A, 16 bars; Old MacDonald the whole verse with the moo-moos; Jingle Bells the verse and the chorus, 32 bars) and comes in three versions, **both hands in every one**:
    - **Beginner**: the tune in plain notes; the left hand holds one note a bar (the root of the chord; two where the chord changes).
    - **Intermediate**: the tune as written; the left hand plays two keys together, the root and fifth of each chord.
    - **Expert**: the right hand adds a second note of the chord on the strong beats; the left hand runs a broken chord in eighth notes (root, fifth, third, fifth), down to G2.
    - **Für Elise** is Beethoven's own music, from the Breitkopf & Härtel edition of 1888 (public domain) as transcribed by the Mutopia Project (`fur_Elise_WoO59.ly`): **Expert** is the whole piece, all three parts and every repeat played out (125 bars, with its 32nd notes and the triplet run up the keyboard; grace notes left out); **Intermediate** the whole first part with its repeats (44 bars); **Beginner** the first part once through, slowly, the left hand holding one note a bar.
    - **Fits the keyboard**: the songs are written for the whole piano. On the keyboard picked with the keys button (32, 44, 49 or 88 keys) every note the keyboard lacks moves by octaves onto it (the Expert left hand's G2 is played as G3 on 32 keys), so every version plays on every size; the song's line on the shelf says "Made for your 32 keys" when it moved anything (`tFor`).
    - **Both hands, Right hand, Left hand**: on each song's choices. One hand alone keeps only that hand's notes (the other rests) and has its own stars (`ode3-r`, `ode3-l`).
    - The music puts the right hand on the treble staff and the left on the bass staff, each with its own note lengths and rests (a hand that goes far across is drawn on the other staff). A step where both hands play counts only when every key of it is played, in Learn, Recital and Play along.
    - In the code: `ARR2` in index.html, a right-hand voice `r` and a left-hand voice `l` in the usual note text (a note can also last `@3/8` or `@1/6` of a beat); `h2st` lines the two up as steps (`ms`/`md` right hand, `lh`/`ld` left hand, `rr`/`lr` rests). The ids with saved stars are kept: Beginner of Ode to Joy and Old MacDonald are `odeb` and `farmb`, Intermediate `ode` and `farm`, Twinkle `star`, `star2`, `star3`, and `jingle1`-`3`, `elise1`-`3`. A song can show on a second tab (`k2`): Ode to Joy and Old MacDonald are on First songs too. `test/hands-e2e.mjs` checks all of it.
    - **The rest of the library, by rule** (20.0, 12/26; Yan: "Levels are right", so every other song gets the same three levels). `arr3` in index.html makes the three versions from the whole tune as written (`n`) and its chords bar by bar (`ch`, as in Easy/Medium/Hard), the same way the first five were written by hand: **Beginner** the tune in plain notes (a dotted pair evened out, a note said twice in eighths said once), 15% slower, the left hand holding the root of each chord; **Intermediate** the tune as written, the left hand playing root and fifth together; **Expert** 10% faster, the right hand adding a note of the chord under the tune on the strong beats, the left hand running the chord in eighths (root, fifth, third, fifth; the seventh in a seventh chord) and ending on the chord held. Where the tune comes down into the left hand's keys, that chord's left hand moves down an octave. A song can replace any part by hand (`nb`, `ni`, `ne`, `l1`-`l3`). Every tune is checked against a public-domain source first (`src` on each song in `ARR3`). The old id stays on **Intermediate** (the tune as written, as the song was before), so its stars stay; Beginner is `<id>1`, Expert `<id>3`.
    - **Done so far** (the list for Yan, kept up to date batch by batch):
      - **First songs** (20.0): Hot Cross Buns (the common version, as on Wikipedia), Mary Had a Little Lamb (Musica Viva and the traditional ABC), Rocky Mountain (150 American Folk Songs; **its second line was wrong before**: "When you're on that rocky mountain" is D C A F, D C A F, not D C D F), Lightly Row (Hänschen klein, with its chords from the German Wikipedia score), All My Little Ducklings (Alle meine Entchen, German Wikipedia score). All whole, all three levels.
      - Still one hand (or Easy/Medium/Hard with a simple left hand), coming in batches: Fun, Folk, Holiday, Classical, Pop.
  - **First songs (for beginners)** comes first (12/24): Hot Cross Buns, Mary Had a Little Lamb, Twinkle Twinkle, Ode to Joy and Old MacDonald (since 16.0 both for both hands, in three versions; the separate beginner copies are gone), Rocky Mountain (Appalachian folk song; since 20.0 checked against 150 American Folk Songs, which corrected its second line), Lightly Row, All My Little Ducklings. The full Ode to Joy and Old MacDonald stay on their shelves.
  - **Which keyboards a song plays on**: every song and version is marked ✓/✗ for 32, 49 and 88 keys, judged from its own notes (32 = C3 to G5, 49 = C2 to C6, 88 = the whole piano); a song that fits a size only with the Keystation's OCTAVE buttons says so. As of 12/24 every song plays on all three.
  - Holiday songs, each in three versions, **Easy** (the tune alone, a little slower), **Medium** (with one left-hand note on each chord) and **Hard** (with left-hand chords): Jingle Bells (since 16.0 for both hands, above), Deck the Halls, We Wish You a Merry Christmas, Silent Night, Good King Wenceslas, O Come All Ye Faithful (first half), Auld Lang Syne, and (12/24) Joy to the World, O Christmas Tree, Away in a Manger, Hark! The Herald Angels Sing, Angels We Have Heard on High.
  - Fun songs: traditional tunes and nursery songs (Twinkle Twinkle, When the Saints, Old MacDonald, Pop Goes the Weasel, Itsy Bitsy Spider...) and three tunes written for Piano Pond (Axolotl Boogie, Bubble Pop, Neon Pond Parade). Added 12/24: Lightly Row, All My Little Ducklings, Au Clair de la Lune, Hickory Dickory Dock, The Farmer in the Dell, Humpty Dumpty, Cuckoo Cuckoo, Alouette, Chopsticks.
  - Folk songs: Greensleeves, Amazing Grace, My Bonnie Lies Over the Ocean, Sakura Sakura, Oh! Susanna, Camptown Races, and (12/24) Clementine, Michael Row the Boat Ashore, Jasmine Flower (Mò Lì Huā), Arirang, La Cucaracha, Korobeiniki.
  - The 23 songs added on 12/24 carry a **New** tag on the shelf (`NEWS` in index.html). Where Wikipedia has the tune as a score (Hickory Dickory Dock, Humpty Dumpty, Lightly Row, Ducklings, Cuckoo, Alouette, Farmer in the Dell, Jasmine Flower, Arirang, La Cucaracha, Korobeiniki, Michael Row, Joy to the World, O Christmas Tree, Away in a Manger, Hark the Herald, Angels We Have Heard), the notes were checked against it, some moved to another key to fit the 32 keys; the others (Au Clair de la Lune, Chopsticks, Clementine) are the standard versions.
  - Pop songs written for Piano Pond, in the same three versions: Glow Stick Party, Rocket Skates, Starlight Tonight. Real pop songs are left out: their tunes are under copyright and this repo is public.
  - Classical: Beethoven, Mozart, Petzold, Brahms, Grieg, Offenbach, Vivaldi, Haydn, Tchaikovsky (Swan Lake), Dvořák (Going Home), Bach (Prelude in C, first four bars), Joplin (The Entertainer), Beethoven's Fifth. **Für Elise** (since 16.0 for both hands, above) and **Pachelbel's Canon** (in C) come in the same Easy, Medium and Hard versions as the holiday songs; a bar marked `x` in a song's chords has no left hand.
  - Every tune is in the public domain or written for Piano Pond, and all fit the 32 keys C3 to G5 (left hand C3 to B3, under the tune). They are written as text in `TUNE_SRC` and `ARR` in `index.html`; the format is explained above them.
- **Learn** (12/23) works from the music, **two lines at a time** (the line being played on top, the next one below; one line on a screen too short for two), with only the song's own keys lit on the keyboard and nothing glowing to give a note away. **Step 1, the notes:** no clock; a cursor sits on the note to play, a wrong key is marked in red on the music with the key that was played, and the music waits on that note until the right key is played. The notes are **mastered** (★) when the whole song is played with at least 90% of its notes right the first time. **Step 2, the tempo:** the metronome comes on, a count-in, then two lines played in time with a cursor moving on the beat; the lines then come back marked (wrong, missed, early, late, rushing, dragging), with Next and Again. The tempo is **mastered** (★★) at 90% of the notes right and on time through the whole song. Kept per player on this device (`apond.learn2.<player>`). The modes were pared down on Yan's word: the shelf has Listen, Learn, Recital and Sheet music. The older Learn (falling notes, part by part, below) is now the **cascading learn mode** and, like **Play along**, stays in the code but is off the shelf (setting `window.PP_OLDMODES = true` brings both back, which the tests do).
- **Learn** teaches a song the way a piano teacher teaches sight reading (below). Stars and how well each song is kept in time are kept per player on this device (`apond.learn.<player>`) and shown on the shelf.
- **Recital** is a performance (19.0, Yan 12/26: "make it so that the child can just play however they're going to play, but there will be some ghost notes overlaid over the actual sheet music with the note and tempos that they play, including all mistakes and whether they hit notes early or late or didn't hold them long enough"). The whole song shows as sheet music (as many lines as fit, as in Sheet music), and after "Get ready" and two bars of count-in at the song's speed the child plays it **straight through, however it goes**. Nothing glows, sounds, marks or waits while it is played (Yan 12/22): no cursor, no falling notes, no chimes or cheers. The page turns when the last note on it is played. It ends a moment after the song's last note, when the child stops for 4 seconds (or 4 beats), or with Finish.
  - Then the same page comes back with **ghost notes** over the music: every note played, at the pitch played, moved left or right of the printed note by how early or late it was, with a tail as long as it was held. **Blue** = right; **orange ◂ / ▸** = early / late; a **yellow tail cut off with a bar** = let go too soon (held under about half its length); **red ✗** = a wrong note (a ♯ beside it for a black key); **purple +** = an extra note; a **dashed ring** on a printed note = missed. Above a bar played much faster or slower than the music says (more than about 12%): **faster** or **slower**. Four or more extra notes close together (starting again, or playing on) show once as **↺ played again**. A key to the colours sits above the music, and the summary says how many notes were right, what went wrong, and the speed (at the start and at the end, or about how fast, against the music's).
  - How it is worked out (`rtMatch`): the notes played are lined up with the music's notes in order with the fewest changes (a wrong, a missed or an extra note costs one each; between two equal ways, the one closer in time), so one skipped or added note, or a pause, does not make everything after it wrong. Early or late is judged against the player's own beat, fitted from the four notes before and, apart, the four after (at the very start and end, with one side only, it must be further off), and only when both agree, so a pause or a fresh start is not counted as lateness, and playing slower and slower makes those bars "slower" rather than every note late. The speed of each bar comes from its notes and half a bar each side.
  - **◀ Back / Next page ▶** through the review, **▶ How you played** plays back exactly what was played, **↺ Play again**, and **Finish ✓** ends on the song's card (notes right out of all; next song, or again first under 80%). The best score is kept per player on this device (`apond.recital.<player>`) and shown on the shelf.
  How it is judged: notes struck together count as one step only in lines with chords; what was played is lined up with the music so a wrong, a missed and an extra note are told apart; the timing is fitted to a steady beat using the middle of the slopes between every two notes, so a single late note does not count as dragging. A note more than about a third of a beat (at least 0.13 s) off that beat is early or late; a beat more than 10% fast or 12% slow is rushing or dragging, and so is one half of a long line 20% faster or slower than the other.
- **Which keyboard:** every song on the shelf (and each Easy/Medium/Hard version) is labelled from its real notes: **32 keys** when the Keystation Mini 32 plays all of it at its usual octave (C3 to G5), with the range, or **88 keys · needs a full piano** when it does not fit 32 keys. As of 12/23 every song fits the 32 keys; a song that would fit only with the OCTAVE button says which way.
- **Sheet music** just puts the song's music up, a page at a time, with no teaching and no marking: no cursor, no falling notes, no count-in, no score. The page is as many whole lines (each a grand staff) as fit between the buttons and the keys, each as wide as the screen, so a wide screen gets more bars in a line (up to six) and a tall one more lines (up to four); it re-fits when the window changes, keeping the place. The page turns by itself when the last note on it is played (once most of the page has been played), or with **◀ Back** and **Next page ▶**. Free play's usual sound and light go on as normal.
- **🎹 Piano sound** (Free play toolbar) swaps the game's own sound for recordings of a real grand piano, for free play and for every note the game plays. It is kept per device (`apond.sound`). The recordings are the Salamander Grand Piano by Alexander Holm (CC BY 3.0), one every three keys from A0 to C8, in `piano/` (about 2 MB, loaded only when the piano sound is on); each is tuned to the keys next to it. Until a recording has loaded, its notes use the game's own sound.
- **Moving around in Learn** (12/23, Yan): tap any note in the music, or use the ← → arrow keys, to move the cursor there. In the notes step the cursor goes to that note; after a run in time (or at the end of a step) a tapped note goes back to the notes step on that note. Skipped notes do not count toward the notes star. The right letter in the wrong octave says so and lights the right key, in Learn and in the course.
- **Learn's tempo step waits** (12/23, Yan): when a note's beat passes and its key was not played (or a wrong key was), the cursor and the metronome stop on it until the right key is played, then the beat goes on from there. That note is marked late (or wrong, with the key played), so it never counts toward ★★. The course's timed lessons do not wait (`nlWait`, `NL.off`).
- **Keyboard size** (12/23, Yan): the "32 keys" button in Free play picks how many keys the piano on the screen shows: 32 (C3 to G5), 44 (C2 to G5), 49 (C2 to C6) or 88 (the whole piano), kept on this device (`apond.keys`, `FP.kn`). Songs are labeled with the smallest of these they fit (orange when bigger than the chosen size). The sight-reading course never moves the piano to another octave during a lesson.
- **Computer keys in Free play** start at Middle C (A = C4); Z and X move them down or up an octave.
- **Sight-reading course** (12/23; its own **Sight reading** button on the main menu since 12/24, and still at the top of the Songs shelf; code `SR`, `SRL`, `sr*` in index.html): 24 lessons in 7 units, every note inside the 32 keys (C3 to G5), and fresh music made for every run, so it is read, not remembered. **Since 13.0 (12/25) it is taught like a typing course** (Yan: "sight reading needs to not stop between blocks, there needs to be more concerted repetition and longer blocks to really reinforce the sight reading. teach it like you would a typing program").
  1. Landmarks, and 2. new notes one or two at a time (`SRN`): Middle C and treble G; bass F; B and D next to Middle C; E and F; A and B above treble G; high C; bass G and A; bass E and D; bass C (the whole range). Each lesson's notes are every note learned so far.
  3. Five-finger positions: C, G, and Middle C with the hands split.

  A run of a note lesson (units 1 to 3) is **one long stream of about 48 notes** (`srStream`), read straight on line after line with the page turning by itself, never stopping between blocks. The first third drills the new notes against the nearest note already known (a position lesson walks up and down its five fingers first); then every note learned so far, mostly by step and skip, with the new notes and the player's **weak notes** coming back more often; then a last stretch of the weakest (or the new) notes. Quarter notes, now and then a half note; never the same note three times running. Right is a green note and a chime, and the cursor moves on at once; wrong is a red ring with the key played drawn as a faded red note; the right key glows after two misses. The line above the music shows how many are right and the notes a minute as it goes; the end of a run says the score, the notes a minute and the notes to watch.
  **Weak notes** (`S.notes`: per note, how often seen, missed the first time, and how long the right ones took) are kept from every run, timed ones too. Missed counts most, slow (against the player's own average) a little (`srWeak`). They come back more often in every later run, as a short warm-up the next day, and in a **🎯 Weak notes** practice run on the shelf.
  4. Rhythm: tapped on any key with the metronome; early and late notes are marked. 8 bars.
  5. Notes in time: the cursor keeps going; scored on keeping going. 6. Read ahead: each bar fades in just before it is needed and played bars dim; the speed rises with each pass. Timed runs are **12 bars in one go after one count-in**, the page turning while the music goes on.
  7. Hands together, then G major (F♯) and F major (B♭) key signatures: 8 bars, at the player's pace.

  A lesson is mastered after two runs at 90% (timed lessons also need a steady beat); that opens the next one, and a run below 90% brings more of the missed notes next time. Helpers fade with each pass: letters in the notes and the lesson's keys lit, then only the keys, then nothing. A 12-note placement check can skip ahead. There is a day streak, stars per lesson, the best notes a minute per lesson, and a nudge after about 8 minutes. Progress is kept per player on this device (`apond.sight.<player>`). **Saved progress across the 13.0 change:** lesson ids 1.1 to 3.3 kept their numbers (1.3 to 2.3 now teach different notes), 2.4 to 2.6 are new, and a lesson added before one a player has already mastered counts as done, so nobody is sent back. The timed and hands-together lessons run on the Learn engine (`nlStart(o,{sr,...})`).
- **Cascade: the bubble pond** (15.0, 12/25; Yan: "a cascading key mode that almost imperceptibly gets faster as they get better at it. Don't make it get too hard too quickly … Slowly introduce keys", then "for cascade mode you can hit the key at any time it doesn't have to be when the note hits the bottom. this design that you have currently is really dumb and boring, i need you to do better"; the **🌊 Cascade** button under 📖 Lessons; code `CS`, `cs*`). The staff area becomes a pond (lily pads, sand, weeds, the player's own axolotl at the bottom). Notes sink as **bubbles**, each with its own small clean staff (clef, five lines, one note, no letters; treble from Middle C up, bass below), from different places across the water, so where a bubble is says nothing about its key. **Play any note you can read, as soon as you read it**: the lowest bubble with that note pops, from anywhere in the water, and the axolotl swims under it and blows it apart. The sand is the deadline. While the pond is on, only ■ Stop is on the button row (on a short screen it sits in the corner) and the Speed button does not apply.
  - **Timing**: a bubble can be played from the moment it appears (whole, just under the score line, with a quick bloop) until it reaches the sand: 170 ÷ pace seconds, between 3.4 and 9 s (8.5 s at the starting pace). The next bubble comes every 60 ÷ pace seconds (3 s at the start), at most 5 at once, and **at once (0.3 s) whenever the pond is empty**, so a quick reader never waits.
  - **Points**: 10 for a bubble read at the sand up to 30 for one read the moment it shows; ×2 from 10 in a row, ×3 from 20, ×4 from 30. About 1 bubble in 20 (after the first 10) is **golden**, ×3. Every 10 in a row gets a banner and a little tune.
  - **The pond comes alive** with right notes (+1 each; a miss or wrong key takes 2 or 3 away, never below dark): fireflies at 5, flowers on the lily pads at 12, fish at 20, light through the water at 30, sparkling bubbles at 45.
  - **Pond friends**: a snail after 20 bubbles popped (counted across sessions), then a fish, frog, turtle and so on every 50 more (12 in all). They stay in that player's pond for good.
  - **Rounds of 30 bubbles**: then a card with the score ("New best!" when it is), 1 to 3 stars (9 in 10 right gives 3, 3 in 4 gives 2), best streak, and how many bubbles to the next friend. **Play again** or any key (after 1.5 s, so a child at a real piano never has to touch the screen) starts the next round; Pick another goes back to the menu. The HUD shows the score, the streak, bubble x/30 and the best score.
  - A quiet "Get ready…" of 2.4 s first; no lives and no game over. With reduced motion the bubbles do not wobble or bloop and pops send no droplets.
  - The pace rules are 14.0's, counted per bubble:
  - Starts at **20 notes a minute**; never below **14** or above **72**.
  - **8 right in a row**: 2% faster (20 → 20.4). **3 wrong or missed in a row**: 3% slower. After a change, the next can come only after 8 more notes, and the notes ease to the new speed over about 4 notes, so no single step is felt.
  - One session can rise at most **15%** above where it started; the next session starts **5% below** where the last one ended, so it climbs back gently every day.
  - **New notes one at a time, in a beginner's order** (14.1): Middle C alone, then D, E, G, F, A, B and high C on the treble clef, then the bass clef: B, A, F, G, E, D, C. A new note comes only after 12 notes for each note already known (12 with one note, 24 with two, 36 with three, then **40**) and when 9 in 10 of the last ones were right. It comes 3 times as often for 16 notes, with its key lit the first 3 times, and the speed holds still meanwhile.
  - A **wrong key** (a note in no bubble) counts once against the lowest bubble, which shakes with a red ring; after 2 wrong its key lights up. A bubble that reaches the sand drifts off faded. Either comes back a few bubbles later. Weak notes (the sight-reading record) come more often, and the next note is mostly near the last.
  - Kept per player on this device (`apond.cascade.<player>`: pace, notes known, sessions, best streak, best score, bubbles popped, friends); the notes go into the sight-reading record, so the 🎯 Weak notes practice and the course see them too.
- **Cascade 18.0** (12/26, Yan: "the responses should be timed. The faster the response, the more points and more stars they should get. There should be a penalty for wrong notes. Do not allow them to play notes out of order. The lowest cascading note should be the one that is pushed always. Once they are really advanced, you can throw in chords. Have left-hand and right-hand practice. Give only 2 tries per note before that note goes away and the player is penalized." and "Call out the key, a b c d e when the key is pressed and show the note in terms of a b c when the cascading note disappears"). This changes 15.0's rules above where they differ:
  - **Only the lowest bubble** (nearest the sand) can be played; a turning dashed ring marks it. It can be played as soon as it shows. Any other key, including the note of a higher bubble, is a **wrong try** on it ("Play the lowest bubble first"). The same key twice within 0.15 s counts once.
  - **Two tries**: a wrong try costs **5 points** (never below 0) and the streak, and the bubble shakes; the second wrong try sends it away: it turns red and drifts off, its letter shows, its key glows for a second, and the note comes back soon and once more about 8 bubbles later. Right on the second try pops it for 5 points (not counted as right).
  - **Timed points**: timed from when the bubble became the lowest one (or showed, if later), so a queue behind a slow note is not unfair: 30 points at once, down to 10 at three quarters of the sinking time; streak and golden multipliers as before; a chord ×1.5. **Stars** at the end of a round come from the first tries and their speed together (each right one counts 1 when instant down to 0.4 when slow, a wrong or missed one 0): 3 stars from 0.7 on average, 2 from 0.5. The card also says the seconds a note.
  - **Right hand / Left hand / Both** buttons on the pond (bottom right). Right hand: the treble clef from Middle C up (C D E first, then G F A B, high C, D E F G above); Left hand: the bass clef from the C below Middle C (C D E first, then F G A B, then down B A G F), only keys on the player's keyboard. Each keeps its own notes, speed, best score and chords (Both at the top of `apond.cascade.<player>` as before, the hands under `h.r` and `h.l`); the pond friends are shared; the last one picked is kept. The new-note rule (11 of the last 12 right, 16 bubbles apart) runs per hand.
  - **Chords** once a hand knows every note of its order and a round goes 9 in 10 right with quick answers (under 40% of the sinking time on average): first two notes (thirds and fifths of known notes, on one staff), then three (major and minor triads) after 30 chords at 85% right. One bubble in 12 at first, up to one in 4. All the chord's keys within 0.45 s pop it; a wrong key in that time, or a missing one, is one wrong try.
  - **Letters**: each key pressed is said aloud (A to G; "C sharp" and so on for a black key) by a short recorded voice (`voice/n-*.mp3`, made with edge-tts for this), cut off by the next key, under the piano; silent while the lowest bubble is a chord. **🔤 Say letters** switches it off and on (`apond.csay`, on by default). A bubble's letter shows big as it pops, sinks or goes away, never before, so the note still has to be read.
- **Rhythm course** (12/24, Yan: "add a section on rhythm exercises"; **Rhythm** button on the main menu, and on the Songs shelf under the sight-reading course; code `RHL`, `RHU`, rhythm sets 5 to 11 in `SRR`): 15 lessons in 8 units, run by the same engine as the course's unit 4. Each run is a fresh four-bar rhythm on one line: after a count-in, tap it on any key with the metronome; early, late and missed notes are marked. Units: steady beat (quarter notes, then faster), long and short notes (halves, wholes, dotted halves), rests, eighth notes, dotted quarter and eighth plus syncopation, sixteenth notes, waltz time in 3/4, and a mixed review (then faster). Mastery, stars and the day streak work as in the sight-reading course and are kept with it (`apond.sight.<player>`, lesson ids `r1.1` to `r8.2`, shown as 1.1 to 8.2).
- **Old modes** (14.4, Yan: "just remove the access to them, put them under the test menu"): Play along, Cascading learn and Today's drill can't be reached by players. On Yan's player, **Test tools → Old modes: on** shows Play along and Cascading learn on each song in Songs and Today's drill in Lessons until the page reloads; **Start today's drill** starts it straight away. They work only for the test player (`OLDM()` checks `isT()`).
- **Sight-reading drill** (shown only with `PP_OLDMODES`): four fresh bars each day, made only from notes the child already knows, ending on a landmark note. It is scored on keeping going, not on every note. 85% opens the next set of notes, from Middle C outward (`apond.drill.<player>`).

## Songs from paper (17.0)

Yan, 12/26: "Give an option to take a picture and upload the song to the game. Or import a PDF." **Songs → My sheet music → 📷 Add a song from a picture or PDF** opens the scanner, `scan/`, a page of its own:

1. **Pages.** Take a picture (the phone's camera), pick pictures, or open a PDF (up to 12 pages). One picture a page, in order; a page can be moved up or taken out. A big photo is turned the right way up and kept at most 2400 pixels on its long side; a PDF page is drawn 1600 pixels wide.
2. **Reading.** The music reader is **homr** (github.com/liebharc/homr), in its browser version **homr-web** (github.com/jymen/homr-web): it runs on the device, through the graphics chip (WebGPU) where it can and on every core (WebAssembly threads) where not. Nothing is sent anywhere. The first time it downloads its models, about 110 MB with a graphics chip and 180 MB without; the browser keeps them. Each page is read **twice**, the second time larger (or smaller when it is big), and the two readings are matched bar by bar (`mergeReads`). Where one reading has an extra chord note, the chord keeps every note (the reader sometimes drops a note of a chord, and that does not upset the bar's beats, so nothing else would catch it). Where they differ in any other way, the bar is marked **not sure**. If the graphics chip reads nothing, the page is read again without it.
3. **Checking.** The picture beside the music as read (drawn by Verovio), with a line saying how many notes and bars were read. Bars that do not add up to the time signature, and bars the reader was not sure about, are **orange**. ▶ Play plays both hands with the game's piano at the speed set. Tap a note or rest to pick it (blue). The buttons then make it higher or lower (a half step or an octave), longer or shorter, a rest or a note again, delete it, add a note after it, play the bar, tie it to the next note, go to the other hand, delete the whole bar, or say **✓ This bar is right**. Any change to an orange bar the reader was not sure about counts as having checked it. The time signature can be changed (the bars are checked against it); every bar keeps its place, so a bar read wrong cannot push the others out of line.
4. **Saving.** A name is needed. With orange bars left it asks first, and the song says "not checked" (and how many bars are left) until they are fixed. Songs are kept **on this device only**, in `localStorage` `apond.paper`: not in the player's save, not online, not in the game's own songs. The pictures are not kept. Each song is for both hands (the top staff is the right hand), with Both hands / Right hand / Left hand, Listen, Learn, Recital and Sheet music like the others, plus **Fix notes** (back to the scanner, without the picture) and **Delete** (asked twice). Stars for it go in the save under its id (`pp…`), as for any song.

**What it reads:** printed piano music, one or two staves (a single staff in bass clef is the left hand), with notes, chords, rests, dots, accidentals, key and time signature. **It does not** read ties (join them with ⌒ Tie to next; a tie over a bar line plays as two notes, since the game draws no note across a bar line), play repeats twice (repeat signs and endings are not read), nor read grace notes, ornaments, tuplets other than what the reader writes as plain notes, dynamics, fingering or words. The time signature is the first one (a change is mentioned). Handwritten music, very dense pages and dark or blurry photos read badly.

**How well it reads** (12/26, on the computer, headless): on public-domain pages only: the game's five songs drawn as clean pages and as two kinds of fake phone photo (tilted, shadowed, blurred, JPEG), the Twinkle and Ode Expert pages, and three Bach minuets as Mutopia PDFs; 4638 notes in all. **97.5% of notes came out with the right pitch, 96.1% with the right pitch and length.** Twinkle, Ode, Old MacDonald and Für Elise: every note right, clean or photo. Jingle Bells: every note right but one photo at 97.8%. The weak spot is chords in the left hand on clean pages: Twinkle and Ode Expert came out 79% and 68% right, because the reader drops notes of chords; the photos of the same pages read 100%, and the second look marked every one of those wrong bars orange. Bach: pitch 99–100%, lengths 93–98%, mostly ties (the reader writes none) that the orange marks do not catch. A page takes about 30 seconds (two looks, 4 cores, no graphics chip); homr-web gives 7–9 s on a recent laptop with one. **Not measured:** real phone photos of a real lesson book, phones themselves, and WebGPU; the photos were made on the computer. Ties and repeats are not read: check those by ear with ▶ Play.

**How it works with the game:** the scanner never loads the game and the game never loads the reader: the game only reads `apond.paper` at start (`PAPER` in index.html), leaves out any song that does not make sense as its note text (`h2st` must take it), and strips `<>&"` from names. Back from the scanner, `#paper=<id>` opens Songs on My sheet music with that song open once the map is up. The offline worker (`sw.js`) passes everything under `scan/` straight to the network and keeps none of it, and adds the cross-origin isolation headers that GitHub Pages cannot send, so the reader may use every core (the scanner reloads once on its first visit for that).

**Files:** `scan/index.html` and `scan/scan.js` (the page), `scan/xml2song.js` (MusicXML pages → bars → the game's note text, the two readings matched, a saved song back to bars), `scan/vendor/` (homr-web bundled with onnxruntime-web and OpenCV.js; onnxruntime's wasm; Verovio; PDF.js), `scan/models/` (234 MB, under `<sha256>/<file>` as homr-web asks; checked against their SHA-256 when loaded). `tools/build-scan.mjs` rebuilds `vendor/` and `models/` from their sources. **Licence:** the scanner's own code is AGPL-3.0 like homr (`scan/LICENSE`, `scan/NOTICE`); this public repository is the source offer. The game itself is not part of it: it only reads the saved songs.

## Learning to read music (the cascading learn mode, Play along, drills)

While a song is being learned or played along, the music is shown as a page, like a real book:

- **A page, not a ticker.** Whole bars sit still on the staff, with a moving cursor, and the next bar shows faded so the eyes can read ahead. Notes never appear at the right-hand edge as they are played.
- **Falling notes.** Each note falls from the staff down to its key in time with the beat, so the child sees where the note on the page lives on the keyboard.
- **Landmark notes.** Until 14.3 Middle C, treble G and bass F had gold rings and lines, and a small hint between notes said step, skip or leap. Since 14.3 they are not drawn, so the staff shows only the music.
- **Helpers fade.** With Letters on, the first songs show every letter; after three songs learned only the landmarks do; after eight none do. With Letters off (the default) there are none.
- **Fingering** (button): finger numbers over the notes, 1 for the thumb.
- **Accents and trills** are marked: `>` for an accented (louder) note and `tr` for a trill, and they are played that way.
- **Loudness** is marked under the staff, from *pp* (very soft) through *p*, *mp*, *mf* and *f* to *ff* (very loud), with wedges for getting louder (crescendo) and getting softer (diminuendo). (Until 14.3 each mark had its meaning written beside it; now only the mark itself.) The songs are played that way: Mountain King grows from *pp* to *ff*, Haydn's surprise is a soft tune with a *ff* chord, Minuet and Spring answer loud with soft (an echo). A song with no marks is played *mf*.
- **Speed** (a button showing the speed, e.g. "♩ Moderato 108"; Yan 12/25: the old slider in the toolbar was too small for small changes): it opens a tall upright slider, 40 to 200 beats a minute, quick at the top, with the names musicians use beside it, from Largo (very slow, 50) through Adagio, Andante, Moderato, Allegretto, Allegro and Vivace to Presto (180). Sliding clicks onto a name within 3 beats; tap a name to jump to it; **+** and **−** change it one beat at a time (no clicking onto names). **As written** uses each song's or lesson's own speed. Done or a tap outside closes it. On a short screen (a phone on its side) the buttons sit to the left of the slider so it keeps its height. **Every new lesson or song opens at Moderato (108)** (Yan 12/25: "start on moderato always as the default", then "every exercise"), for songs, Learn, Recital and both courses; the same lesson or song again (a retry, the next run, Listen then Learn) keeps the speed picked for it.
- **Metronome** (button, Free play): ticks at the Speed slider's speed (or the song's own), the first beat of each bar higher; when a song starts in time (Listen, Recital, Learn's tempo step) it lines up with the song's beat, and in Recital it gives the count-in. Kept per device (`apond.metro`).

Learn goes part by part (a part ends at a rest or a long note, three to eight notes):

1. **Listen**: the game plays the part while the cursor moves.
2. **Tap**: rhythm before pitch. The child taps the beat of the part (any key or the space bar), after "Get ready" and two bars of count-in. **Skip** passes this step.
3. **Guided**: the keys glow; nothing is timed.
4. **On your own**: a key glows only after a wrong note or a 4.5 s pause.

Then the whole song by itself, still untimed (no help 3 stars, a little 2, more 1), and finally **in time**: the whole song with the beat, scored on keeping going rather than on every note (♪ on the shelf at 70% or better). **Hear it** plays the current part again.

## How every mode ends

**The rule (15.4).** Yan, 12/25: "a lot of the Modes go to free play once they finish. There's no reason for it to go to the free play when they're done … This is really bad game design. Please fix this and don't do the same kind of mistake again. Finishing one block should progress to the next block, not completely change the mode."

- **Finished or passed**: a short result, then the next block, lesson or round of the same mode starts by itself. After the last one the card says the course is finished and offers to repeat it or pick another in the same mode.
- **Not passed**: the same block again, by itself.
- **After a song**: the next song or this one again; the player chooses. The next song is the next one on the same tab, in the same version (Easy, Medium, Hard).
- **Stopped**: back to the menu the mode was opened from. A course menu opened from the map closes to the map.
- **Free play shows only when the player picked Free play on the map** (16.1: and no mode ever runs inside it; see Free play).

| Mode | Finished or passed | Not passed | Stopped |
|---|---|---|---|
| Cascade | next round after 4.5 s, a good one with a new note; with every note known, "Cascade finished" once, then rounds for as long as wanted | another round, same notes | its menu |
| Sight-reading and rhythm lessons | second run, then the next lesson | same lesson | its menu |
| Weak notes | another round until none are weak | another round | its menu |
| Placement check, warm-up | the lesson that follows | – | its menu |
| Learn | notes, then the tempo, then next song or again | the same step | Songs |
| Listen, Recital, Sheet music (last note of the last page), Play along, Cascading learn | next song or again ("again" first after a Recital under 80%) | – | Songs |
| My recordings (Free play) | next recording or again | – | My recordings |
| Today's drill | next drill | same drill | Test tools |
| Pond levels | next level after 8 s; after the last, again or the map | levels have no fail: every finish earns a star | the map |

The card counts down 4.5 s, or 8 s where there are marks on the music to look at; it waits while a dialog is open or the page is hidden. Its main button (or Middle C) goes on at once.

**In the code** it is all in one place, above `songsBtn`: `modeEnd` (the card), `songEnd` (after a song), `modeStop` (stopped), `modeMenu` (the menu it came from). `modeWatch` runs at every start and stop: a mode that ends without a card is sent to its menu, so a new mode can't fall into Free play. **A new mode must** be added to `modeOn` and `modeStopAll`, call `songBtn()` when it starts and stops, end with `modeEnd` or `songEnd`, and get its endings in `test/modes-e2e.mjs`, which fails if a mode in `modeOn` is not covered or if Free play (its screen, its title or its buttons) shows for even two frames while a mode runs.

## The neon look

The whole game is neon: a night-time backlot with glowing outlines, dark keys that light up in colour, and glowing cards and buttons. Music on a staff stays solid and crisp. In the levels each key press gives a ring of light and a few sparks; in free play the full show runs (stars, rising bars, sparks, chord flares).

## Time to get ready

Only two kinds of level run against the clock, and both give a child time before the first note:

- **Count-in for every timed exercise** (Yan 12/25: "several silent beats before the first note"): the rhythm lessons, timed sight reading, Learn's tap and tempo steps, drills and Recital all start with 2.5 seconds of quiet "Get ready…", then two whole bars ticked by the metronome and counted in big numbers over the music (1 2 3 4, 1 2 3 4; 1 2 3, 1 2 3 in 3/4), then "Tap!" or "Play!" on the first note. It used to be 1.4 seconds and one bar, counted only in the small message line, so the first note came about 4 seconds after the lesson button was tapped. Code: `CI_READY`, `CI_BARS`, `ciShow`; the test checks every rhythm lesson, a retry, a fast tempo and two timed sight-reading lessons.
- **Tap the rhythm**: after Start (or Listen), "Get ready…" for 2.5 seconds, then two bars of count-in in big numbers ("1 · 2 ·", then "1 2 3 4") with the drum pulsing and the first note glowing, then "Tap!". The first note comes about 9 seconds after Start, at about 70 beats a minute. A first tap up to 0.7 s late is forgiven: the rest of the rhythm is judged from where the child came in. The numbers are `RDY`, `CIN`, `SPB` and `LATE` in `index.html`.
- **Bubble levels**: each bubble waits at the top, glowing, before it starts to sink (2.2 s for the first bubble of a level, 1.4 s after that; `CATCH_WAIT`). A key played while it waits already counts.

Everything else waits for the child: quizzes, finding keys, scales and songs, and Play along and most of Learn on the Songs shelf (the next key glows until it is played). The timed parts of Learn (the tap step, the last "in time" play-through and the drills) and each line of a Recital start with "Get ready" and two bars of count-in, and can be slowed with Speed. Listen on the Songs shelf starts after a short pause.

## How the ear works

All of it is in `ear.js`, written by hand, no libraries and nothing to download. The same file runs as the page's script, as the audio worklet, and in Node for the tests.

1. **A strike.** The sound is cut into short overlapping frames. A sudden rise across the spectrum is a strike; its moment is then found on the raw samples to a few milliseconds.
2. **Only what is new.** The sound from just before the strike is taken away, so a note still ringing, or a held pedal, is not counted again.
3. **Which key.** Each of the 88 keys is scored: how much of the new sound sits on that key's overtones, how many of its expected overtones are there, and how little lies in between. Piano strings are stiff, so their overtones sit a little sharp; the ear knows by how much for each key. The octave below fails "are its overtones all there", the octave above fails "does it explain the sound". Low notes get a longer look (a quarter of a second for the bottom octave) because their overtones are close together.
4. **A second look.** A moment later the ear checks that the pitch held still and that the overtones are spaced like a string's. A voice slides and has no stiffness. This is what keeps talking from being taken for playing.
5. **The game's own sound.** A copy of everything the game plays goes into the ear next to the microphone. It finds the delay from speaker to microphone, learns how strong the echo is in each band, and discounts it. With headphones it finds no echo and does nothing.
6. **What the game is waiting for.** The game tells the ear which keys would be right. Those are reported at once (about 50 ms after the strike from Middle C up). Any other key could only be a wrong answer, so it waits for the second look.

What it does not do: chords, and pianos more than about a key away from standard pitch without the sound check.

## Phones held upright

The game plays with the phone held either way (12/24). It used to turn itself sideways on an upright phone; now a tall, narrow screen gets its own layout: the buttons wrap, the keyboard is a little shorter, and sheet music, Learn and sight reading draw the music on a narrower page, so the notes stay big (fewer bars a line, more lines). Turning the phone redraws the music for the new shape. The home-screen app is no longer locked to landscape, and full screen no longer locks it either.

## Playing offline

Once the game has been opened online, it plays with no internet (12/24). `sw.js`, a service worker, keeps the page, `ear.js`, `midi.js`, the icons, all the piano and voice recordings (about 11 MB) and the fonts on the device. The page comes from the network first, so a new version shows up as soon as there is a connection; with none (or after 6 seconds of a bad one) the kept copy is used. Recordings and fonts come from the kept copy first and are downloaded in the background after the first visit; the map and the player list show "Saving for offline… N%", then "✓ Ready to play offline". The recordings are downloaded again only when one of them changes (`tools/stamp.mjs` stamps their contents into `sw.js`).

Offline, progress saves on the device; the named players' saves go to the save service when the connection comes back (or at the next start). The worker runs only at the game's own address (or when a test sets `window.PP_SW`), so local copies and the other tests are never cached.

## Saves

At the game's own address, the three named players are kept by the save service in `worker/` (the same database as Math Worlds, in its own tables). A save sent there is merged with the stored copy, so two devices can never undo each other: stars, plays and XP never drop; colors, outfits and badges from every device are kept. Every stored save also goes into a history table. An axolotl hatched on a device stays on that device.

A copy of the page opened from a file, or by a test, never touches the real saves.

## Tests

```
node test/ear-core.test.mjs      the ear on a synthetic piano: tuning, rooms, noise, the game's own sound, talking
node test/get-samples.mjs        downloads real recordings (University of Iowa piano, Open Speech Repository), about 175 MB, once
node test/ear-real.test.mjs      the ear on those real recordings
node --test test/midi.test.mjs   the USB keyboard layer with stand-in keyboards
node --test test/worker.test.mjs the save service and its merge rules
node test/ear-e2e.mjs            the whole game in a real browser, answered by "playing" into a virtual room
node test/modes-e2e.mjs          ends every mode in every way; fails if Free play shows; Free play stands alone
node test/hands-e2e.mjs          the songs for both hands: whole, three versions, both hands, every keyboard size, one hand or both
node test/scan-e2e.mjs           the scanner: a picture and PDFs of Twinkle (drawn at test time) read, fixed, saved and played in the game
node test/offline-e2e.mjs        the game opened online, then the server shut down: it must load and play; then a new version is picked up
```

`ear-e2e.mjs` needs Playwright (set `PW_HOME` to a folder where it is installed). It serves the page locally, replaces the save service with a stand-in, and replaces the microphone with a virtual room: piano notes the test plays, room noise, and the game's own sound coming back delayed. Nothing reaches the network.

Never test by opening a child's player on the live page: it writes to their real save.

## Version numbers

Every change raises the version number (Yan 12/24: the same rules as YChat, for all his apps). A fix, or an improvement to something the game already does, adds one after the point (12.0 → 12.1); a major new feature raises the number before it (12.4 → 13.0). The number is `window.PP_VERSION` near the top of `index.html`; change it in the same commit as the change, and add a line below. `tools/stamp.mjs` copies it into `version.json`. The player list shows it ("Version 12.1 · build time"), and after a device loads a new copy by itself a note says "Updated to version …".

Earlier versions were numbered afterwards from the commit history:

| Version | Date | What changed |
|---|---|---|
| 1.0 | 12/15 | The game at its own address: answer on a real piano (microphone) or a USB keyboard, own save service, home-screen icon |
| 1.1 | 12/16 | The axolotl stays quiet while a level waits for an answer |
| 2.0 | 12/21 | Free play: notes ring while held, sustain, chords, a scrolling grand staff, 32 keys that follow the Keystation |
| 3.0 | 12/21 | Free play in neon: glowing bars, sparks, chord flares, combo |
| 4.0 | 12/21 | Neon everywhere; record and play back; a shelf of songs with play-along |
| 4.1 | 12/22 | Tap the rhythm: a longer, visible count-in |
| 4.2 | 12/22 | More time before the first note in rhythm and bubble levels |
| 5.0 | 12/22 | Learn a song; holiday and pop songs in three versions; sight-reading helps |
| 6.0 | 12/22 | Loudness marks (pp to ff, wedges) on the page and in playback |
| 7.0 | 12/22 | Recital mode |
| 8.0 | 12/22 | Piano sound, Sheet music view, more songs (Für Elise in full) |
| 8.1 | 12/23 | Sheet music as a whole page, speed slider, 32/88-key labels |
| 9.0 | 12/23 | Learn from the music (two lines, notes then tempo), metronome |
| 10.0 | 12/23 | Sight-reading course: 21 lessons in 7 units |
| 10.1 | 12/23 | Learn: move around the song; wrong-octave hint; computer keys start at Middle C |
| 10.2 | 12/23 | Learn's tempo step waits for a missing or wrong note |
| 10.3 | 12/23 | Choose 32, 44, 49 or 88 keys |
| 10.4 | 12/24 | 23 more songs, First songs shelf, 32/49/88-key marks |
| 11.0 | 12/24 | Play offline |
| 11.1 | 12/24 | Sight-reading flash cards read like a page |
| 11.2 | 12/24 | Portrait mode on phones |
| 11.3 | 12/24 | USB keyboard on an Android phone |
| 11.4 | 12/24 | Sight reading: no pause before the next block |
| 12.0 | 12/24 | Rhythm course; Sight reading and Rhythm on the main menu |
| 12.1 | 12/24 | The version number, on the player list and in version.json |
| 12.2 | 12/25 | Every timed exercise starts with 2.5 s of quiet "Get ready", then two bars counted out loud and in big numbers before the first note |
| 12.3 | 12/25 | Speed is a button that opens a tall slider with + and −; the speed starts at Moderato |
| 13.0 | 12/25 | Sight reading taught like a typing course: one or two new notes a lesson, long runs read straight on, weak notes come back, live accuracy and notes a minute; timed runs 12 bars in one go |
| 13.1 | 12/25 | Every new lesson or song opens at Moderato; a retry keeps the speed picked |
| 14.0 | 12/25 | Cascade: notes flow to a line and the pace follows the player, 2% faster after 8 right, 3% slower after 3 wrong, new notes one at a time |
| 14.1 | 12/25 | Cascade: each note falls on its own small staff card, no staff across the screen; beginner's order from Middle C alone |
| 14.2 | 12/25 | Songs shelf holds songs only, a tab per group, one line a song; courses under a new Lessons button; less-used buttons under More |
| 14.3 | 12/25 | Cleaner staff: solid white note heads, no letters (More → Letters), no landmark lines, rings, step/skip words or words under loudness marks |
| 14.4 | 12/25 | Play along, Cascading learn and Today's drill only through Test tools → Old modes (test player only) |
| 15.0 | 12/25 | Cascade rebuilt as the bubble pond: play any bubble as soon as you read it (early reads score more), the axolotl pops it; streaks, golden bubbles, the pond coming alive, pond friends, rounds of 30 with a results card |
| 15.1 | 12/25 | Microphone listening switched off (code kept); the panel button is now USB keyboard; microphone checks only in the `mic` test run |
| 15.2 | 12/25 | Cascade progression: starts on C D E (players saved on Middle C move up), a new note when 11 of the last 12 are right and 16 bubbles since the last (about one or two a round reading well), no note more than twice in a row; rounds flow on by themselves after 4.5 s, a good round brings the next note; version shown small in the top corner of every screen |
| 15.3 | 12/25 | Piano keys work the menus (dialogs, the Cascade round card, results, map, player list): Middle C = OK, the B below = back, D / E move the highlight; ignored within 0.6 s of a played note or of the menu appearing; shown in small print |
| 15.4 | 12/25 | No mode ends in Free play: a short result, then the next block, lesson, round or level by itself (the same one if not passed); after a song, the next or again; Stop goes back to the menu it was opened from; one shared place in the code and a test that ends every mode |
| 16.0 | 12/25 | Songs for both hands: Twinkle, Ode to Joy, Old MacDonald, Jingle Bells and Für Elise, each whole, in Beginner, Intermediate and Expert, both hands at every level (Für Elise Expert: the whole piece as Beethoven wrote it); made to fit 32, 44, 49 or 88 keys; Both hands / Right hand / Left hand; each hand on its own staff |
| 16.1 | 12/26 | Free play stands alone: Songs gets its own button on the map; Songs, Sight reading, Rhythm and Test tools run on their own screens without Free play's buttons; Lessons button gone (each course is on the map); My recordings moved into Free play |
| 17.0 | 12/26 | Songs from paper: take a picture of sheet music or open a PDF, the music is read on the device (homr), checked and fixed beside the picture, and saved to My sheet music on this device only |
| 18.0 | 12/26 | Cascade: only the lowest bubble can be played (a ring marks it); two tries, a wrong one costs 5 points and the streak, the second sends the note away; points and stars by speed; Right hand / Left hand / Both practice, each with its own progress; chords for advanced players; the key pressed is said aloud (Say letters), the letter shows as a bubble goes |
| 19.0 | 12/26 | Recital: the whole song played straight through, nothing marked while playing; then ghost notes over the music show every note as played (pitch, early or late, how long it was held), wrong, extra and missed notes, and bars played faster or slower; page through it, hear how you played, play again or finish |
| 19.1 | 12/26 | The player's name on the map is the Switch player button (the Players button is gone from the row) |
| 20.0 | 12/26 | The rest of the library for both hands, by rule (`arr3`), batch 1: the First songs shelf (Hot Cross Buns, Mary, Rocky Mountain with its second line corrected, Lightly Row, All My Little Ducklings), each checked against a source, in Beginner, Intermediate and Expert |

## Publishing

```
node tools/stamp.mjs             new version stamp (index.html, version.json, sw.js); raise PP_VERSION first
git push                         GitHub Pages serves the main branch
cd worker && npx wrangler deploy only when the save service changed
```

The recordings in `voice/` must be remade (`tools/make-voice.py`) when a lesson, question or hint changes; a line with no recording stays silent.
