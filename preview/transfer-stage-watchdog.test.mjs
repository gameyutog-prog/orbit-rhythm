import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { performance } from 'node:perf_hooks';

const html = fs.readFileSync(process.env.SOURCE_HTML ?? new URL('./chart-video-transfer-rhyvia-v1300.html', import.meta.url), 'utf8');
const begin = html.indexOf('/*TRANSFER_STAGE_WATCHDOG_14200_BEGIN*/');
const end = html.indexOf('/*TRANSFER_STAGE_WATCHDOG_14200_END*/');
assert.ok(begin >= 0 && end > begin, 'watchdog helper is present in the converter source');
const block = html.slice(begin + '/*TRANSFER_STAGE_WATCHDOG_14200_BEGIN*/'.length, end);
const runStage = vm.runInNewContext(block + '\nawaitTransferStage14200', { performance, setInterval, clearInterval, setTimeout, clearTimeout });

test('successful acquisition resolves and records one timing sample', async () => {
  const metrics = {};
  assert.equal(await runStage(() => Promise.resolve('frame'), { stage: 'reader', timeoutMs: 100, metrics }), 'frame');
  assert.equal(metrics.frameAcquireWaitCount, 1);
  assert.equal(metrics.frameAcquireWaitTimeouts, 0);
  assert.ok(metrics.frameAcquireWaitMs >= 0);
});

test('pending acquisition reports elapsed wait with its stage', async () => {
  const ticks = [];
  assert.equal(await runStage(() => new Promise(resolve => setTimeout(() => resolve('frame'), 40)), {
    stage: 'reader', timeoutMs: 300, pollMs: 5, progressMs: 10,
    onProgress: (ms, stage) => ticks.push([ms, stage])
  }), 'frame');
  assert.ok(ticks.length > 0);
  assert.equal(ticks[0][1], 'reader');
});

test('stalled acquisition cancels, rejects, and records timeout', async () => {
  const metrics = {}; let cancelled = 0;
  await assert.rejects(runStage(() => new Promise(() => {}), {
    stage: 'reader', timeoutMs: 30, pollMs: 5, progressMs: 10, metrics, onTimeout: () => cancelled++
  }), error => error.code === 'FRAME_ACQUIRE_TIMEOUT' && error.stage === 'reader');
  assert.equal(cancelled, 1);
  assert.equal(metrics.frameAcquireWaitTimeouts, 1);
  assert.equal(metrics.frameAcquireWaitCount, 1);
});

test('user cancellation is distinct from timeout', async () => {
  let cancelled = false; const metrics = {};
  setTimeout(() => { cancelled = true; }, 15);
  await assert.rejects(runStage(() => new Promise(() => {}), {
    stage: 'reader', timeoutMs: 500, pollMs: 5, metrics, isCancelled: () => cancelled
  }), error => error.code === 'FRAME_ACQUIRE_CANCELLED');
  assert.equal(metrics.frameAcquireWaitCancels, 1);
  assert.equal(metrics.frameAcquireWaitTimeouts, 0);
});

test('reader errors remain errors', async () => {
  const metrics = {};
  await assert.rejects(runStage(() => Promise.reject(Object.assign(new Error('read failed'), { code: 'READ_FAILED' })), {
    stage: 'reader', timeoutMs: 100, metrics
  }), error => error.code === 'READ_FAILED');
  assert.equal(metrics.frameAcquireWaitCount, 1);
});

test('the live scan wraps reader and seek waits and exposes telemetry', () => {
  assert.ok(html.includes('awaitTransferStage14200(()=>reader13735.get'));
  assert.ok(html.includes('awaitTransferStage14200(()=>seek('));
  assert.ok(html.includes('cancelActiveSeek1403?.()'));
  assert.ok(html.includes('frameAcquireWaitTimeouts'));
  assert.ok(html.includes('映像取得待ち'));
});
