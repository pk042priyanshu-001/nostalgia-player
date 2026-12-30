# Bhakti Center · Devotional Player

A calm, full-screen music player for devotional songs. It plays a YouTube
playlist in the background (audio only) over a starry, slowly breathing
artwork of Lord Shiva.

![Preview](public/og-image.jpg)

## Features

- **Full playback controls:** play/pause, next/previous, a seek bar with the buffered amount shown, and volume/mute
- **Shuffle and repeat** (off → whole playlist → one song)
- **Queue drawer** with every song's title and artwork, plus search. Tap any song to play it.
- **Sleep timer** (15 min to 1½ h, or "end of this song"). The music fades out gently before stopping.
- **Picks up where you left off:** the song, the position in it, your volume, shuffle and repeat are remembered.
- **Share a song:** copies a link (or opens the share sheet on phones) that opens straight to that song.
- **Keyboard shortcuts:** press `?` to see them all.
- **Handles problems on its own:** songs that can't be embedded are skipped, network failures show a "Try again" screen, and it retries automatically when you come back online.
- **Wallpapers:** choose from the original artwork or 11 public-domain paintings of Shiva, Krishna, Ram, Hanuman, Ganesh, Lakshmi, Saraswati, Durga and Murugan (press `W`). Your choice is remembered, and wallpapers crossfade when you switch.
- **Nice touches:** a spinning vinyl with the song's artwork, a soft glow behind it, an animated equalizer, twinkling stars, and the song name in the browser tab
- **Works on phones:** layout adapts to phones (including notches), there's a home-screen icon and web app manifest, and all motion turns off for people who prefer reduced motion.

## Getting started

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
npm install      # once, to download dependencies
npm run dev      # start a local server with live reload → http://localhost:5173
```

### Other commands

| Command           | What it does                                       |
| ----------------- | -------------------------------------------------- |
| `npm run build`   | Creates the production site in `dist/`             |
| `npm run preview` | Serves the built `dist/` folder locally to test it |
| `npm run lint`    | Checks the code for mistakes                       |
| `npm test`        | Runs the unit tests                                |
| `npm run check`   | Lint + test + build, all in one                    |

## Using a different playlist

1. Copy `.env.example` to `.env.local`.
2. Replace the id with your playlist's id (the part after `list=` in its URL).
3. Restart `npm run dev`.

The playlist must be **public** or **unlisted**. Songs whose owners have
disabled embedding are skipped automatically.

## Deploying

The site is hosted on **Netlify**, which is linked to this GitHub repo:

- Every push to `main` makes Netlify rebuild and publish the site automatically.
- Every pull request gets its own **deploy preview** link, so you can try changes before merging.
- Build settings (command, output folder, Node version, caching headers) live in `netlify.toml`.

Separately, GitHub runs `.github/workflows/ci.yml` (lint + tests + build) on
every push and pull request, so you'll see a ✅ or ❌ next to each commit.

The build uses relative paths, so `dist/` would also work on any other static
host (GitHub Pages, Vercel, Cloudflare Pages…).

**Tip:** link previews on WhatsApp and similar apps work best with an absolute
image URL. Change the `og:image` line in `index.html` to the full URL, e.g.
`https://<your-site>.netlify.app/og-image.jpg`.

## How it works

```
src/
├── App.jsx                   Page layout, keyboard shortcuts, sharing
├── config.js                 Playlist id and other settings
├── player/PlayerController.js  The brain: talks to YouTube, queue, shuffle,
│                               repeat, sleep timer, saving progress
├── hooks/                    Small React helpers (player state, toasts, …)
├── components/               UI pieces (player card, queue, menus, …)
└── lib/                      Plain helper functions (+ their tests)
```

- A hidden YouTube player (the official [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference))
  provides the audio. We read the playlist's song list from it once, then
  play songs one at a time, so we fully control shuffle, repeat and skipping.
- `PlayerController` is a plain JavaScript class, not a React component.
  YouTube calls it directly, and React re-renders whenever its state changes
  (via `useSyncExternalStore`).
- Song titles for the queue come from YouTube's public oEmbed endpoint (no API
  key) and are cached in `localStorage`.

## Known limitations

- **Phones and background play:** mobile browsers usually pause YouTube when
  the screen locks or you switch apps. This is a YouTube/browser rule that a
  web page can't override.
- **Volume on iPhone:** iOS doesn't let web pages change the volume, so the
  slider is hidden on touch devices. Use the hardware buttons.
- **VPNs:** on a VPN (for example Cloudflare WARP), YouTube often shows its
  "confirm you're not a bot" check and refuses to play embedded videos. The
  player then asks you to turn the VPN off and try again.
- The equalizer animation is decorative. YouTube doesn't give web pages access
  to the audio data.

## Adding a wallpaper

1. Put `<name>.webp` (about 1400px tall) and `<name>-thumb.webp` (about 240×320)
   in `src/assets/wallpapers/`.
2. Add an entry for it in `src/wallpapers.js`.
3. Only use images you own, or that are public domain or openly licensed.
   Something being on Google doesn't make it free to use.

## Credits

Music streams from YouTube; all songs belong to their respective artists.

The wallpaper paintings are in the **public domain** and come from
[Wikimedia Commons](https://commons.wikimedia.org). Most are by Raja Ravi Varma
(1848–1906) and his Ravi Varma Press. The Radha & Krishna print is a Calcutta
lithograph from about 1895 in the British Museum's collection. Each painting's
source link is shown in the wallpaper picker and listed in `src/wallpapers.js`.
They were cropped to remove paper margins and resized for the web.
