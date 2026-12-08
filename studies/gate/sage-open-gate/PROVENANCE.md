# Sage open gate: provenance

These two files are the unchanged exports of Diorama Lab's **Open garden gate**
preset. They are vendored here so the study does not depend on unmerged or
later lab work.

| | |
| --- | --- |
| Source repository | `CharlesMish/dioramalab` |
| Pull request | #1, "feat: add a cut-paper garden kit" (open, not merged when exported) |
| Reviewed head | `298c593f02fffd2cfe9db31158c020fa25db2e24` |
| Source file | `index.html`, git blob `39272c82decb90d29c46811d92ba4cb88cb4cda5` |
| Preset | `gate-open`: opening 1.45 m, clear height 2.15 m, leaf 0.62 m, post 0.11 m, 4 pickets, arch rise 0.16 m |
| Papers | timber Sage `#9aa58e`, edge Moss `#6d7a68`, iron Ink `#4e463c` |
| Print scale | 1:12 (the lab default): one SVG unit is one printed millimetre, 83.33 mm per metre |
| Shared registration | both layers: `viewBox="0 0 262 213.6667"`, `data-ground-y="207.6667"`, `data-craft-scale="12"` |
| Exported | 8 December 2026 |

## How they were exported

The lab page at that commit was opened at `#garden/gate` in a fresh Chromium
profile, with no kept recipe, so the preset loaded as authored. The lab's own
**Download background** and **Download foreground** buttons produced the files.
Its self-test reported 39 PASS / 0 FAIL, and its clearance check reported no
issues for this preset.

```text
c86c13e51988e0262cb5b59d3bd97f3510f13f65ac8b4297b5ae19a3796e0289  garden-gate-background.svg
cb46d0f1de040af546f7459fb16604efcf16237a6fffb0c65ce9d4f7f2ce08da  garden-gate-foreground.svg
```

`npm test` (via `scripts/check-gate.ts`) fails if either file changes from
these hashes.

## What the layers hold

- **Background**: the two posts with their edge strips, the lintel, the arched
  cap and keystone, the moss threshold strip between the posts, and six hinges.
- **Foreground**: the two open leaves (rails, stiles, four pickets and a brace
  each) and the latch.

## How the study uses them

Both layers are drawn with one transform, read from the files' own
registration. Nothing is nudged, redrawn or recoloured. The lab's 1.75 m figure
module is matched to the measured crown-to-sole height of the rendered Plum
doll. See the [study notes](../README.md#scale-and-ground-line) for that fit
and for the two documented rendering adaptations: paper grain and a stage
shadow.

The lab's preview silhouette was traced from the outfit's flat measures. It is
a reference, not proof of clearance: this study checks passage against the
actual painted doll card each time her outfit changes.
