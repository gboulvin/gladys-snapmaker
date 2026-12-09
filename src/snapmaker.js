// -----------------------------------------------------------------------------
// Local client of the Snapmaker HTTP API (Snapmaker 2.0 machines: Original,
// A150, A250, A350, Artisan, J1). Everything stays on the local network.
//
//   POST /api/v1/connect          -> { token } (the user then confirms the
//                                    connection on the machine touchscreen)
//   GET  /api/v1/status?token=... -> state, temperatures, progress...
//   POST /api/v1/pause|resume|stop (token)
//
// The token is the only secret: it is stored under /data (the one writable
// volume) and never logged.
// -----------------------------------------------------------------------------

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const API_PORT = 8080;
const TIMEOUT_MS = 8000;

export const dataDir = () => process.env.DATA_DIR ?? '/data';
const tokenFile = () => path.join(dataDir(), 'snapmaker-token.json');

export async function readToken() {
  try {
    return JSON.parse(await readFile(tokenFile(), 'utf8')).token ?? null;
  } catch {
    return null;
  }
}

async function saveToken(token) {
  await mkdir(dataDir(), { recursive: true });
  await writeFile(tokenFile(), JSON.stringify({ token }), { mode: 0o600 });
}

/** Error with a bilingual message, displayed as is by Gladys. */
export class SnapmakerError extends Error {
  constructor(messages, code) {
    super(messages.en);
    this.messages = messages;
    this.code = code;
  }
}

export const ERRORS = {
  NO_HOST: {
    en: 'Set the machine address in the configuration first.',
    fr: "Renseignez d'abord l'adresse de la machine dans la configuration.",
    de: 'Geben Sie zuerst die Adresse der Maschine in der Konfiguration ein.',
    es: 'Indique primero la dirección de la máquina en la configuración.',
  },
  NO_TOKEN: {
    en: 'Not paired yet: run the "Connect to the machine" action.',
    fr: 'Pas encore appairée : lancez l’action « Se connecter à la machine ».',
    de: 'Noch nicht gekoppelt: Führen Sie die Aktion „Mit der Maschine verbinden“ aus.',
    es: 'Aún no emparejada: ejecute la acción «Conectar con la máquina».',
  },
  UNAUTHORIZED: {
    en: 'Connection not confirmed: accept it on the machine touchscreen, then retry.',
    fr: 'Connexion non confirmée : acceptez-la sur l’écran tactile de la machine, puis réessayez.',
    de: 'Verbindung nicht bestätigt: Bestätigen Sie sie auf dem Touchscreen der Maschine und versuchen Sie es erneut.',
    es: 'Conexión no confirmada: acéptela en la pantalla táctil de la máquina y reintente.',
  },
  UNREACHABLE: {
    en: 'The machine does not answer: check that it is on and on the same network.',
    fr: 'La machine ne répond pas : vérifiez qu’elle est allumée et sur le même réseau.',
    de: 'Die Maschine antwortet nicht: Prüfen Sie, ob sie eingeschaltet und im selben Netzwerk ist.',
    es: 'La máquina no responde: compruebe que está encendida y en la misma red.',
  },
};

/**
 * @param {{ host: string }} config
 * @param {{ fetchImpl?: typeof fetch }} [options] fetch is injectable for tests
 */
export function createClient(config, { fetchImpl = fetch } = {}) {
  async function call(method, endpoint, { token, form } = {}) {
    if (!config.host) throw new SnapmakerError(ERRORS.NO_HOST, 'no_host');
    const url = new URL(`http://${config.host}:${API_PORT}/api/v1/${endpoint}`);
    if (token) url.searchParams.set('token', token);
    let response;
    try {
      response = await fetchImpl(url, {
        method,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        ...(form
          ? {
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
              body: new URLSearchParams(form).toString(),
            }
          : {}),
      });
    } catch {
      throw new SnapmakerError(ERRORS.UNREACHABLE, 'unreachable');
    }
    if (response.status === 401 || response.status === 403) {
      throw new SnapmakerError(ERRORS.UNAUTHORIZED, 'unauthorized');
    }
    if (!response.ok) {
      throw new SnapmakerError(ERRORS.UNREACHABLE, 'http_error');
    }
    const text = await response.text();
    return text ? JSON.parse(text) : {};
  }

  async function requireToken() {
    const token = await readToken();
    if (!token) throw new SnapmakerError(ERRORS.NO_TOKEN, 'no_token');
    return token;
  }

  return {
    /** Ask the machine for a token (reusing the stored one when there is one). */
    async connect() {
      const existing = await readToken();
      const answer = await call('POST', 'connect', {
        form: existing ? { token: existing } : undefined,
      });
      const token = answer.token ?? existing;
      if (!token) throw new SnapmakerError(ERRORS.UNAUTHORIZED, 'unauthorized');
      await saveToken(token);
    },
    async getStatus() {
      return call('GET', 'status', { token: await requireToken() });
    },
    async command(name) {
      await call('POST', name, { token: await requireToken(), form: {} });
    },
  };
}
