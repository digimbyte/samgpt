# SamGPT project rules

- MATCH THE CONCEPT: the supplied reference image is the visual source of truth.
- Do not invent HUDs, scores, game mechanics, decorative panels, or alternate visual language.
- Preserve the supplied hero, sticker, and tail artwork; do not crop away visible art or replace it with approximations.
- Keep the sticker callout separate from the sticker head, with the reference tail anchored to the cat's mouth.

## Trail code index (formerly Graft)

- Use the global `trail` CLI from this repository for code navigation.
- Run `trail build` to refresh the local index after source changes; use `trail status` to inspect index freshness.
- Use `trail ask`, `trail grep`, `trail skeleton`, and `trail callers` to inspect indexed code.
- The installed CLI stores its regenerable index in `graft/`; keep that cache out of Git. Do not use `--deep` unless explicitly requested.
