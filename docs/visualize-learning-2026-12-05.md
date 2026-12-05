# Connected learning across the engine anatomy workspace

## Basis and bounded adoption

Reviewed Engine Anatomy main at `8693008600d119566c5a6507dcec4b7beec4134c` against [Visualize v3.2.0](https://github.com/Aaryan1524/Visualize/tree/4df453c54ea48ecc51a9f219ad4f1ceae07bcfe4), particularly its [skill](https://github.com/Aaryan1524/Visualize/blob/4df453c54ea48ecc51a9f219ad4f1ceae07bcfe4/SKILL.md) and model-driven learner challenges. The update uses model-bound observations, staged inspection, named motion actions and optional predictions throughout the existing learning workspace. The implementation is original; no donor runtime, geometry, voice tooling or dependency was imported.

The existing plant equations, component identities, illustrated views, two-loop turboprop diagram and narrative remain the basis. The new assessment uses `observePlant` output. It does not infer success from a selected scenario or maintain a permanent success flag.

## Whole-scope continuation

The broader implementation preserves the existing three plants and 366 component/interface identities. It groups the learner’s journey into six areas and ties each stage to a declared part, source, lens, circuit, inspection and observation boundary. The [coverage map](./LEARNING-COVERAGE.md) is generated from the same metadata as the topic selector, so it records implemented routes rather than a separate proposed syllabus.

| Learner task | Baseline at `8693008` | Updated workspace |
|---|---|---|
| Find a major mechanism | 26 flat walkthroughs across the three architectures | 63 grouped walkthroughs and 361 named stages: air/heat/work, shafts/gears/supports, control/evidence, services/sequence, construction and aircraft |
| Explain energy conversion | Gas route and per-shaft bars | Dedicated energy and turbine-work routes; current heat/work readings; explicit distinction between shaft balance and whole-engine efficiency |
| Follow mechanical connections | Spool path plus component inspector | Named gearing, support, accessories and collective/pitch routes; same-state shaft readings and relevant inspection |
| Distinguish control from evidence | Experiment narrative and control diagram | Request/feedback/command/response and sensing routes; calculated T4 versus lagged downstream probe; torque versus speed explicitly separated |
| Trace services and boundaries | Fuel/oil/start routes with inferred lens selection | Explicit fuel, oil, breather, ignition and lifecycle routing; health/availability boundaries; shared battery/bus nodes retain the selected circuit |
| Inspect construction in context | 26 recipes selectable separately | Every authored recipe appears in Construction; named assembled/first/second positions remain beside the topic and selected component |
| Follow a connected part | Scene/diagram selection exits the walkthrough | Scene and lesson connection selection retain the topic and its source, expose the selected part’s source, and offer return to the original step |
| Observe without continuous motion | Pause and general inspection | Named 0.5 s steps use the actual plant runner and leave a static checkpoint; direct assembly positions need no animation |
| Follow start/shutdown | Running model pauses, but running numeric readouts remain visible | Stage-only explanation, no numerical time step, hidden running values, restored pause ownership including cross-architecture Back |
| Compare architectures | General comparison and concept selection | Same-topic and matching-part comparison, explicit fallback for absent parts/topics, fresh architecture-specific running baseline |
| Compare material/aircraft studies | Standalone studies and general navigation | All three material studies and six H175 mechanisms have contextual entry/return links with configuration differences shown before entry and at return |

The content adds no new compressor map, failure simulator, starter dynamics, oil-pressure model or flight dynamics. Existing inspection geometry and plant equations remain the source. The observer exposes its existing accessory extraction and shaft-loss terms separately so the new energy explanation does not label combined resistance as accessories alone.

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

`npm test` reports 163 passing tests with no failures or skips. The original prediction update includes 19 cases: all nine architecture/scenario combinations, evidence-based classification, an above-target speed observation, invalid observation rejection, changed-context invalidation, optional prediction, and exact direct/animated runner parity. The actual shipping event-handler fixture covers wrong-answer feedback, retry/focus, slider/case/reset invalidation, exact checkpoint pause, Resume, and both paths without answering. That fixture substitutes browser layout/rendering only; it does not copy the trial rules.

The broader coverage/API tests resolve every shipping stage, service circuit, source and authored recipe; verify actual accessory/loss accounting; and preserve matching parts across architecture stage-count differences. The 18 shipping navigation-handler tests exercise real architecture rebuilds, comparison/Back, sequence readout suppression, pause ownership, named inspection, and exact fixed-step plant advancement. Four study-navigation checks cover context round trips, preserved full material pages, renderer-failure return, onward links and embedded-view suppression. Independent review repeated the handler and study-navigation checks.

`npm run build` and `npm run check:release` check the static output, complete material studies with the added contextual return module, module versioning, local dependencies, duplicate IDs and documentation parity. Existing plant, geometry, inspection, walkthrough, navigation and H175 checks remain required.

Independent source review found and corrected an above-target explanation that referred to below-target speed, and ambiguous grading after Resume. The current implementation uses direction-neutral failure copy and separates the original forecast from later observations.

Rendered acceptance is still outstanding. The connected browser reported no originating browser context. The cloud browser could not reach this environment's loopback preview. No desktop/mobile screenshot, browser-console result or human-comprehension improvement is claimed for this update. Review desktop and 390 px layouts, native radio/keyboard selection, wrong-answer feedback, reset, input changes, and the motion-free checkpoint in a browser before release. This is a review-branch update; it does not include a main-branch merge or deployment. Review the broader topic → connected part → static step/inspection → architecture comparison → material/H175 return journey at desktop and 390 px widths as well.
