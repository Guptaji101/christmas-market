# How to reopen the Christmas Market website

This guide is for the person who runs the website next year. You don't need to know coding or install anything. You need a computer, a web browser and about one hour.

- **Website:** https://uc-christmas-market.onrender.com
- **Files:** https://github.com/Guptaji101/christmas-market

Nothing from 2026 was deleted. The countdown, date and place, Mystery Santa, activities, Stamp Rally and price menu are only hidden.

| Part | What it does | Access you need |
|---|---|---|
| 1 | Reopen the website with the new date | GitHub |
| 2 | Bring back the live Wish Tree (optional) | GitHub and Render |
| 3 | Close the website after the market | GitHub (and Render if you did Part 2) |

## Before you start: get access

Ask Aman (Instagram @aman_gupta621) to do this **before he leaves**:

1. **GitHub:** open the files page → **Settings** → **Collaborators** → **Add people**, and add your GitHub account. Accept the invitation that arrives by email.
2. **Render (only for Part 2):** Render's free plan can't add a second person. Either Aman does the Render steps himself, or he moves the workspace to a paid plan and invites you.

Never write a password in the website files. Everyone can read them.

## How to edit a file

1. Open the files page and click the file, for example `public` → `content.js`.
2. Click the **pencil** button (top right of the file).
3. Press **Ctrl + F** to find the text you need, and change it.
4. Click **Commit changes**, then **Commit changes** again.
5. Wait about one minute and reload the website.

**Golden rule:** change only the words between the quote marks. Keep every quote mark `'` `"`, comma `,` and bracket `{ }`. If your new text contains an apostrophe (like *Santa's*), type the curly one: `’`.

## Part 1: Reopen the website

Do the steps in this order. Visitors keep seeing the thank-you page until step 4.

### Step 1. Change the date and time

In `public/content.js`, near the top:

```js
eventStart: '2026-12-08T11:00:00+09:00',
eventEnd: '2026-12-08T15:00:00+09:00',
```

Change only the date and the time. For December 7, 2027, 11:00 to 15:00:

```js
eventStart: '2027-12-07T11:00:00+09:00',
eventEnd: '2027-12-07T15:00:00+09:00',
```

Leave `+09:00` as it is. It means Korea time.

### Step 2. Change the date in the texts

The website has four languages, so each text appears four times in `public/content.js`. Search for each of these and change **every** result:

| Language | Search for |
|---|---|
| English | `December 8` and `Dec 8` |
| Korean | `12월 8일` |
| Vietnamese | `08/12` |
| Nepali | `डिसेम्बर ८` |

Check the day of the week too: `Tuesday`, `(화)`, `Thứ Ba`, `मंगलबार`.

If they changed, also update:

- **Opening hours:** search `time: '` (four results; Nepali uses its own digits, `११:००`)
- **Place:** search `place:` and `address:`. If the address is new, also change it in `mapUrl` near the top.
- **Prices:** the `menu:` list near the top
- **Stamp Rally prize:** `stampPrize:` (it still says "Revealed soon!")

### Step 3. Change the page title

In `public/content.js`, search for `meta: {`. There are four results, one per language. Under each one, change `title` and `description`, because they still say "2026 · Thank you!". For example:

```js
title: "UC Christmas Market 2027",
description: "Christmas Market at Ulsan College on December 7, 2027. Come and join us!",
```

### Step 4. Show the market page again

In `public/index.html`:

1. Near the top, change `<html lang="en" class="market-over">` to `<html lang="en">`. **This is the switch that brings everything back.**
2. Just below it, change the four lines that contain "2026" (`<title>`, `description`, `og:title`, `og:description`). They are used when someone shares the link.
3. **If you are not doing Part 2**, hide the Wish Tree section, because its "Make a wish" button would only open the 2026 tree. Change `<section class="section wishtree" id="wish-tree">` to `<section class="section wishtree" id="wish-tree" style="display:none">`.

### Step 5. Check it on your phone

- The countdown is running and shows the right number of days.
- The date is right in all four languages (buttons at the top).
- Mystery Santa, the activities, the Stamp Rally and the price menu are visible.

## Part 2: Live Wish Tree (optional)

The free database lasts only **30 days**, so do this **1 to 2 weeks before the market**, not earlier. These steps follow Render's instructions from December 2026 but have not been rehearsed, so leave a few days to fix problems.

1. Sign in to https://dashboard.render.com.
2. If an old, expired **uc-wish-tree-db** is still in the list, delete it. First make sure nobody needs its wishes.
3. Open **Blueprints** → **uc-wish-tree** and click **Manual sync**. Render creates the missing database again.
4. Open **uc-wish-tree** → **Environment**. Change `ADMIN_PASSWORD` to a new password and save. Keep it private.
5. Open **uc-christmas-market** → **Redirects/Rewrites**. Change these two destinations, keep the action on **Rewrite**, and save:

   | Source | Destination |
   |---|---|
   | `/wish` | `https://uc-wish-tree.onrender.com/wish` |
   | `/tree` | `https://uc-wish-tree.onrender.com/tree` |

6. Test it: send a wish at `/wish`, see it at `/tree`, then delete it at `/admin`.

**If the Wish Tree shows an error:** open the new database, copy its **Internal Database URL**, paste it into `DATABASE_URL` under **uc-wish-tree** → **Environment**, and save.

**On the day:** open `/tree` on the big screen a few minutes early. The free server sleeps when nobody uses it and needs about one minute to wake up. The old QR code still works, because it opens `/wish`.

## Part 3: After the market

1. In `public/index.html`, change `<html lang="en">` back to `<html lang="en" class="market-over">`.
2. The thank-you page still talks about 2026. In `public/content.js`, search for `2026` (and `२०२६` for Nepali) and update the thank-you texts under `over: {` and `ctaText`. Leave the `year: 2026` in the photo list alone: it belongs to the 2026 photos.
3. If you did Part 2, open `/admin` and click **Export CSV** before the 30 days end. Then set `/wish` and `/tree` back to `/wish-tree.html` on Render. That page shows the 2026 wishes.

Adding a new year of photos to the gallery needs small code changes, so ask someone who knows a little web coding. The notes are in `public/content.js` above `GALLERY`.

## If something goes wrong

**The website looks broken after an edit.** Usually a quote mark or comma is missing. To go back:

1. On GitHub, open the file and click **History**.
2. Click the last version that worked and open the file as it was then.
3. Copy all of it, paste it over the current file, and commit.

**Your change doesn't appear.** Wait two minutes, then reload with **Ctrl + F5**.
