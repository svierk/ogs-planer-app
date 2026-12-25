import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatCheckbox, MatCheckboxChange } from '@angular/material/checkbox';
import { MatDialogRef } from '@angular/material/dialog';
import { UpdateDialogComponent } from './update-dialog.component';

describe('UpdateDialogComponent', () => {
  let component: UpdateDialogComponent;
  let fixture: ComponentFixture<UpdateDialogComponent>;
  const bridge = {
    setAutomaticUpdates: vi.fn(),
    findUpdate: vi.fn(),
    installUpdate: vi.fn(),
    restartForUpdate: vi.fn(),
    openDownloadPage: vi.fn(),
  };

  const open = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const text = () => (fixture.nativeElement as HTMLElement).textContent;
  const button = (label: string) =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((el) => el.textContent.includes(label));

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      imports: [UpdateDialogComponent],
      providers: [{ provide: MatDialogRef, useValue: { close: vi.fn() } }],
    });
    fixture = TestBed.createComponent(UpdateDialogComponent);
    component = fixture.componentInstance;
    component.updateService.bridge = bridge as any;
    component.updateService.installedVersion.set('2.3.0');
  });

  it('should lead to the download of an update', async () => {
    bridge.findUpdate.mockResolvedValue('2.4.0');

    await open();
    button('Zum Download')?.click();

    expect(text()).toContain('Version 2.4.0 ist verfügbar');
    expect(bridge.openDownloadPage).toHaveBeenCalledTimes(1);
  });

  it('should install an update where that is possible', async () => {
    component.updateService.installable.set(true);
    bridge.findUpdate.mockResolvedValue('2.4.0');

    await open();
    button('Jetzt installieren')?.click();
    fixture.detectChanges();
    expect(text()).toContain('wird heruntergeladen');
    await open();
    button('Jetzt neu starten')?.click();

    expect(text()).toContain('Version 2.4.0 ist installiert');
    expect(bridge.restartForUpdate).toHaveBeenCalledTimes(1);
  });

  it('should lead to the download when the installation failed', async () => {
    component.updateService.installable.set(true);
    bridge.findUpdate.mockResolvedValue('2.4.0');
    bridge.installUpdate.mockRejectedValue(new Error('blocked'));

    await open();
    button('Jetzt installieren')?.click();
    await open();

    expect(text()).toContain('konnte nicht installiert werden');
    expect(button('Zum Download')).toBeDefined();
  });

  it('should say that the app is up to date', async () => {
    bridge.findUpdate.mockResolvedValue('');

    await open();

    expect(text()).toContain('auf dem neuesten Stand');
    expect(button('Zum Download')).toBeUndefined();
  });

  it('should offer another try when the search failed', async () => {
    bridge.findUpdate.mockRejectedValueOnce(new Error('offline')).mockResolvedValue('');

    await open();
    expect(text()).toContain('fehlgeschlagen');
    button('Erneut suchen')?.click();
    await open();

    expect(text()).toContain('auf dem neuesten Stand');
  });

  it('should save the setting', async () => {
    await component.setAutomatic({ checked: false } as MatCheckboxChange);

    expect(bridge.setAutomaticUpdates).toHaveBeenCalledExactlyOnceWith(false);
    expect(component.updateService.automatic()).toBe(false);
  });

  it('should reset the checkbox when the setting cannot be saved', async () => {
    bridge.setAutomaticUpdates.mockRejectedValue(new Error('disk full'));
    const toastSpy = vi.spyOn(component.toastService, 'showErrorToast').mockReturnValue(undefined);
    const source = { checked: false } as MatCheckbox;

    await component.setAutomatic({ checked: false, source });

    expect(source.checked).toBe(true);
    expect(toastSpy).toHaveBeenCalledTimes(1);
  });

  it('should name the address when the download page cannot be opened', async () => {
    bridge.openDownloadPage.mockRejectedValue(new Error('no browser'));
    const toastSpy = vi.spyOn(component.toastService, 'showErrorToast').mockReturnValue(undefined);

    await component.openDownloadPage();

    expect(toastSpy).toHaveBeenCalledTimes(1);
  });
});
