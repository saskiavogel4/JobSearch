# Sable: knowledge

## The Stride look
- Calm and warm: off-white background (`--bg: #f7f6f2`), white cards, a sage accent (`--accent: #3f7d6b`), soft 14px corners, very light shadows.
- Type: Inter-style sans for text, a serif (`--font-display`) for big headings.
- One primary action per screen (`btn btn-primary`); everything else is ghost or secondary.
- Pills for tags and status; cards for groups; plenty of space.

## Tokens (in `src/styles.css`)
`--accent`, `--accent-ink`, `--accent-soft`, `--bg`, `--surface`, `--surface-2`, `--text`, `--muted`, `--border`, `--danger`, `--success`, `--warn-bg`, `--warn-text`, `--radius`, `--radius-sm`, `--pill`, `--shadow`, `--space`, `--font`, `--font-display`.

## Theme options users can pick (My Account)
- Accents: sage (default), ocean, plum, coral, ink, rose, amber, teal.
- Mode: light, dark, system. Text size: small, normal, large, extra large. Density: comfortable, compact. Corners: soft, sharp, round. Fonts: modern, classic, rounded, readable. High contrast. Reduce motion.
- They are `data-*` attributes on `<html>`. Every new style must look right under all of them, especially dark mode, high contrast and the ink accent.

## Rules
- Use tokens, not hex values, in components.
- Text contrast at least 4.5:1 on its background, in light and dark.
- Touch targets at least 40px on phones.
- Icons come from `src/components/Icon.jsx` (1.8 stroke, round caps).
- Charts follow the dataviz rules: one hue for magnitude, no dual axes, labels in text colors.
