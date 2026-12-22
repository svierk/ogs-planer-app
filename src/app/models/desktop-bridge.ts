/** What preload.js exposes to the page as `globalThis.ogsPlaner`. */
export interface DesktopBridge {
  send(channel: string, data?: unknown): void;
  on(channel: string, listener: (data: any) => void): void;
  exportDatabase(): Promise<string>;
  importDatabase(): Promise<string>;
}
