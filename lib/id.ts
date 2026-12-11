/** A unique id for list items and canvas blocks. Works in the browser and on the server. */
export function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
