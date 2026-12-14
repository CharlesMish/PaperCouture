# Changing light

The player can switch between the original scene paper and a second setting
under the picture. **Plum mist** puts the pavilion beside a lake, **Blue
hour** lights the lodge and the lanterns in First Tracks, **Golden hour**
looks out over the rooftops from the recital room, and **Lantern lane** sets
the rain doorway in an alley of paper lanterns and tiled eaves.

Each scene opens in Original unless the link ends in `?lighting=on`. The third
button starts or pauses movement, and is disabled in Original or when the
device requests reduced motion. The current scene stays still until the
player starts motion. Photograph includes the current frame. Lookbook keeps
the picture and the lighting choice. Motion remains a viewing preference.

## Layers

- The stage calls `installAtmosphere` for its own canvas and calls
  `expose` after drawing its normal layers. Scenes outside this set are
  unchanged, including comparison pages using the same pavilion.
- Each participating backdrop places its cached paper with `scenicPaper`.
  These paintings sit behind the doll and loose clothes. The recital curtain
  also wraps the existing narrow wall return, clipped to the same region in
  its foreground pass. Its hit mask and the imported cut files stay intact.
- The movement pass blits a copy of the current still, then adds seeded
  petals, flakes, raindrops or dust. It pauses off screen and in a hidden tab. It never
  changes an arrangement, creates Undo steps or calls the fold renderer.

With the built site served locally and the repository's browser dependencies
available, run `BASE_URL=http://127.0.0.1:4173 node studies/atmosphere/check-light.cjs`.
The check switches settings, checks motion and pause, emulates reduced motion
and a phone width, and samples the canvas again after returning to Original.
Set `ARTIFACT_DIR` to an existing folder to keep comparison screenshots.
