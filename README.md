# UC Christmas Market website

The website for the UC Foreign Students' Christmas Market at Ulsan College
(Tuesday, December 8, 11:00–15:00, 2nd-floor Auditorium).

**Live website:** https://uc-christmas-market.onrender.com

Website by **Aman Gupta** · Instagram [@aman_gupta621](https://www.instagram.com/aman_gupta621/).

## What it does

- Four languages: English, 한국어, Tiếng Việt, नेपाली (buttons at the top).
  It picks the visitor's phone language automatically and remembers their choice.
  A link can open a language directly: `?lang=ko`, `?lang=en`, `?lang=vi`, `?lang=ne`.
- Live countdown to the market, then "open now" and "thank you" messages.
- Mystery Santa section, activities (including photo printing) and the price menu.
- Stamp Rally: how it works, the 7 stamp tables, the prize, and a tap-to-try preview card.
- "Add to calendar", "Get directions" (Naver Map) and "Share" buttons.
- Works on phones first; respects "reduce motion" settings.

## Update the price menu or the Stamp Rally prize

Open `public/content.js`:
- `menu`: add one line per item. While the list is empty, the site shows "Coming soon".
- `stampPrize`: change the prize text in all four languages (it says "Revealed soon!" for now).
- `stampsNeeded`: how many stamps are needed for the draw (5).

Save, commit and push: Render updates the live site by itself in about a minute.

## Run it on your computer

Open `public/index.html` in a browser. No install or build is needed.

## Publish on Render (free)

1. On https://dashboard.render.com choose **New → Static Site**.
2. Connect this GitHub repository.
3. Settings: **Build Command** leave empty (or `echo ok`), **Publish Directory** `public`.
4. Click **Create Static Site**. The link looks like `https://uc-christmas-market.onrender.com`.

Static sites on Render stay awake, so the link opens instantly every time.
