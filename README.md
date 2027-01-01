# Little Forest

A Chrome extension with a peaceful forest of cute animals that lives beside your PDFs and web pages.

## Install

1. Unzip `Little-Forest.zip`. Keep the `Little-Forest` folder somewhere safe, because Chrome reads it from there.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the `Little-Forest` folder.
5. Click the puzzle icon in the toolbar and pin **Little Forest**.

## Use

- **Open beside my PDF**: the whole forest opens in Chrome's side panel.
- **Walk along this page**: a row of animals walks along the bottom of the page. Press the round x to send them home.
- **Open in a full tab**: the forest fills a whole tab.
- Click the grass to leave berries. Click an animal to say hello.

To use "Walk along this page" on a PDF saved on your computer, open `chrome://extensions`, click **Details** on Little Forest and turn on **Allow access to file URLs**. The side panel does not need this.

## Files

| File | What it does |
| --- | --- |
| `manifest.json` | Tells Chrome the name, icons and permissions |
| `animals.js` | Draws every animal and plant |
| `forest.js` | Builds the forest and decides what each animal does |
| `forest.html`, `page.js` | The side panel and the full tab |
| `popup.html`, `popup.js` | The menu that opens from the toolbar icon |
| `strip.js` | The row of animals on a page |
| `style.css` | Colours and layout of the menu and panel |
| `icons/` | The fox icon |

## Privacy

It does not read your PDFs, and it sends nothing to the internet. It only saves your time and mood choices in Chrome.
