# The sign-in film

The staff sign-in page (`/admin/login`) plays a looping film of the company's own small world: one evening at the
foot of Kilimanjaro, with the tented camp and its fire, the office hut and the company sign, a safari vehicle in
company colours coming home along the track, elephants, giraffes and zebra, a balloon, a bush plane, and dhows on
the bay. It is the same method as the JADEL, ZELab and Target Express sign-in films: no 3D program, no video file.

- `r3d.py` is the small renderer (camera, lighting, air, shadows). Python 3 and Pillow only.
- `world.py` builds the world and draws it frame by frame, then saves an animated WebP and a poster frame.
- `logo-white.png` is the logo painted on the company sign.

## Files it writes (into `public/scene/`)

| File | Used for |
| --- | --- |
| `landscape.webp` + `landscape-poster.webp` (1440 x 810) | computers and tablets on their side |
| `portrait.webp` + `portrait-poster.webp` (900 x 1440) | phones and upright tablets |

The page shows the poster at once and fades the film in when it has loaded (`src/app/admin/login/LoginFilm.tsx`).
With "reduce motion" switched on, only the poster is shown.

## Rendering

Run from the project folder.

```bash
# One frame, to look at while changing something (written to docs/scene/preview/)
python3 docs/scene/world.py --preview landscape
python3 docs/scene/world.py --preview portrait --t 0.5      # t = 0..1, the place in the loop

# The full loops (well under a minute each)
python3 docs/scene/world.py --loop landscape
python3 docs/scene/world.py --loop portrait
```

Options: `--frames` (default 132), `--fps` (11, so the loop is 12 seconds), `--quality` (56), `--key` (22), `--jobs`, `--out`.
Keep each film near 2 MB and each poster under 100 KB: lower `--quality` or `--frames` if a change makes them heavier.

`--key` is how often the film carries a full frame. Between full frames the encoder leaves a block of the picture
alone when it has changed only slightly, so soft things that move (a shadow, a pool of light) leave a faint stain
behind them until the next full frame. A full frame every two seconds clears the stains before they show.
`--key 0` gives the smallest file with one full frame per loop, and the stains.

`--preview portrait --probe 0.25,0.67` prints the spot on the ground under that point of the picture (fractions of
width and height). Useful for placing something where it should appear.

## Rules to keep when changing the world

- **Everything that moves must come round exactly once per loop** (or a whole number of times), so the film joins
  without a jump. Use `wave(t, cycles)` for anything that swings, and give anything that travels a path that starts
  and ends out of sight, or a file of copies that take each other's places (the elephants, the dhows).
- **Keep moving things hard-edged.** For the reason above, no soft haze, glow or smoke on anything that travels
  (the vehicle's dust is small solid puffs, the balloon's burner a solid flame). Soft light is fine where it stays put.
- **The poster is frame 0.** Check `--t 0` in both formats: nothing important should be half hidden.
- **Leave calm space for the page.** Landscape: the top-left sky holds the logo, the welcome and the button.
  Portrait: the top quarter of the sky holds the words and the bottom eighth holds the button. A phone only shows
  the middle three quarters of the portrait film's width, a tablet shows all of it but less of the top and bottom.
- Brand colours lead: teal `#01595a`, sun gold, ivory. The vehicles and the sign carry the company name.
- `docs/scene/preview/` is scratch output and can be deleted.
