# MyStreamTV

A responsive, TV-friendly web-based IPTV player powered by the public [`iptv-org`](https://iptv-org.github.io/api) catalog. Built with a true-black and cyan interface for desktop browsers, tablets, phones, and smart TV remote / D-pad navigation.

**Live App:** [https://mystreamtv.vercel.app/](https://mystreamtv.vercel.app/)

![MyStreamTV Banner](public/og-image.jpg)

## Features

### Live TV & Playback
- **Live Global Channel Catalog**: Fetches and indexes live data from the community-maintained `iptv-org` JSON APIs, including channel metadata, streams, logos, categories, countries, and blocklist data.
- **HLS Playback (`hls.js`)**: Plays `.m3u8` live streams with native HTML5 playback fallback where supported.
- **Multi-Stream Switcher & Error Diagnostics**: Switch between available stream URLs and surface useful playback failure information.
- **Automatic Channel Fallback**: When enabled, tries alternate stream URLs first, then advances through the remaining channels in the active queue without looping back to channels that already failed. Manual Previous / Next controls retain their normal wraparound behavior.
- **Floating Picture-in-Picture (PiP) Mini Player**: Keep the current channel playing while browsing, return to the full player without reloading the stream, and use native browser PiP where supported.
- **Now Playing Indicators**: Channel cards show a playback-aware badge for the channel that is actually playing, rather than merely selected or focused.

### Browsing & Personalization
- **Home, Live TV & Favorites**: Browse the catalog, revisit saved channels, and keep favorites organized.
- **Recently Watched**: Quickly return to channels played recently.
- **Smart Channel Ranking**: Prioritizes useful signals such as English-language feeds and stream availability without restricting discovery to English-speaking countries.
- **Not Interested**: Dismiss channels from recommendations and manage dismissed channels from Settings.
- **Household Profiles**: Create and switch between separate local profiles, each with its own favorites, history, preferences, playlists, and dismissed channels.
- **Custom Playlists**: Add personal channel sources and manage their availability.
- **Favorites Resilience**: Favorites from disabled custom playlists remain accessible and playable from Favorites. Unresolvable saved entries can be identified and removed without clearing valid favorites.
- **Persistent Local Preferences**: Favorites, Recently Watched history, sidebar state, and preferences are saved locally in the browser. Household profiles are device-local and do not sync between devices.

### Interface & Accessibility
- **True Black & Matte Black UI**: High-contrast `#000000` / `#111111` surfaces with cyan accents (`#06B6D4` / `#22D3EE`).
- **Responsive Channel Cards**: Consistent logo sizing, image fallbacks, stable card layouts, and clamped channel names.
- **Branded Loading Experience**: Shared loading and buffering treatments with reduced-motion support.
- **Unified Toast Notifications**: Consistent success, info, warning, and error notifications with accessible announcements and manual dismissal.
- **10-Foot TV / D-Pad Navigation**: Keyboard-friendly spatial navigation and visible cyan focus rings across primary navigation, channel cards, and controls.

### Optional Network Proxy
- **Cloudflare Worker Proxy**: Route HLS (`.m3u8`) requests through your own Worker to help with CORS and mixed-content restrictions. See [Cloudflare Worker Proxy Setup](docs/cloudflare-worker-proxy.md).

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
- **Automated Tests**: Node.js built-in test runner via [`tsx`](https://github.com/privatenumber/tsx)
- **Continuous Integration**: GitHub Actions

## Getting Started

### Prerequisites

- Node.js 20+ or Bun

### Installation & Local Development

```bash
npm install
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

### Quality Checks

Run the same core checks locally before opening a pull request:

```bash
npm run lint
npm run test
npm run build
```

- `lint` runs the TypeScript compiler in no-emit mode.
- `test` runs the automated test files in `tests/*.test.ts`.
- `build` creates the production bundle.

GitHub Actions runs TypeScript checks, automated tests, and the production build for pull requests targeting `main` and pushes to `main`. CI installs dependencies with Bun using the committed lockfile.

### Production Preview

```bash
npm run preview
```

### Deployment (Vercel)

MyStreamTV is deployed on Vercel using Vite, `npm run build`, and the `dist` output directory.

To conserve deployment usage, Vercel is configured to skip Preview deployments and build Production from `main`. Pull requests are therefore verified by GitHub Actions rather than Vercel Preview URLs. After a reviewed PR is merged, verify the production deployment and test the live app.

The SEO metadata, favicons, `robots.txt`, and `sitemap.xml` are configured for [https://mystreamtv.vercel.app/](https://mystreamtv.vercel.app/).

## Project Status

### Completed

- [x] Responsive About view using the available content width.
- [x] Centered desktop search and country filter.
- [x] Branded loading and buffering experience.
- [x] Improved channel-card logo fallbacks and consistent sizing.
- [x] Playback-aware Now Playing indicators.
- [x] Sequential automatic fallback for unavailable channels.
- [x] Shared toast notification system.
- [x] Favorites resilience for disabled or removed custom playlists.
- [x] Automated test foundation and GitHub Actions CI.
- [x] Responsive Settings layout, mobile navigation, and tablet channel grid.
- [x] Closed captions support and player caption controls.
- [x] Lazy loading and performance improvements.
- [x] Smart channel ranking and Not Interested dismissal controls.
- [x] Household profiles with separate local preferences and channel data.

### Next Up

- [ ] Expand regression coverage for playback, fallback, favorites, playlists, profile switching, and recommendation filtering.
- [ ] Improve recommendation quality while keeping discovery country-neutral and avoiding overly aggressive language filtering.
- [ ] Continue usability and responsive-layout checks across desktop, mobile, and tablet.

## Development Workflow

- Build changes in focused feature or fix branches.
- Open a pull request for each meaningful phase.
- Keep TypeScript checks, automated tests, and the production build green in GitHub Actions before merging.
- Review each completed PR and address meaningful feedback.
- Merge only after checks are green and the changes have been reviewed and approved.
- Vercel Preview deployments are intentionally skipped; verify the production deployment after merging into `main`.

## Data & Disclaimer

MyStreamTV does not host, upload, or control video streams. Channel metadata, logos, and publicly available stream links are sourced from the community-maintained [`iptv-org`](https://github.com/iptv-org/api) public API. Stream availability, quality, and regional access depend on the respective broadcasters and source providers. Household profiles and preferences are stored locally in the browser and are not synced between devices.

## License

This project is licensed under the [MIT License](LICENSE).

---
