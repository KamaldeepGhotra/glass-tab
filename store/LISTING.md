# Chrome Web Store: how to release a Glass Tab update

Everything here follows the Developer Dashboard's left menu, top to bottom
(**Package › Store listing › Privacy › Distribution**). Each heading is the name of a box
in the dashboard, and the grey block under it is what goes in that box.

Dashboard: <https://chrome.google.com/webstore/devconsole>, then click **Glass Tab**.

---

## Release checklist (do this every update)

1. **Raise the version** in `extension/manifest.json` (for example `1.0.3` → `1.0.4`). The store
   rejects a package with the same version as the last one.
2. **Build the zip**, from the `glass-tab` folder:
   ```
   V=$(python3 -c "import json;print(json.load(open('extension/manifest.json'))['version'])") && rm -f store/glass-tab-*.zip && (cd extension && zip -qr -X "../store/glass-tab-$V.zip" . -x '.*') && echo "Built store/glass-tab-$V.zip"
   ```
3. Dashboard › **Package** › **Upload new package** › choose the new zip.
4. Only if something below changed: update **Store listing** and **Privacy**. Most updates
   need neither. You need **Privacy** only when a permission is added.
5. Click **Save draft**, then **Submit for review**. Leave **Publish automatically after it has passed review** ticked.
6. Updates are usually reviewed in 1–3 days. Once approved, users get them automatically within a few hours.

If the dashboard says it can't submit, click **Why can't I submit?** at the top. It lists the boxes that are empty.

**Current version:** 1.1.13, zip `store/glass-tab-1.1.13.zip`.
**New in 1.1.13:** Clear glass (Customize › Look › Glass › Clear): see-through glass with no blur, like
Apple's Clear Liquid Glass, on the new tab and Glass Google. The search box's Clear glass style is
see-through too. Glass Google shows the new tab's wallpaper when Google is in the other light or dark
mode. What's new card: "New: Clear glass". The Description gains a line about Clear glass. New
screenshot 3-customize.png (three-tab Customize, Glass open with Clear on): replace it under Store
listing › Screenshots.
**New in 1.1.12:** more natural snow in the Weather wallpaper. No What's new card, and the Description
stays the same.
**New in 1.1.11:** the Blur (was Clarity) and Tint sliders change all the glass: the clock, every search
box style and the Customize and Edit panels too. The glass clock is easier to read in fonts without an
outline, like Classic. No What's new card, and the Description stays the same.
**New in 1.1.10:** click to edit. Edit in the corner, or pressing and holding the clock, greeting,
search box or a widget, starts editing; clicking something then opens its settings beside it. The
search box can match the clock's glass style and color, or have its own (Customize › Look › Search
box). The Edit button can be hidden (Customize › More › Editing).
Update now shows on the new tab when Chrome has an update waiting, and Customize › More › Updates
checks for one. People first see it with the release after this one.
**New in 1.1.9:** Customize has three tabs (Look, Widgets, More), less used settings fold away, notes
are shorter, and each widget's setup sits under its own row. The glow at the top of the page can match
the wallpaper, be your own color per mode, or be off (Customize › Look › Wallpaper).
**Since the last listing update (1.1.6):** the search bar shows your recent tabs when it opens,
does things to the tab you're on (close, reopen, pin, mute, copy link, new tab) and has a short
tutorial (What's new, the setup tour, or type ?). Greeting options: the message (Good morning, Hello,
your own words and more), font and color. Fixed: the search bar shortcut did nothing on pages
that were still loading or showing a dialog, and on Chrome's own pages (there it now opens on a new tab).
A new look for the Weather wallpaper: a real-looking sky instead of drawn shapes, with soft
clouds (a few even on clear days), fine rain, snow falling at different depths, and an indigo
night sky with moonlight, stars sized to the screen and moonlit clouds.
Drop a photo on the new tab to make it the wallpaper. Weather: the Weather wallpaper turns to
night right at sunset, clear night hours show a moon, "mainly clear" reads Mostly clear, and
offline weather no longer lists hours that have passed.
**Description:** paste the whole block again (search bar, greeting options).
**Privacy:** paste the **tabs** and **sessions** justifications again (the search bar's tab actions).
No new permissions and no new install warning.
**Screenshots:** the five in `store/` were taken for 1.0.7 and are already uploaded; nothing to change.

---

## 1. Package

Click **Upload new package** and choose the zip. Nothing to type.

Leave **Verified CRX uploads** off.

---

## 2. Store listing

Title and Summary come from the package automatically.

### Description

```
Glass Tab turns every new tab into a calm, liquid-glass home screen.

A clock like your lock screen
• Clear glass, frosted glass or solid, in seven fonts and colors picked to match the wallpapers, or add colors of your own
• A greeting in your own words, font and color, and a daily quote, both optional

Wallpapers that move
• Curated wallpapers for light and dark mode: a lava lamp, drifting dunes, silk ribbons, northern lights, bokeh lights, a topographic map, moons in orbit, layered waves and soft glows, and you can change their colors
• A Weather wallpaper that shows the weather outside: sun, rain, snow or storms. Or a new wallpaper each day
• Or use a photo of your own. It stays on your computer
• A soft glow along the top that can match your wallpaper, be any color you like, or be off
• Gentle motion at 15, 30, 60 or 120 fps at the speed you like, or keep it still
• Follows your system's light or dark mode automatically

Widgets that fit your day
• Weather with the next 24 hours, a heads-up when rain is coming and place suggestions as you type, Calendar (Google, iCloud or Outlook), To-do, Notes, Countdowns, Focus timer with breaks, World clocks, Top sites and Recently closed tabs
• Keep your own sites in Pinned sites, and open calendar events with a click
• Widgets can sit on glass tiles or right on the wallpaper
• Glass the way you like it: frosted, liquid, see-through Clear like Apple's Clear Liquid Glass, or solid
• Pick a size for each one, then press and hold to move them around
• Click Edit, or press and hold, then click the clock, greeting, search box or wallpaper to change it right there
• Keep your to-do list in Glass Tab, or show your Todoist list
• Deleted something by mistake? Undo
• A short setup tour on your first new tab

Glass everywhere you search
• Press ⌘⇧K (Ctrl+Shift+K) on any site for a glass search bar that also finds your open tabs and top sites, and bookmarks and history if you like
• Jump back to a recent tab, or close, pin, mute or reopen one by typing it
• Quick math and unit conversion right in the bar, like 5 km in mi
• Optional: make Google search results glass to match
• Press / on a new tab to jump to search

Easy to set up
• Search your settings, reset any section, and back them up to a file
• Send an idea or a bug report right from Customize

Private by design
• No account, no ads, no tracking. Your settings and notes stay in Chrome.
```

### Category

**Make Chrome Yours › Functionality and UI**

### Language

**English**

### Graphic assets

| Box | File (in the `store` folder unless noted) |
| --- | --- |
| Store icon (128×128) | `extension/icons/icon128.png` |
| Global promo video | leave empty |
| Screenshots | `1-hero-dark.png`, `2-light.png`, `3-customize.png`, `4-lava.png`, `5-edit-layout.png` |
| Small promo tile (440×280) | `promo-440x280.png` |
| Marquee promo tile | leave empty |

### Additional fields

| Box | Value |
| --- | --- |
| Official URL | leave empty |
| Homepage URL | `https://github.com/KamaldeepGhotra/glass-tab` |
| Support URL | `https://github.com/KamaldeepGhotra/glass-tab/issues` |
| Mature content | off |

---

## 3. Privacy

### Single purpose description

```
Glass Tab replaces Chrome's new tab page with a customizable liquid-glass home screen: a clock, wallpapers and widgets (weather, calendar, to-do list, notes and more), plus a matching glass search bar and optional matching styling for Google search results.
```

### Permission justification boxes

The dashboard shows one box per permission, titled like **storage justification**. Paste the matching block into each. If a box isn't shown, skip it.

**storage justification**
```
Saves the user's settings, to-do list, notes and widget layout, and keeps short-lived copies of their weather, calendar and to-do data so the new tab opens instantly.
```

**topSites justification**
```
Shows the user's most visited sites in the Top sites widget on the new tab page.
```

**sessions justification**
```
Shows recently closed tabs in the Recently closed widget and reopens one when the user clicks it, or when they choose Reopen closed tab in the glass search bar.
```

**search justification**
```
Sends what the user types in the new tab search box to their default search engine.
```

**favicon justification**
```
Shows site icons next to the sites in the Top sites and Recently closed widgets.
```

**activeTab justification**
```
Adds the glass search bar to the tab the user is on, only when they press the keyboard shortcut or the toolbar button.
```

**scripting justification**
```
Inserts the glass search bar into the current tab when the user asks for it, and registers the optional glass Google styling after the user turns it on.
```

**tabs justification**
```
Lets the glass search bar find the user's open tabs by title, switch to one, and close, pin or mute the current tab when the user picks that, and notices Google search pages so it can offer the optional glass Google styling once.
```

**alarms justification**
```
Ends the Focus timer at the right time even when no new tab is open.
```

**notifications justification**
```
Tells the user when a Focus timer session or break has finished, and offers a 5-minute break.
```

**bookmarks justification** (optional permission)
```
Optional and only requested when the user turns on "Search bar finds bookmarks and history". Lets the glass search bar suggest the user's bookmarks that match what they type. Nothing is stored or sent anywhere.
```

**history justification** (optional permission)
```
Optional and only requested when the user turns on "Search bar finds bookmarks and history". Lets the glass search bar suggest pages the user visited that match what they type. Nothing is stored or sent anywhere.
```

**identity justification** (only if the dashboard shows this box)
```
Optional and only requested when the user chooses to sign in to Google Tasks or Microsoft To Do from the to-do widget's settings, or to Google Calendar or Outlook from the calendar widget's settings. Used to open Chrome's sign-in window for that service.
```

**Host permission justification** (one box for all sites)
```
api.open-meteo.com and geocoding-api.open-meteo.com: get the weather for the city the user typed or for their location.
api.bigdatacloud.net: turns the user's location into a town name for the weather widget, only when they choose "Use my location".
Optional, only requested when the user turns the feature on:
www.google.com: restyles Google search results when the user turns on glass Google search.
calendar.google.com, *.icloud.com, outlook.live.com and outlook.office365.com: read the iCal link of the calendar the user links. Only the service each link is on is requested.
api.todoist.com: read and update the tasks in the Todoist project the user picks for the to-do widget.
tasks.googleapis.com, graph.microsoft.com and login.microsoftonline.com: sign in to and read and update the Google Tasks or Microsoft To Do list the user picks for the to-do widget.
www.googleapis.com, graph.microsoft.com and login.microsoftonline.com: sign in to Google Calendar or Outlook and read the coming week's events for the calendar widget (read only), when the user signs in from the calendar settings.
```

### Are you using remote code?

**No, I am not using remote code**

### Data usage

Tick only these four. Leave every other box unticked.

| Box | Tick? | Why |
| --- | --- | --- |
| **Personally identifiable information** | **yes** | the email address a user may add to feedback so they can get a reply; sent only when they press Send |
| Health information | no | |
| Financial and payment information | no | |
| **Authentication information** | **yes** | the token for a to-do app the user connects, kept on their computer |
| Personal communications | no | |
| **Location** | **yes** | approximate location for weather, only with "Use my location" |
| **Web history** | **yes** | top sites and recently closed tabs, shown on the new tab only |
| User activity | no | |
| Website content | no | |

Then tick all three **I certify** boxes underneath.

### Privacy policy URL

```
https://kamaldeepghotra.github.io/glass-tab/privacy.html
```

---

## 4. Distribution

| Setting | Value |
| --- | --- |
| Visibility | Public |
| Regions | All regions |
| Pricing | Free |
