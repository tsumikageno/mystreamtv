# MyStreamTV

A responsive, TV-friendly web-based IPTV player powered by the public [`iptv-org`](https://iptv-org.github.io/api) catalog. Built with a true-black and cyan interface designed for desktop browsers, tablets, phones, and smart TV remote D-pad navigation.

**Live App:** [https://mystreamtv.vercel.app/](https://mystreamtv.vercel.app/)

![MyStreamTV Banner](public/og-image.jpg)

## Features

- **Live Global Channel Catalog**: Fetches and indexes live data directly in the browser from the public `iptv-org` JSON APIs (`channels`, `streams`, `logos`, `categories`, `countries`, and `blocklist`), excluding blocklisted and streamless channels.
- **HLS Playback (`hls.js`)**: Plays `.m3u8` live streams smoothly across modern browsers with native HTML5 fallback for Safari.
- **Floating Picture-in-Picture (PiP) Mini Player**: Exiting the full player keeps the current channel playing in a corner mini player while you browse for another channel. Supports returning seamlessly to full view without reloading the stream, plus native browser PiP pop-out when supported.
- **Multi-Stream Switcher & Error Diagnostics**: Switch between available stream URLs when a channel has multiple feeds, with clear diagnostics for offline, geo-blocked, CORS, or mixed-content streams.
- **Optional Cloudflare Worker Proxy**: Route HLS (`.m3u8`) requests through your own Worker to bypass CORS and mixed-content blocks (see [Cloudflare Worker Proxy Setup](docs/cloudflare-worker-proxy.md)).
- **True Black & Matte Black UI**: High-contrast `#000000` / `#111111` layout with cyan accents (`#06B6D4` / `#22D3EE`), pinned header and sidebar, and a collapsible sidebar featuring an independently scrollable category list.
- **10-Foot TV / D-Pad Navigation**: Crisp cyan focus rings with full spatial arrow-key navigation across cards, navigation, and categories.
- **Local Persistence**: Favorites, Recently Watched history, sidebar state, and preferences (default country filter, auto-play) are saved in `localStorage`.

## Keyboard & Remote Controls

| Key | Action |
| --- | --- |
| `Arrow Keys` | Navigate between channels, sidebar, and controls |
| `Enter` | Play focused channel or activate focused control |
| `Space` | Play / Pause (while player is open) |
| `ArrowUp` / `ArrowDown` or `PageUp` / `PageDown` | Switch to previous / next channel (while player is open) |
| `M` | Mute / Unmute |
| `P` | Toggle floating Picture-in-Picture mini player |
| `F` | Toggle fullscreen |
| `Escape` | Exit fullscreen, minimize player to PiP, or close drawer |

## Tech Stack

- **Framework**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4
- **Video Playback**: [`hls.js`](https://github.com/video-dev/hls.js/) + native HTML5 video fallback
- **Icons**: [`lucide-react`](https://lucide.dev/)
- **Data Source**: [`iptv-org/api`](https://github.com/iptv-org/api) (client-side fetch with in-memory caching)

## Getting Started

### Prerequisites

- Node.js 20+ (or Bun)

### Installation & Local Development

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:3000`.

### Production Build & Type Check

```bash
npm run lint
npm run build
npm run preview
```

### Deployment (Vercel)

MyStreamTV is a static Vite single-page app and deploys directly to Vercel:

1. Import this repository into Vercel.
2. Keep the default **Vite** preset (`npm run build`, output directory `dist`).
3. Deploy — all SEO metadata, favicons, `robots.txt`, and `sitemap.xml` are preconfigured for `https://mystreamtv.vercel.app/`.

## Data & Disclaimer

MyStreamTV does not host, upload, or control any video streams. All channel metadata, logos, and publicly available stream links are fetched directly from the community-maintained [`iptv-org`](https://github.com/iptv-org/api) public API. Stream availability, quality, and regional access depend entirely on their respective broadcasters.

## License

This project is licensed under the [MIT License](LICENSE).

---
