import type {MatchData} from '../types/volley';
import {normalizeMatchData} from './volleyLogic';

export const STORAGE_CURRENT_KEY = 'volleyscout_current_match_v1';
export const STORAGE_ARCHIVE_KEY = 'volleyscout_archive_v1';

/** Chiede al browser di non cancellare i dati dell'app quando il telefono libera spazio. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function isStoragePersisted(): Promise<boolean | null> {
  try {
    if (!navigator.storage?.persisted) return null;
    return await navigator.storage.persisted();
  } catch {
    return null;
  }
}

/** Salva un valore in localStorage. Restituisce false se il salvataggio NON è riuscito (es. memoria piena). */
export function saveJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** Spazio occupato dai dati dell'app (stima in byte; il limite tipico di localStorage è ~5 MB). */
export function getStorageUsageBytes(): number {
  let chars = 0;
  for (const key of [STORAGE_CURRENT_KEY, STORAGE_ARCHIVE_KEY]) {
    try {
      chars += (localStorage.getItem(key) ?? '').length;
    } catch {
      // ignore
    }
  }
  return chars * 2; // localStorage conta in UTF-16
}

export const STORAGE_LIMIT_BYTES = 5 * 1024 * 1024 * 2; // ~5 milioni di caratteri

// ---------- Backup completo (JSON) ----------

interface BackupFile {
  app: 'volleyscout';
  version: 1;
  exportedAt: string;
  matches: MatchData[];
}

export function buildBackupJSON(matches: MatchData[]): string {
  const backup: BackupFile = {
    app: 'volleyscout',
    version: 1,
    exportedAt: new Date().toISOString(),
    matches,
  };
  return JSON.stringify(backup);
}

function isValidMatch(m: unknown): m is MatchData {
  if (!m || typeof m !== 'object') return false;
  const x = m as MatchData;
  return (
    typeof x.id === 'string' &&
    !!x.sets &&
    [1, 2, 3, 4, 5].every((n) => {
      const s = x.sets[n as 1];
      return !!s && Array.isArray(s.events) && !!s.currentLineup && !!s.initialLineup;
    })
  );
}

/** Legge un file di backup e restituisce le partite valide. Lancia un errore leggibile se il file non è valido. */
export function parseBackupJSON(text: string): MatchData[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Il file non è un backup VolleyScout valido (JSON illeggibile).');
  }
  const obj = data as Partial<BackupFile>;
  if (!obj || obj.app !== 'volleyscout' || !Array.isArray(obj.matches)) {
    throw new Error('Il file non è un backup VolleyScout.');
  }
  const valid = obj.matches.filter(isValidMatch).map(normalizeMatchData);
  if (valid.length === 0) {
    throw new Error('Il backup non contiene partite valide.');
  }
  return valid;
}

// ---------- Condivisione / download file ----------

export function canShareFiles(): boolean {
  try {
    const probe = new File(['x'], 'x.txt', {type: 'text/plain'});
    return typeof navigator.share === 'function' && !!navigator.canShare?.({files: [probe]});
  } catch {
    return false;
  }
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Apre il menu di condivisione di Android (WhatsApp, email, Drive...). Se non disponibile, scarica il file. */
export async function shareOrDownloadFile(
  filename: string,
  content: string,
  mime: string,
  title: string
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  if (canShareFiles()) {
    try {
      const file = new File([content], filename, {type: mime});
      await navigator.share({files: [file], title});
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // altri errori: ripiega sul download
    }
  }
  downloadFile(filename, content, mime);
  return 'downloaded';
}

export function backupFileName(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `volleyscout-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(
    d.getHours()
  )}${pad(d.getMinutes())}.json`;
}
