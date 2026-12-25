import { Injectable, computed, signal } from '@angular/core';
import { DesktopBridge } from '../models/desktop-bridge';

export type UpdateStatus = 'unknown' | 'searching' | 'current' | 'available' | 'failed';

@Injectable({
  providedIn: 'root',
})
export class UpdateService {
  readonly installedVersion = signal('');
  readonly availableVersion = signal('');
  readonly automatic = signal(true);
  readonly status = computed<UpdateStatus>(() => (this.availableVersion() ? 'available' : this.searchStatus()));

  bridge = (globalThis as { ogsPlaner?: DesktopBridge }).ogsPlaner;

  private readonly searchStatus = signal<Exclude<UpdateStatus, 'available'>>('unknown');

  /** Loads the settings and looks for an update, unless the user turned that off. */
  async start() {
    if (!this.bridge) return;

    const { version, automatic } = await this.bridge.getUpdateSettings();
    this.installedVersion.set(version);
    this.automatic.set(automatic);

    if (automatic) await this.search();
  }

  /**
   * Looks for an update. Never throws: the app has to work without a connection
   * to the internet, so a failed search is only a status.
   */
  async search() {
    if (!this.bridge || this.searchStatus() === 'searching') return;

    this.searchStatus.set('searching');
    try {
      this.availableVersion.set(await this.bridge.findUpdate());
      this.searchStatus.set('current');
    } catch {
      this.searchStatus.set('failed');
    }
  }

  async setAutomatic(automatic: boolean) {
    await this.bridge?.setAutomaticUpdates(automatic);
    this.automatic.set(automatic);
  }

  async openDownloadPage() {
    await this.bridge?.openDownloadPage();
  }
}
