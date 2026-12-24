# Glass Tab

A calm, liquid-glass new tab page for Chrome.

- `extension/` is the new tab page: wallpapers, glass search bar, clock and widgets.
- `theme/` and `theme-light/` are separate Chrome themes (dark and light) that match the toolbar to the page. Chrome requires themes to be their own extensions; install the one for your mode.

## Load it in Chrome

1. Open `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and pick the `extension` folder.
3. Click **Load unpacked** again and pick the `theme` folder (dark mode) or `theme-light` (light mode).
4. Open a new tab. Use the button in the bottom-right corner to customize.

## Glass search bar

Press **⌘⇧K** (Mac) or **Ctrl+Shift+K** (Windows/Linux) on any website, or click the Glass Tab toolbar icon, to open the glass bar. Type to search, enter a URL, jump to an open tab or a top site, do quick math (`24*7`) or convert units (`5 km in mi`); Enter copies the answer. Before you type it lists your recent tabs, so the shortcut and then Enter goes back to the last one. Type `close tab`, `reopen closed tab`, `new tab`, `pin tab`, `mute tab` or `copy link` to do that, and `?` for everything it can do. Bookmarks and history are found too if you turn that on under Customize › Chrome and Google (an optional permission Chrome asks for then). Arrow keys move, Enter opens, Esc closes. It uses your glass settings from the new tab page.

## Layout

Turn widgets on and pick their size under **Widgets** in settings. To move them, click **Edit** in the corner or press and hold any widget, drag it, then click **Done**. Edit mode also shows each widget's sizes and a × to remove it.

While editing, click the clock, greeting, search box, wallpaper, or a To-do, Calendar or Weather widget to change its settings right there. The search box can match the clock's glass style and color.

Widgets: weather, to-do, focus timer, top sites, pinned sites, recent tabs, quote, notes, countdown, calendar and world clocks. Each offers only the sizes where it shows something different.

Change the shortcut at `chrome://extensions/shortcuts`. Plain ⌘K is possible there too, but it would override ⌘K search on sites like GitHub, Slack and Notion.

The bar is only added to a page when you press the shortcut, so the extension never needs access to every site. Chrome doesn't allow it on `chrome://` pages or the Web Store. On the new tab page, the shortcut opens the same glass bar.

## Reloading

After editing files, click the reload icon on the Glass Tab card in `chrome://extensions`, then open a new tab.

## Notes

- Light, dark or auto appearance is in settings. Each mode has its own curated wallpapers and clock colors.
- The toolbar colors in `theme/manifest.json` and `theme-light/manifest.json` (`toolbar`) must match `--bar` in `extension/newtab.css` for that mode, or a line shows where they meet. Light mode uses white, which also matches Chrome's default light toolbar. This is for the Glow at the top setting's **Glass Tab theme** choice; it can also match Chrome's own toolbar, match the wallpaper, use a color you pick, or be off.
- Settings and to-dos sync through Chrome sync. A local copy in `localStorage` lets the page draw with the right wallpaper before sync storage answers (see `boot.js`).
- Weather comes from Open-Meteo (free, no key) using the city you type, or your coordinates if you choose "Use my location" (Chrome's normal location prompt appears only then; no manifest permission).
- The focus timer is shared by all tabs and finishes in the background worker, which shows a notification.
- The calendar widget reads Google Calendar, iCloud or Outlook through the calendar's iCal link (Google's "Secret address in iCal format", an iCloud public calendar link, or an Outlook published calendar's ICS link). No sign-in is needed. The link stays in local storage on this computer and isn't synced. Chrome asks for access only to the service each link is on, when it's saved. Google Calendar and Outlook can instead be signed in to (read only), which shows every calendar on the account; this reuses the to-do sync sign-in, see `docs/todo-sync.md`. iCloud has no sign-in for apps, so it needs links.
- **Glass Google search results** is opt-in (Customize › More › Google). Turning it on asks for access to google.com and registers `google.js` and `google.css` for search pages; turning it off removes both. It follows Google's own light or dark mode, showing the new tab's wallpaper in that mode (or that mode's own pick if the wallpaper doesn't come in both), and only runs on google.com. Google's class names change occasionally, so check these styles after big Google redesigns.
- Nothing opens on install: the first new tab shows a short tour instead, which can be skipped.
- Clock fonts are system fonts, so nothing is downloaded. Some look best on macOS.

## Tests

```
node tests/run.mjs
```

Each test file starts Google Chrome headless (no window) with a throwaway profile (never your own), loads `extension/` unpacked and drives it over the DevTools Protocol. Run with `HEADED=1` to watch it in a real window. Needs Node 22 or later. Set `CHROME` to use another Chrome binary. Run one file with `node tests/sync.test.mjs`. GitHub runs them all on every push.

## License

Copyright © 2026 Kam Ghotra. All rights reserved. The code is shared so people can see how Glass Tab works; it may not be copied, changed or republished without permission.
