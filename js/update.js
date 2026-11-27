// App version + self-update. Bump APP_VERSION here AND in /version.json on every release.
export const APP_VERSION = 6;

const FILES = [
  'index.html', 'manifest.webmanifest', 'css/app.css', 'sw.js',
  'js/app.js', 'js/audio.js', 'js/speech.js', 'js/input.js', 'js/keyboard.js', 'js/hand.js',
  'js/mic.js', 'js/lessons.js', 'js/songs.js', 'js/music.js', 'js/update.js',
];

// Throw away every saved copy (service worker, offline cache, browser cache) and reload.
export async function hardRefresh() {
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) || [];
    await Promise.all(regs.map((r) => r.unregister()));
    const keys = (await caches?.keys()) || [];
    await Promise.all(keys.map((k) => caches.delete(k)));
    // cache: 'reload' fetches from the server AND replaces the browser's cached copy.
    await Promise.all(FILES.map((f) => fetch(f, { cache: 'reload' }).catch(() => {})));
  } catch {}
  location.replace(location.pathname + '?v=' + Date.now() + location.hash); // keep #import links
}

// Returns the newest version on the server (or null when offline).
export async function latestVersion() {
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    return (await r.json()).version;
  } catch { return null; }
}

// On startup: if the server has a newer version, update once automatically.
export async function autoUpdate(onUpdating) {
  const v = await latestVersion();
  if (!v || v <= APP_VERSION) return false;
  const key = 'mo-updated-to';
  if (sessionStorage.getItem(key) === String(v)) return false; // already tried this session: don't loop
  sessionStorage.setItem(key, String(v));
  onUpdating?.(v);
  await hardRefresh();
  return true;
}
