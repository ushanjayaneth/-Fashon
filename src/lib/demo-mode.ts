export const isDemoWorkspace = typeof location !== 'undefined'
  && new URLSearchParams(location.search).get('demo') === '1';

export function demoStorageKey(key: string) {
  return isDemoWorkspace && key !== 'saluwa-theme' ? 'practice:' + key : key;
}
