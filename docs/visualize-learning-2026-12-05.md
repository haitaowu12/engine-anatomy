# Model-bound prediction checkpoints

## Basis and bounded adoption

Reviewed Engine Anatomy main at `8693008600d119566c5a6507dcec4b7beec4134c` against [Visualize v3.2.0](https://github.com/Aaryan1524/Visualize/tree/4df453c54ea48ecc51a9f219ad4f1ceae07bcfe4), particularly its [skill](https://github.com/Aaryan1524/Visualize/blob/4df453c54ea48ecc51a9f219ad4f1ceae07bcfe4/SKILL.md) and model-driven learner challenges. This update uses that teaching pattern in the existing Experiment activity. The implementation is original; no donor runtime, geometry, voice tooling or dependency was imported.

The existing plant equations, component identities, illustrated views, two-loop turboprop diagram and narrative remain the basis. The new assessment uses `observePlant` output. It does not infer success from a selected scenario or maintain a permanent success flag.

## Same-trial comparison

The comparison task is: **in the limiting turboprop trial, decide whether normal propeller speed proves the torque request is met.**

| Affordance | Baseline | Updated source |
|---|---|---|
| Make a prediction | No prediction control | Optional native radio choices distinguish both targets, speed alone, and off-target speed |
| Inspect a decisive instant | Run, pause and read live traces | Run pauses at 30 s; a separate motion-free action computes the identical checkpoint |
| Compare evidence | Narrative and live speed/torque traces | Actual/target pairs and the active controller limit sit next to the prediction |
| Wrong answer | No assessment | “The observation differs from your prediction” with the model-derived outcome and causal explanation |
| Change the case or input | Existing experiment changes | Prior answer and assessment clear; no stale success remains |
| Continue beyond the checkpoint | Live model continues | Resume remains available; later values are labeled current observations and do not regrade the 30 s forecast |

At 30 s the existing synthetic limiting turboprop model produces approximately **99.994% normalized propeller speed**, **361.35 N·m** turbine-side torque against **568 N·m** requested, with **Fuel ceiling** active. The explanation connects these readings to the separate pitch governor: it can absorb the available torque at normal speed while the engine torque request remains unmet. The turbofan limiting trial instead reports **N2 target**, as computed by its controller. Neither limit label is guessed from the scenario name.

## Verification

`npm test` includes 19 added cases: all nine architecture/scenario combinations, evidence-based classification, an above-target speed observation, invalid observation rejection, changed-context invalidation, optional prediction, and exact direct/animated runner parity. The actual shipping event-handler fixture covers wrong-answer feedback, retry/focus, slider/case/reset invalidation, exact checkpoint pause, Resume, and both paths without answering. That fixture substitutes browser layout/rendering only; it does not copy the trial rules.

`npm run build` and `npm run check:release` check the static output, complete copied studies, module versioning, local dependencies, duplicate IDs and documentation parity. Existing plant, geometry, inspection, walkthrough, navigation and H175 checks remain required.

Independent source review found and corrected an above-target explanation that referred to below-target speed, and ambiguous grading after Resume. The current implementation uses direction-neutral failure copy and separates the original forecast from later observations.

Rendered acceptance is still outstanding. The connected browser reported no originating browser context. The cloud browser could not reach this environment's loopback preview. No desktop/mobile screenshot, browser-console result or human-comprehension improvement is claimed for this update. Review desktop and 390 px layouts, native radio/keyboard selection, wrong-answer feedback, reset, input changes, and the motion-free checkpoint in a browser before release. This change is not published.
