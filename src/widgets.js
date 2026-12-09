// Dashboard widget: live machine status. Device-bound tiles follow the
// published states; the computed rows come from the last status read.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { printer, getLastStatus, FEATURE } from './devices/printer.js';

const logger = createLogger({ name: 'widgets' });

export const MACHINE_STATUS_WIDGET = 'machine_status';
const ACTIONS = { REFRESH: 'refresh' };

const STATE_LABELS = {
  RUNNING: { en: 'Printing', fr: 'Impression', de: 'Druckt', es: 'Imprimiendo', c: 'success' },
  PAUSED: { en: 'Paused', fr: 'En pause', de: 'Pausiert', es: 'En pausa', c: 'warning' },
  IDLE: { en: 'Idle', fr: 'Au repos', de: 'Bereit', es: 'En reposo', c: 'neutral' },
  COMPLETED: { en: 'Done', fr: 'Terminé', de: 'Fertig', es: 'Terminado', c: 'success' },
  STOPPED: { en: 'Stopped', fr: 'Arrêté', de: 'Gestoppt', es: 'Detenido', c: 'danger' },
};
const UNKNOWN = { en: 'Unknown', fr: 'Inconnu', de: 'Unbekannt', es: 'Desconocido', c: 'neutral' };

export const WIDGETS = {
  [MACHINE_STATUS_WIDGET]: {
    async get(gladys) {
      logger.debug('onWidgetGet <- machine_status');
      const ids = gladys.externalIds('machine', 'main');
      const status = getLastStatus();
      const state = (status && STATE_LABELS[String(status.status).toUpperCase()]) || UNKNOWN;
      const { c: color, ...label } = state;
      const items = [
        {
          label: { en: 'State', fr: 'État', de: 'Status', es: 'Estado' },
          icon: 'printer',
          value: label,
          color,
        },
      ];
      if (status?.fileName) {
        items.push({
          label: { en: 'File', fr: 'Fichier', de: 'Datei', es: 'Archivo' },
          icon: 'file',
          value: String(status.fileName).slice(0, 40),
          color: WIDGET_COLORS.NEUTRAL,
        });
      }
      if (status?.isFilamentOut) {
        items.push({
          label: { en: 'Filament', fr: 'Filament', de: 'Filament', es: 'Filamento' },
          icon: 'alert-triangle',
          value: { en: 'Out', fr: 'Épuisé', de: 'Leer', es: 'Agotado' },
          color: WIDGET_COLORS.DANGER,
        });
      }
      return {
        ttl_seconds: 60,
        components: [
          {
            type: 'value',
            label: { en: 'Progress', fr: 'Progression', de: 'Fortschritt', es: 'Progreso' },
            icon: 'percent',
            device_feature: ids.feature(FEATURE.PROGRESS),
          },
          {
            type: 'value',
            label: { en: 'Nozzle', fr: 'Buse', de: 'Düse', es: 'Boquilla' },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.NOZZLE),
          },
          {
            type: 'value',
            label: { en: 'Bed', fr: 'Plateau', de: 'Druckbett', es: 'Cama' },
            icon: 'thermometer',
            device_feature: ids.feature(FEATURE.BED),
          },
          { type: 'status', items },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Rafraîchir', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- machine_status.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await printer.refresh(gladys, config);
        return {
          en: 'Status refreshed.',
          fr: 'État rafraîchi.',
          de: 'Status aktualisiert.',
          es: 'Estado actualizado.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (after a config change). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
