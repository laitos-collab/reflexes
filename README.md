<!-- Made by BUSY Bar Emulator from catalog.json. Edit it freely: once you change it, it is yours and is not made again. -->

# Duel de reflexes

Duel de reflexes is a quick-draw duel between two pixel cowboys. Wait... and shoot the moment FEU ! (fire!) appears; too early and you lose the round. Orange bluffs (FEUX ?, FOIN !...) trap itchy fingers. Play solo against a gunslinger who gets faster as your streak grows, or two players on the same BUSY Bar.

## Try it in 30 seconds

No setup, no Internet.
1. Open the app and **press any key** to start a duel against the bot.
2. Wait... and shoot (**any key**) as soon as **FEU !** shows. Beware of the bluffs in orange (FEUX ?, FOIN !...): shooting on those is a foul.
3. **Turn the wheel** on the title screen for 2 players: the left player shoots with **Start**, the right player with **OK**.
4. The back screen keeps the score and the last five results.

<img src="screenshots/front-1@8x.png" width="576" alt="Duel de reflexes, the front display">
<img src="screenshots/front-2@8x.png" width="576" alt="Duel de reflexes, the front display">
<img src="screenshots/front-3@8x.png" width="576" alt="Duel de reflexes, the front display">
<img src="screenshots/front-4@8x.png" width="576" alt="Duel de reflexes, the front display">
<img src="screenshots/front-6@8x.png" width="576" alt="Duel de reflexes, the front display">
<img src="screenshots/front-7@8x.png" width="576" alt="Duel de reflexes, the front display">
<img src="screenshots/back-3.png" width="480" alt="Duel de reflexes, the back display">
<img src="screenshots/back-4@8x.png" width="480" alt="Duel de reflexes, the back display">

## How to use

- **Start**: Shoots (left player in two-player mode); starts a round
- **Wheel turn**: Solo or two players, on the title screen
- **Wheel press**: Shoots (right player in two-player mode); starts a round
- **Back**: Quits

Shots count on key down, so the times are fair. The back display shows your reaction time, best time, streak and last five results.

## Build and install

```sh
npm ci
npm run build         # dist/io.github.laitos-collab.reflexes.tgz
npm run app:install   # on a BUSY Bar connected over USB
```

Or open the folder in BUSY Bar Emulator and press Refresh.

## License

MIT: see [LICENSE](LICENSE).

Made for [BUSY Bar](https://busy.app).
