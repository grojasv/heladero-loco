# Phone check: what only a real phone can confirm

`npm test` runs the app on emulated phones (`scripts/test-phone.mjs`). Chrome cannot fake these; check them by hand after a release:

1. iPhone, Safari: Share, then "Add to Home Screen"; the icon and the name "Heladero" look right, and the app opens full screen.
2. Installed on the iPhone: the header clears the notch or Dynamic Island, and the bottom nav clears the home bar.
3. Android, Chrome: "Install app" offers the real prompt, and the installed app opens without the browser bar.
4. The voice speaks the lines (iPhone ring switch on, volume up), and the mute button silences voice and sounds.
5. Export my data opens the share sheet; saving to Files or Drive and importing that file back restores everything.
6. Leave the installed app in the background, publish a release, come back: it reloads once, never while filling a tub.
7. Airplane mode: the installed app opens and works with the data it has.
8. Larger text (iPhone Display & Brightness, Android Font size): nothing important is cut off.
9. Taps feel right: the tub, the steppers, five quick taps on the mascot, a long press on the version for the party.
