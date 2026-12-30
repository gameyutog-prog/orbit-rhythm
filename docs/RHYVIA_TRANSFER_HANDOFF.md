# RHYVIA Transfer Studio — Dot / Codex shared handoff

Updated 2026-12-30 JST. Source of truth: `gameyutog-prog/orbit-rhythm` main, `preview/chart-video-transfer-rhyvia-v1300.html`.

## Current trial release
- Version 1.3.7.61; converter source commit `c9f9219b65f2b672d723237a5144c291e319b524`, blob `e906a93fe4f0d8f8c7b7b252b19e7effcfa67e1f`.
- Live development URL verified in Chrome: https://gameyutog-prog.github.io/orbit-rhythm/preview/chart-video-transfer-rhyvia-v1300.html?build=1723c61da92fdd91c73aae6597e2b445bd853d77
- Main game and password-protected stable converter remain unchanged. No save data or authentication changes.
- Checkpoint base 1.3.7.60 matched exact remote blob before integrating. 11/11 Node regression tests and MP4 150-frame metadata test passed again; two JS scripts passed syntax. Tests in `tests/video-transfer-13761.test.cjs` and `tests/video-transfer-13761-mp4.cjs`.
- Live Chrome: synthetic silent 432x300, 6 seconds, 60fps, max CPU parallel, fixed speed, CPU-priority continuous decode. OFF=16.1s, ON=25.0s. Each 360 frames, 25 candidates; candidate displayed time, x, w, type, duration, dx, dir, tailDir, selection matched exactly. No additional refinement was invoked, so this does not demonstrate faster batch work; do not claim improvement from it. Device-specific long clips and variable-speed A/B still pending. Dense refinement and cancellation/retry now tested below.
- Isolated synthetic browser harness at `tests/browser-test-13761.html` (test asset only; GitHub Pages route returned 404 when checked). Direct browser upload worked instead.

## Dense original silent recording follow-up
- Reproduce locally with `python tests/make-transfer-13761-dense-fixture.py` (Pillow + FFmpeg; generates original silent 8s MP4, not a game recording).
- Chrome, 432×300, 60 fps, max CPU parallel, fixed speed, CPU-priority continuous decoding. ON: canceled once at 7.1s; restart completed all 480 frames, 30 candidates (20 holds), additional exact continuous verification 205 frames across nine batches, zero batch fallback, 13.6s batch acquisition. Whole 74.7s, acquisition wait 32.5s, extra verification 38.4s.
- OFF fresh page: all 480 frames, 30 candidates, exact match of all displayed candidate basic fields (selection, time, location, width, type, duration, dx, directions). Whole 67.7s, acquisition wait 17.4s, extra verification 46.5s.
- Extra verification improved 8.1s (17.4%) in this single comparison. Total time was slower in ON due to larger initial acquisition wait; no total-speed win claim, run repeated controlled trials. Candidate recognition itself isn't ground truth (30 of a synthetic pattern with more source objects; visually review). No stable promotion.

## Shared workflow
1. Before editing or release, fetch latest main HEAD and target file blob. Do not assume a Library ZIP or local worktree is current. Branch independently for changes; use smallest diff against latest source. If remote changed, rebase/reconcile before integration, never overwrite concurrent code. Avoid simultaneous direct writes.
2. Codex / ChatGPT develops code and tests, prepares patch or branch and includes base commit SHA, changed files, run commands/results, unsolved tests. Dot integrates on latest source and performs GitHub Pages verification if the other environment lacks repository write access. Keep one publisher at a time.
3. Run Node tests, actual browser tests on original/supplied permitted material. For performance use repeated ON/OFF same source, settings and exact candidate comparison, log stage timings; do not declare mock-only or synthetic evidence a real-song result. Keep explicit fallback and cancel/retry.
4. Update only the intended development path with current blob SHA (optimistic concurrency); verify commit + deployed page title and version. Cache-bust with full commit SHA. Provide verified URLs. Keep public development and password-protected stable separate. Stable migration only when the user specifically directs it and suitable evidence exists. Do not modify main game, saves, auth, or CSP incidentally.
5. If GitHub access fails, save a checkpoint ZIP with HANDOFF and a minimal patch in Library, not 'published'. Report whether code, commit, deployment, and browser display actually succeeded. Dot can pick up the verified base and integrate; do not bypass permission restrictions.

## 2026-12-30 late update: combo inspection trial 1.3.7.65
- Public converter only: source commit 600dc51adb09c44cd045198928a7bd6a4e497e26, blob 818e94bd201d1038cb558b767c309c2c8e8eb7cc; live verified https://gameyutog-prog.github.io/orbit-rhythm/preview/chart-video-transfer-rhyvia-v1300.html?build=0d733a492cabdc662ae4233b542416a5e0ce27e7 . Password stable and main game unchanged.
- Based on current .64, not .61; retains variable parallel restoration and prior combo OCR. Added pre-analysis setup, confirmed ROI, position presets, frame seek, BPM/ticks per beat, threshold, confidence, gap, timing tolerance, auto/manual/off, conservative cumulative omission windows. Never changes chart candidates automatically.
- 19 numeric tests and both scripts syntax pass; `tests/video-transfer-13765-combo-settings.test.cjs`. Live original silent 6s 576x400 30fps: 165/180 observed (92%), 21 increase events, 10 detected taps, 11 omission warnings (synthetically intentional), warning click jumped to 0.733s, switching OFF preserved all 10 candidate fields; BPM120×2=4/s and ×4=8/s correctly displayed. Full scan 17.7s. Real source long/guide classification, variable adaptive OCR and CPU/GPU performance not verified; stable deployment not requested.
