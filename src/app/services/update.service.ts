import { Injectable, computed, signal } from '@angular/core';
import { DesktopBridge } from '../models/desktop-bridge';

type SearchStatus = 'unknown' | 'searching' | 'current' | 'failed';
type InstallationStatus = 'installing' | 'installed' | 'installation-failed';
export type UpdateStatus = SearchStatus | 'available' | InstallationStatus;

@Injectable({
  providedIn: 'root',
})
export class UpdateService {
  readonly installedVersion = signal('');
  readonly availableVersion = signal('');
  readonly automatic = signal(true);
  readonly installable = signal(false);
  readonly status = computed<UpdateStatus>(
    () => this.installationStatus() ?? (this.availableVersion() ? 'available' : this.searchStatus())
  );

  bridge = (globalThis as { ogsPlaner?: DesktopBridge }).ogsPlaner;

  private readonly searchStatus = signal<SearchStatus>('unknown');
  private readonly installationStatus = signal<InstallationStatus | undefined>(undefined);

  /** Loads the settings and looks for an update, unless the user turned that off. */
  async start() {
    if (!this.bridge) return;

    const { version, automatic, installable } = await this.bridge.getUpdateSettings();
    this.installedVersion.set(version);
    this.automatic.set(automatic);
    this.installable.set(installable);

    if (automatic) await this.search();
  }

  /**
   * Looks for an update. Never throws: the app has to work without a connection
   * to the internet, so a failed search is only a status.
   */
  async search() {
    const installation = this.installationStatus();
    if (!this.bridge || this.searchStatus() === 'searching') return;
    if (installation === 'installing' || installation === 'installed') return;

    this.installationStatus.set(undefined);
    this.searchStatus.set('searching');
    try {
      this.availableVersion.set(await this.bridge.findUpdate());
      this.searchStatus.set('current');
    } catch {
      this.searchStatus.set('failed');
    }
  }

  /** Installs the update in the background. Never throws, like the search. */
  async install() {
    if (!this.bridge || this.installationStatus() === 'installing') return;

    this.installationStatus.set('installing');
    try {
      await this.bridge.installUpdate();
      this.installationStatus.set('installed');
    } catch {
      this.installationStatus.set('installation-failed');
    }
  }

  async restart() {
    await this.bridge?.restartForUpdate();
  }

  async setAutomatic(automatic: boolean) {
    await this.bridge?.setAutomaticUpdates(automatic);
    this.automatic.set(automatic);
  }

  async openDownloadPage() {
    await this.bridge?.openDownloadPage();
  }
}
