# Clear glass

## Why

Feedback from 1.1.12 (Ideas card): "add a option for even more clear glass that resembles apple liquid glass at lowest opacity." iOS 26 has a Liquid Glass setting with a Clear look; this matches it. Today the most see-through glass is still fairly milky: Tint stops at 4, Blur at 2, and light mode adds a fixed +.38 white to every glass surface.

## Approaches

1. **Clear glass style (chosen).** A new setting that turns glass nearly transparent, with bright edges and refraction so its shape still reads, and a soft shadow behind text so it stays readable.
2. **Lower the slider floors** (Tint 0, Blur 0). Tiny change, but light mode would stay milky, and glass with no tint and no blur loses its edges and readability.

## Design

- **Setting:** a `clearGlass` switch, default off, in Customize > Glass under Liquid refraction, named "Clear" (the clock and search box already have a "Clear glass" style). Stored with the other glass settings and covered by the Glass group's reset.
- **Clear glass search style:** in dark mode it was cloudier than Standard (a 26% white gradient top and a 55% border). It is now see-through: no blur, almost no fill (Tint still adds some), a thin rim and a faint sheen, with Liquid refraction still bending the rim. Clearer than Standard in both modes.
- **Look when on** (an `html.clearglass` class, beside `liquid`/`solid`):
  - Tint: the Tint slider still works but is scaled far down, so its lowest values are essentially untinted. Light mode drops its +.38 white base.
  - Blur: none. Blur is what made glass look cloudy; with Clear on, the Blur slider has no effect on glass surfaces. Liquid refraction, if on, still bends the rim (its filter shifts pixels and doesn't blur them).
  - Pop-up cards over the page (tips, toasts, dialogs, the tour) keep their frosted glass, so the page doesn't show through their text.
  - Edges: brighter `--edge` and `--shine`, so the rim and top highlight carry the shape. Liquid refraction, if on, shows strongest here.
  - Text on glass surfaces (search box, widgets, buttons) gets a soft shadow for readability over busy wallpapers.
- **Precedence:** Reduce transparency wins over Clear glass. Clear works with or without Liquid refraction.
- **Summary line:** "Clear" (or "Clear · liquid") in the Glass group summary; included in the feedback/diagnostics glass line.
- **Glass Google:** follows it, through the `look` object it already reads (`clear: S.clearGlass`), with a `gt-clearglass` class (`gt-clear` is already taken by an element class). Not while Google's suggestions are open, and not when Widget tiles are off.

## Non-goals

- The editor panel, settings panel and command bar (`bar.js`) stay as they are: they hold dense controls or sit over arbitrary pages and need their opaque backgrounds.
- No change to the slider ranges.

## Anti-goals

- Text that can't be read over a bright or busy wallpaper.
- Glass whose edges disappear so surfaces stop looking like objects.

## Left to the builder

Exact scale factors, edge/shine opacities and shadow strength. Tune them against a bright light-mode wallpaper and a busy dark one; tests check the class, setting, summary, reset and Glass Google propagation.
