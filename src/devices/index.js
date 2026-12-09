// Registry of the device blueprints (one machine for now). Each blueprint
// exposes: key, deviceExternalId, buildDevice, optionally startPush/actions.

import { printer } from './printer.js';

export const DEVICE_BLUEPRINTS = [printer];

export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}
