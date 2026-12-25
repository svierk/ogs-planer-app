export interface UpdateSettings {
  /** The installed version. */
  version: string;
  /** Whether the app looks for updates on start. */
  automatic: boolean;
}

/** What preload.js exposes to the page as `globalThis.ogsPlaner`. */
export interface DesktopBridge {
  send(channel: string, data?: unknown): void;
  on(channel: string, listener: (data: any) => void): void;
  exportDatabase(): Promise<string>;
  importDatabase(): Promise<string>;
  getUpdateSettings(): Promise<UpdateSettings>;
  setAutomaticUpdates(automatic: boolean): Promise<void>;
  /** Returns the version of a newer release, or '' if there is none. */
  findUpdate(): Promise<string>;
  openDownloadPage(): Promise<void>;
}
