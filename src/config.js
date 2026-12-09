// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.

export const DEFAULT_CONFIG = {
  // IP address or host name of the machine on the local network.
  host: '',
  // Seconds between two reads of the machine status.
  poll_frequency: 30,
};

/**
 * Merge the user config with the defaults and force the types (a form can
 * send numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    host: String(raw.host ?? DEFAULT_CONFIG.host)
      .trim()
      // Tolerate a pasted URL: keep the bare host.
      .replace(/^https?:\/\//, '')
      .replace(/[/:].*$/, ''),
    poll_frequency: Number.isFinite(poll) && poll >= 10 ? poll : DEFAULT_CONFIG.poll_frequency,
  };
}
