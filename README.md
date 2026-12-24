# Earworm

Music theory for people who want to write music, learned by playing with it. Rhythm, notes, chords, bass, melody and form on one side; waves, synthesis, effects and mixing on the other. Every idea is a short mission you solve with your hands and ears, and every sound is made on the spot by the browser.

**Open it: https://wynch.github.io/earworm/**

- **62 missions in 12 chapters.** Each one is a toy with a goal: put the snare on the backbeat, find the chord that sounds like home, tame a filter, duck the bass under the kick. A mission takes a minute or two.
- **Compose.** Rhythm (pulse, backbeat, swing, syncopation, Euclidean circles, odd metres), notes and scales, intervals, chords, progressions, bass, melody, form.
- **Sound.** What a wave is, harmonics, envelopes, oscillators, filters, LFOs, FM, drum synthesis, a talking filter, delay, reverb, distortion, chorus and phaser, levels, EQ, compression, sidechain pumping, stereo, bit depth and sample rate.
- **Famous tracks as landmarks.** Daft Punk, Kraftwerk, Giorgio Moroder, New Order, Phuture, Eurythmics, Avicii, deadmau5, Justice, Jean-Michel Jarre and others are named where their trick is taught, with what to listen for. See the note below on how they are used.
- **A studio.** Chords, drums, bass, a lead line, a mixer and an arrangement on one page. What you build in a lesson can be sent there with one tap.
- **Take your track away.** Download it as a WAV file, as a MIDI file for any music software, or as a link that holds the whole song.
- **An arcade.** Eight ear-training games: intervals, chords, metres, famous loops, cadences, scales, EQ bands, and copying a beat by ear.
- **Portable.** No account, no server, no tracking, no dependencies. It works offline once loaded, installs to a phone's home screen and updates itself there, and also comes as a single HTML file you can keep on a USB stick.
- **Yours.** Progress and your track stay in your browser. Export them as one JSON file, import them elsewhere.

## About the famous tracks

Earworm contains no recordings and no samples. A track by a named artist is mentioned to tell you where to hear an idea; what plays in the app is a study built from the same ingredients (the tempo, the chord loop, the drum pattern, the sound trick), not a copy of its melody or riff. Whole melodies are played only for tunes in the public domain: Ode to Joy, Beethoven's Fifth, Twinkle Twinkle, Frère Jacques, Amazing Grace, Bach, Pachelbel.

## Develop

There is nothing to install and nothing to compile: open `index.html` in a browser, or serve the folder with any static server.

```bash
npm test          # theory, song format, MIDI, updates, the service worker, the build, and a check that no personal data is in the files
npm run build     # → dist/ (the site with offline support) and dist/earworm.html (the single-file edition)
npm run icons     # redraws the PNG icons
```

Node 24 is enough; there are no packages to fetch. Pushing to `main` tests, builds and deploys to GitHub Pages.

[AGENTS.md](AGENTS.md) describes the layout of the code and how to add a lesson or a game.

## Sources

The explanations are original, written for this app. They stand on excellent free material, which is also where to go next:

- [Open Music Theory](https://viva.pressbooks.pub/openmusictheory/), a free university textbook, for its chapters on pop rhythm, chord loops and form
- [Ableton: Learning Music](https://learningmusic.ableton.com/) and [Learning Synths](https://learningsynths.ableton.com/), the models for learning by doing
- [musictheory.net](https://www.musictheory.net/lessons), [teoria](https://www.teoria.com/) and [Hooktheory](https://www.hooktheory.com/theorytab)
- Godfried Toussaint, [The Euclidean Algorithm Generates Traditional Musical Rhythms](https://cgm.cs.mcgill.ca/~godfried/publications/banff.pdf) (2005)
- Josh Comeau, [Let's Learn About Waveforms](https://pudding.cool/2018/02/waveforms/); Bartosz Ciechanowski, [Sound](https://ciechanow.ski/sound/); Jack Schaedler, [Seeing Circles, Sines and Signals](https://jackschaedler.github.io/circles-sines-signals/)
- Sound On Sound, [Synth Secrets](https://www.soundonsound.com/series/synth-secrets-sound-sound); [FabFilter Learn](https://www.fabfilter.com/learn/)
- Chris Wilson, [A Tale of Two Clocks](https://web.dev/articles/audio-scheduling), and the [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) on MDN
