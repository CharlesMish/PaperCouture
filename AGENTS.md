# Paper Couture

Paper Couture is a scene-led paper-doll workshop: make clothes, dress and pose
dolls, arrange their surroundings, and photograph the result. Free folding stays
available through **Fold a piece**. Preserve the character of folded paper and
the player's freedom to arrange independent pieces.

## Work and verify

Use Node 24 and `npm ci`. Run `npm run typecheck`, `npm test` and `npm run build`
before handoff. For interaction changes, play the affected flow and run its
focused production-browser checks; `npm test` does not run those scripts.
Report actual checks and distinguish browser emulation from real-device and
physical-paper trials. Keep procedural paper art separate from fold geometry.

## Preserve intent

- Keep sheet material coordinates, front/back paper, rigid folds and reversible
  operations. The original dress has six steps; other designs have their own
  sequences. Do not substitute mesh morphs, unconstrained shape sliders or cloth
  simulation for paper construction, or rewrite the engine merely to tidy it.
- Preserve saved arrangements and old-board recovery. Refold should return the
  same piece to its arrangement. Doll carrying coexists with individual movement;
  overlapping scenery does not become clothing.
- Retain geometry checks and frozen references. Passing digital checks does not
  certify physical foldability or continuous collision-free motion.
- Keep the workshop local, with no backend or accounts. Historical publication
  permissions apply only to the work they describe.

## Read for the task

- Setup and source map: [README.md](README.md).
- Scenes, dressing, fit, Refold or studies: [doll workshop](docs/doll-workshop/README.md).
- Garments, paper art or fold geometry: [collection reference](docs/COLLECTION_REFERENCE.md)
  and the relevant design notes/checks. Coupled folds use `src/fold/collapse.ts`.
- Publication: [source-to-site contract](docs/doll-workshop/PUBLISH.md#publication-contract).

[HANDOFF.md](HANDOFF.md) indexes current references and dated history. Read the
history when investigating a past decision; it is not compulsory onboarding.
