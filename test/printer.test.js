import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';
import { createClient, readToken, SnapmakerError } from '../src/snapmaker.js';
import { printer, detectEvents, resetState, TRIGGERS } from '../src/devices/printer.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { WIDGETS } from '../src/widgets.js';
import { buildDiscoveredDevices } from '../src/devices/index.js';

process.env.DATA_DIR = await mkdtemp(path.join(tmpdir(), 'snapmaker-'));
const config = normalizeConfig({ host: '192.168.1.50' });

const reply = (status, body) => async () => new Response(JSON.stringify(body), { status });
const clientWith = (fetchImpl) => createClient(config, { fetchImpl });
const RUNNING = {
  status: 'RUNNING',
  progress: 0.456,
  nozzleTemperature1: 210.4,
  heatedBedTemperature: 60,
  remainingTime: 1200,
  fileName: 'benchy.gcode',
  isEnclosureDoorOpen: false,
  isFilamentOut: false,
};

test('normalizeConfig defaults, host cleanup and numeric coercion', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
  assert.equal(normalizeConfig({ host: ' http://10.0.0.2:8080/x ' }).host, '10.0.0.2');
  assert.equal(normalizeConfig({ poll_frequency: '60' }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 1 }).poll_frequency, 30);
});

test('every feature carries the NOT NULL fields and the external ids are namespaced', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  for (const f of device.features) {
    for (const k of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(f[k], undefined, `${f.external_id}.${k}`);
    }
  }
  assert.equal(device.external_id, printer.deviceExternalId(gladys));
});

test('connect stores the token, and the status call uses it', async () => {
  let seen;
  await clientWith(reply(200, { token: 'abc' })).connect();
  assert.equal(await readToken(), 'abc');
  const status = await clientWith(async (url) => {
    seen = String(url);
    return new Response(JSON.stringify(RUNNING));
  }).getStatus();
  assert.equal(status.status, 'RUNNING');
  assert.match(seen, /^http:\/\/192\.168\.1\.50:8080\/api\/v1\/status\?token=abc$/);
});

test('errors are bilingual SnapmakerErrors', async () => {
  await assert.rejects(clientWith(reply(401, {})).getStatus(), (e) => e.code === 'unauthorized');
  await assert.rejects(
    clientWith(async () => {
      throw new Error('boom');
    }).getStatus(),
    (e) => e instanceof SnapmakerError && e.code === 'unreachable' && !!e.messages.de,
  );
  await assert.rejects(createClient(normalizeConfig()).getStatus(), (e) => e.code === 'no_host');
});

test('refresh publishes the states and fires events on transitions', async () => {
  resetState();
  const gladys = createFakeGladys();
  let current = { ...RUNNING, status: 'IDLE', progress: 0 };
  const client = { getStatus: async () => current };
  await printer.refresh(gladys, config, client);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read fires nothing');
  current = RUNNING;
  await printer.refresh(gladys, config, client);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRIGGERS.PRINT_STARTED],
  );
  assert.equal(gladys.fake.sceneEvents[0].data.file_name, 'benchy.gcode');
  const byId = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id, s.state ?? s.text]),
  );
  assert.equal(byId[gladys.externalIds('machine', 'main').feature('progress')], 46);
  current = { ...RUNNING, status: 'COMPLETED', isFilamentOut: true };
  await printer.refresh(gladys, config, client);
  assert.deepEqual(
    gladys.fake.sceneEvents.slice(1).map((e) => e.key),
    [TRIGGERS.PRINT_FINISHED, TRIGGERS.FILAMENT_OUT],
  );
});

test('detectEvents: a stop is not a finish, paused then running is not a start', () => {
  assert.deepEqual(detectEvents({ status: 'RUNNING' }, { status: 'STOPPED' }), []);
  assert.deepEqual(detectEvents({ status: 'PAUSED' }, { status: 'RUNNING' }), []);
  assert.deepEqual(detectEvents(null, { status: 'RUNNING' }), []);
});

test('scene actions return only declared outputs', async () => {
  resetState();
  const gladys = createFakeGladys();
  const orig = globalThis.fetch;
  globalThis.fetch = async (url) =>
    new Response(JSON.stringify(String(url).includes('status') ? RUNNING : {}));
  try {
    assert.deepEqual(await SCENE_ACTIONS.refresh_status(gladys, { config }), {
      status: 'running',
      progress: 46,
    });
    assert.deepEqual(await SCENE_ACTIONS.pause_print(gladys, { config }), { sent: true });
    assert.deepEqual(await SCENE_ACTIONS.resume_print(gladys, { config }), { sent: true });
  } finally {
    globalThis.fetch = orig;
  }
});

test('the widget content is valid and references published features', async () => {
  resetState();
  const gladys = createFakeGladys();
  const widget = WIDGETS.machine_status;
  for (const status of [null, RUNNING, { ...RUNNING, isFilamentOut: true }]) {
    resetState();
    if (status) await printer.refresh(gladys, config, { getStatus: async () => status });
    const content = await widget.get(gladys, { config });
    assert.deepEqual(validateWidgetContent(content), []);
    const ids = new Set(
      buildDiscoveredDevices(gladys, config)[0].features.map((f) => f.external_id),
    );
    for (const c of content.components.filter((x) => x.device_feature)) {
      assert.ok(ids.has(c.device_feature));
    }
  }
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', config }));
});

test('the poll loop reports an unreachable machine as disconnected', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const gladys = createFakeGladys();
  const orig = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('down');
  };
  const stop = printer.startPush(gladys, config);
  await new Promise((r) => setImmediate(r));
  stop();
  globalThis.fetch = orig;
  assert.ok(gladys.fake.states.length === 0);
});
