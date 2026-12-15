# Pregame Bugle story publishing

Every new article opens with a **Story navigation** landmark before the headline:

1. **League HQ** links to `../index.html#home` from a top-level story in `stories/`.
2. **Back to the Bugle** links to `./index.html`. Don’t depend on browser back history; direct and shared links must work.
3. **Share Story** shares only that story’s canonical public URL, with no fragment or tracking parameters. Use native sharing when available, fall back to copying that same URL, and announce successful copying with a status region. If the clipboard is unavailable, show a labeled selectable link. Canceling the native share menu should not copy anything.

For nested stories, adjust relative URL depth and verify both navigation destinations. Keep all three controls keyboard accessible, allow them to wrap within the page at narrow widths, and make the touch targets at least 44 px tall. [Round One: Wild Card](./round-one-wild-card-2026.html) is the reference implementation. Test direct article entry, both links, and sharing before publishing. Existing archived stories do not need a bulk backfill.
