import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EventTypes } from 'src/app/models/event-types';
import { ToastService } from 'src/app/services/toast.service';
import { ToasterComponent } from './toaster.component';

describe('ToasterComponent', () => {
  let component: ToasterComponent;
  let fixture: ComponentFixture<ToasterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToasterComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ToasterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should remove toasts on dispose', () => {
    // given
    component.currentToasts = [
      {
        type: EventTypes.Info,
        title: 'info',
        message: 'info',
      },
    ];

    // when
    component.dispose(0);

    // then
    expect(component.currentToasts).toEqual([]);
  });

  it('should show every toast and remove only the closed one', async () => {
    // given
    const element = fixture.nativeElement as HTMLElement;
    const toasts = () =>
      [...element.querySelectorAll('.toast')].map((toast) => [
        toast.classList.contains('error') ? 'error' : 'success',
        toast.querySelector('strong')?.textContent,
        toast.querySelector('.toast-body')?.textContent,
      ]);
    const toastService = TestBed.inject(ToastService);

    // when
    toastService.showSuccessToast('first', 'saved');
    toastService.showErrorToast('second', 'failed');

    // then
    expect(toasts()).toEqual([
      ['success', 'first', 'saved'],
      ['error', 'second', 'failed'],
    ]);

    // when
    await vi.waitFor(() => {
      expect(element.querySelector('.showing')).toBeNull();
    });
    element.querySelector('button')?.click();

    // then
    await vi.waitFor(() => {
      expect(toasts()).toEqual([['error', 'second', 'failed']]);
    });
  });
});
