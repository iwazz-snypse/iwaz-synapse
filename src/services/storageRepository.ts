const STORAGE_KEY = 'iwaz-workspace-state';
const SCHEMA_VERSION = 2;

interface StoredState<T> { version: number; value: T; }

export function readStoredState<T>(fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as StoredState<T>;
    return parsed.version === SCHEMA_VERSION && parsed.value ? parsed.value : fallback;
  } catch {
    return fallback;
  }
}

export function writeStoredState<T>(value: T) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: SCHEMA_VERSION, value }));
  } catch {
    // 저장소 사용이 제한된 환경에서는 현재 세션 상태를 유지한다.
  }
}
