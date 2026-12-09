// -----------------------------------------------------------------------------
// Device type: SNAPMAKER MACHINE (one machine per integration).
//
// Read-only sensors refreshed by a local poll loop (`startPush`, at the
// `poll_frequency` the user chose) so the scene events (print started /
// finished, filament out) are detected as soon as the status changes.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';
import { createClient, SnapmakerError, ERRORS } from '../snapmaker.js';

const logger = createLogger({ name: 'printer' });

export const DEVICE_TYPE = 'machine';
// One machine per integration: a fixed id, stable across IP changes.
const PLATFORM_DEVICE_ID = 'main';

export const FEATURE = {
  STATUS: 'status',
  PROGRESS: 'progress',
  NOZZLE: 'nozzle-temperature',
  BED: 'bed-temperature',
  REMAINING: 'remaining-time',
  FILE: 'file-name',
  DOOR: 'enclosure-door',
};

export const TRIGGERS = {
  PRINT_STARTED: 'print_started',
  PRINT_FINISHED: 'print_finished',
  FILAMENT_OUT: 'filament_out',
};

const RUNNING = 'RUNNING';
const PAUSED = 'PAUSED';
const DONE = ['COMPLETED', 'IDLE'];

// Last status read, for the widget and the transition detection.
let lastStatus = null;
export const getLastStatus = () => lastStatus;
export const resetState = () => {
  lastStatus = null;
};

const num = (value) => (Number.isFinite(Number(value)) && value !== null ? Number(value) : null);
const statusName = (status) => String(status?.status ?? 'UNKNOWN').toUpperCase();

/**
 * Scene events between two status reads: a print started, a print finished
 * (it was running or paused and is now done: a stop is not a success), the
 * filament ran out.
 */
export function detectEvents(previous, next) {
  if (!previous) return [];
  const events = [];
  const before = statusName(previous);
  const now = statusName(next);
  if (before !== RUNNING && before !== PAUSED && now === RUNNING) {
    events.push(TRIGGERS.PRINT_STARTED);
  }
  if ((before === RUNNING || before === PAUSED) && DONE.includes(now)) {
    events.push(TRIGGERS.PRINT_FINISHED);
  }
  if (!previous.isFilamentOut && next.isFilamentOut) {
    events.push(TRIGGERS.FILAMENT_OUT);
  }
  return events;
}

const sensor = (ids, key, name, category, type, extra) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  min: 0,
  max: 0,
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

export const printer = {
  key: DEVICE_TYPE,

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const { SENSOR, TEXT, DURATION } = DEVICE_FEATURE_TYPES;
    const C = DEVICE_FEATURE_CATEGORIES;
    return {
      name: 'Snapmaker',
      external_id: ids.device,
      // Read by our own loop, not by the Gladys poll.
      should_poll: false,
      features: [
        sensor(ids, FEATURE.STATUS, 'Status', C.TEXT, TEXT.TEXT),
        sensor(ids, FEATURE.PROGRESS, 'Print progress', C.LEVEL_SENSOR, SENSOR.INTEGER, {
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          max: 100,
        }),
        sensor(ids, FEATURE.NOZZLE, 'Nozzle temperature', C.TEMPERATURE_SENSOR, SENSOR.DECIMAL, {
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          max: 350,
        }),
        sensor(ids, FEATURE.BED, 'Heated bed temperature', C.TEMPERATURE_SENSOR, SENSOR.DECIMAL, {
          unit: DEVICE_FEATURE_UNITS.CELSIUS,
          max: 150,
        }),
        sensor(ids, FEATURE.REMAINING, 'Remaining time', C.DURATION, DURATION.INTEGER, {
          unit: DEVICE_FEATURE_UNITS.SECONDS,
          max: 8640000,
        }),
        sensor(ids, FEATURE.FILE, 'File', C.TEXT, TEXT.TEXT, { keep_history: false }),
        sensor(ids, FEATURE.DOOR, 'Enclosure door open', C.OPENING_SENSOR, SENSOR.BINARY, {
          max: 1,
        }),
      ],
    };
  },

  /**
   * Read the machine once, publish the states and fire the scene events.
   * Resolves the status read; throws a SnapmakerError when unreachable.
   */
  async refresh(gladys, config, client = createClient(config)) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const status = await client.getStatus();
    const states = [
      [FEATURE.STATUS, statusName(status).toLowerCase()],
      [FEATURE.PROGRESS, num(status.progress) === null ? null : Math.round(status.progress * 100)],
      [FEATURE.NOZZLE, num(status.nozzleTemperature1)],
      [FEATURE.BED, num(status.heatedBedTemperature)],
      [FEATURE.REMAINING, num(status.remainingTime)],
      [FEATURE.FILE, status.fileName ? String(status.fileName).slice(0, 255) : null],
      [
        FEATURE.DOOR,
        typeof status.isEnclosureDoorOpen === 'boolean' ? +status.isEnclosureDoorOpen : null,
      ],
    ]
      .filter(([, state]) => state !== null)
      .map(([key, state]) =>
        // Text features carry a `text`, numeric ones a `state`.
        typeof state === 'string'
          ? { device_feature_external_id: ids.feature(key), text: state }
          : { device_feature_external_id: ids.feature(key), state },
      );
    await gladys.publishStates(states);

    const events = detectEvents(lastStatus, status);
    lastStatus = status;
    for (const key of events) {
      await gladys.publishSceneEvent(key, {
        device: ids.device,
        file_name: status.fileName ? String(status.fileName) : '',
      });
    }
    return status;
  },

  /** Poll loop, started on connection. Returns its cleanup function. */
  startPush(gladys, config) {
    let stopped = false;
    const tick = async () => {
      if (stopped || !config.host) return;
      try {
        await printer.refresh(gladys, config);
        await gladys.setConnectionStatus(true);
      } catch (err) {
        const messages = err instanceof SnapmakerError ? err.messages : ERRORS.UNREACHABLE;
        logger.warn(`Status read failed: ${err.message}`);
        await gladys.setConnectionStatus(false, messages).catch(() => {});
      }
    };
    tick();
    const interval = setInterval(tick, config.poll_frequency * 1000);
    return () => {
      stopped = true;
      clearInterval(interval);
    };
  },

  actions: {
    async connect(gladys, { config }) {
      await createClient(config).connect();
      return {
        en: 'Request sent: accept the connection on the machine touchscreen.',
        fr: "Demande envoyée : acceptez la connexion sur l'écran tactile de la machine.",
        de: 'Anfrage gesendet: Bestätigen Sie die Verbindung auf dem Touchscreen der Maschine.',
        es: 'Solicitud enviada: acepte la conexión en la pantalla táctil de la máquina.',
      };
    },
    async test(gladys, { config }) {
      const status = await printer.refresh(gladys, config);
      const state = statusName(status).toLowerCase();
      return {
        en: `Machine reachable, status: ${state}.`,
        fr: `Machine joignable, état : ${state}.`,
        de: `Maschine erreichbar, Status: ${state}.`,
        es: `Máquina accesible, estado: ${state}.`,
      };
    },
  },
};
