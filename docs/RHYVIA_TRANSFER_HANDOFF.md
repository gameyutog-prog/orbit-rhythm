# RHYVIA Transfer Studio — Dot / Codex shared handoff

Updated 2026-12-30 JST. Source of truth: `gameyutog-prog/orbit-rhythm` main, `preview/chart-video-transfer-rhyvia-v1300.html`.

## Current trial release
- Version 1.3.7.61; converter source commit `c9f9219b65f2b672d723237a5144c291e319b524`, blob `e906a93fe4f0d8f8c7b7b252b19e7effcfa67e1f`.
- Live development URL verified in Chrome: https://gameyutog-prog.github.io/orbit-rhythm/preview/chart-video-transfer-rhyvia-v1300.html?build=1723c61da92fdd91c73aae6597e2b445bd853d77
- Main game and password-protected stable converter remain unchanged. No save data or authentication changes.
- Checkpoint base 1.3.7.60 matched exact remote blob before integrating. 11/11 Node regression tests and MP4 150-frame metadata test passed again; two JS scripts passed syntax. Tests in `tests/video-transfer-13761.test.cjs` and `tests/video-transfer-13761-mp4.cjs`.
- Live Chrome: synthetic silent 432x300, 6 seconds, 60fps, max CPU parallel, fixed speed, CPU-priority continuous decode. OFF=16.1s, ON=25.0s. Each 360 frames, 25 candidates; candidate displayed time, x, w, type, duration, dx, dir, tailDir, selection matched exactly. No additional refinement was invoked, so this does not demonstrate faster batch work; do not claim improvement from it. Device-specific long clips, dense refinement, cancellation/retry, variable-speed A/B still pending.
- Isolated synthetic browser harness at `tests/browser-test-13761.html` (test asset only; GitHub Pages route returned 404 when checked). Direct browser upload worked instead.

## Shared workflow
1. Before editing or release, fetch latest main HEAD and target file blob. Do not assume a Library ZIP or local worktree is current. Branch independently for changes; use smallest diff against latest source. If remote changed, rebase/reconcile before integration, never overwrite concurrent code. Avoid simultaneous direct writes.
2. Codex / ChatGPT develops code and tests, prepares patch or branch and includes base commit SHA, changed files, run commands/results, unsolved tests. Dot integrates on latest source and performs GitHub Pages verification if the other environment lacks repository write access. Keep one publisher at a time.
3. Run Node tests, actual browser tests on original/supplied permitted material. For performance use repeated ON/OFF same source, settings and exact candidate comparison, log stage timings; do not declare mock-only or synthetic evidence a real-song result. Keep explicit fallback and cancel/retry.
4. Update only the intended development path with current blob SHA (optimistic concurrency); verify commit + deployed page title and version. Cache-bust with full commit SHA. Provide verified URLs. Keep public development and password-protected stable separate. Stable migration only when the user specifically directs it and suitable evidence exists. Do not modify main game, saves, auth, or CSP incidentally.
5. If GitHub access fails, save a checkpoint ZIP with HANDOFF and a minimal patch in Library, not 'published'. Report whether code, commit, deployment, and browser display actually succeeded. Dot can pick up the verified base and integrate; do not bypass permission restrictions.
