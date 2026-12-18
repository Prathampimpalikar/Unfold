# UNFOLD art direction

The workspace contained no earlier brand assets, so the current system is a complete, swappable placeholder direction—not a claim about an earlier supplied identity.

## Tokens

- **Palette:** warm bone `#F2F0E8`, near-black ink `#181816`, acid lime `#DDF47A`, burnt orange `#F07145`, soft lavender `#C9BDF2`. Accessible text variants use muted `#686760` and dark burnt orange `#A93F26` on light backgrounds.
- **Type:** Instrument Serif for expressive editorial headlines; Manrope for UI and supporting copy. Both are self-hosted through `next/font`.
- **Texture:** restrained SVG grain over photography and a very light global overlay.
- **Motion:** slow hero zoom/parallax, short editorial reveals, one pinned horizontal timeline. All non-essential motion respects `prefers-reduced-motion`.

Edit `src/config/theme.config.ts` to replace the logo, palette tokens, photography and contact placeholders without touching components. Event facts and host name/bio live in `src/config/event.config.ts`.

## Placeholder photography

All current images are AI-generated placeholders and should be replaced before public launch.

| File | Use | Direction |
| --- | --- | --- |
| `hero-placeholder.jpg` | Full-bleed hero | 16:9 candid conversation; warm light; preserve quiet left third for type |
| `discover-placeholder.jpg` | Hour 1 | 4:5 inward-looking portrait; negative space; acid accent |
| `explore-placeholder.jpg` | Hour 2 | 4:3 hands-on collaboration; orange/lavender props |
| `connect-placeholder.jpg` | Hour 3 + collage | 3:2 genuine group laughter; no corporate name tags |
| `host-placeholder.jpg` | Compact host intro | Real host’s 4:5 editorial portrait; approachable, face unobstructed |

The `artDirection` string beside every image token in `theme.config.ts` carries the same handoff notes for the design/content team.
