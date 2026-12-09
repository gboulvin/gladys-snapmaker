// Scene actions, keyed like the manifest `scene_actions`. Scene TRIGGERS are
// fired by src/devices/printer.js. Never fire a scene event from here.

import { createLogger } from '@gladysassistant/integration-sdk';
import { createClient } from './snapmaker.js';
import { printer } from './devices/printer.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_status(gladys, { config }) {
    logger.info('Scene action refresh_status');
    const status = await printer.refresh(gladys, config);
    return {
      status: String(status.status ?? 'unknown').toLowerCase(),
      progress: Math.round(Number(status.progress ?? 0) * 100),
    };
  },
  async pause_print(gladys, { config }) {
    logger.info('Scene action pause_print');
    await createClient(config).command('pause');
    return { sent: true };
  },
  async resume_print(gladys, { config }) {
    logger.info('Scene action resume_print');
    await createClient(config).command('resume');
    return { sent: true };
  },
};
