/** Where the online server lives. Empty means "play alone". Set it with ?server=wss://... in the link or here once the server is up. */
export const DEFAULT_SERVER = '';

export function serverUrl(): string {
  try {
    const p = new URLSearchParams(location.search);
    if (p.get('offline') === '1') return '';
    return (p.get('server') ?? '') || (import.meta.env?.VITE_SERVER_URL as string | undefined) || DEFAULT_SERVER;
  } catch { return DEFAULT_SERVER; }
}
