import { TestBed } from '@angular/core/testing';
import { UpdateService } from './update.service';

describe('UpdateService', () => {
  let service: UpdateService;
  const bridge = {
    getUpdateSettings: vi.fn(),
    setAutomaticUpdates: vi.fn(),
    findUpdate: vi.fn(),
    installUpdate: vi.fn(),
    restartForUpdate: vi.fn(),
    openDownloadPage: vi.fn(),
  };

  beforeEach(() => {
    vi.resetAllMocks();
    bridge.getUpdateSettings.mockResolvedValue({ version: '2.3.0', automatic: true, installable: true });
    bridge.findUpdate.mockResolvedValue('');
    service = TestBed.inject(UpdateService);
    service.bridge = bridge as any;
  });

  it('should find an update on start', async () => {
    bridge.findUpdate.mockResolvedValue('2.4.0');

    await service.start();

    expect(service.installedVersion()).toBe('2.3.0');
    expect(service.availableVersion()).toBe('2.4.0');
    expect(service.status()).toBe('available');
  });

  it('should not search on start when the user turned that off', async () => {
    bridge.getUpdateSettings.mockResolvedValue({ version: '2.3.0', automatic: false });

    await service.start();

    expect(bridge.findUpdate).not.toHaveBeenCalled();
    expect(service.status()).toBe('unknown');
  });

  it('should report that the app is up to date', async () => {
    await service.search();

    expect(service.status()).toBe('current');
  });

  it('should recover from a failed search', async () => {
    bridge.findUpdate.mockRejectedValueOnce(new Error('offline'));

    await service.search();
    expect(service.status()).toBe('failed');

    await service.search();
    expect(service.status()).toBe('current');
  });

  it('should keep a known update when a later search fails', async () => {
    bridge.findUpdate.mockResolvedValueOnce('2.4.0').mockRejectedValueOnce(new Error('offline'));

    await service.search();
    await service.search();

    expect(service.status()).toBe('available');
  });

  it('should not search twice at the same time', async () => {
    await Promise.all([service.search(), service.search()]);

    expect(bridge.findUpdate).toHaveBeenCalledTimes(1);
  });

  it('should install an update and restart', async () => {
    bridge.findUpdate.mockResolvedValue('2.4.0');
    await service.start();
    expect(service.installable()).toBe(true);

    const installation = service.install();
    expect(service.status()).toBe('installing');
    await Promise.all([installation, service.install()]);
    await service.restart();

    expect(service.status()).toBe('installed');
    expect(bridge.installUpdate).toHaveBeenCalledTimes(1);
    expect(bridge.restartForUpdate).toHaveBeenCalledTimes(1);
  });

  it('should not search again once an update is installed', async () => {
    await service.install();

    await service.search();

    expect(bridge.findUpdate).not.toHaveBeenCalled();
    expect(service.status()).toBe('installed');
  });

  it('should offer an update again after a failed installation', async () => {
    bridge.findUpdate.mockResolvedValue('2.4.0');
    bridge.installUpdate.mockRejectedValue(new Error('blocked'));

    await service.install();
    expect(service.status()).toBe('installation-failed');

    await service.search();
    expect(service.status()).toBe('available');
  });

  it('should keep the setting when it cannot be saved', async () => {
    bridge.setAutomaticUpdates.mockRejectedValue(new Error('disk full'));

    await expect(service.setAutomatic(false)).rejects.toThrow('disk full');

    expect(service.automatic()).toBe(true);
  });

  it('should do nothing outside of Electron', async () => {
    service.bridge = undefined;

    await service.start();
    await service.search();
    await service.install();

    expect(service.status()).toBe('unknown');
  });
});
