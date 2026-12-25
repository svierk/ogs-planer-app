import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { RouterTestingModule } from '@angular/router/testing';
import { AppComponent } from './app.component';
import { ToasterComponent } from './components/toaster/toaster.component';
import { DbService } from './services/db.service';

describe('AppComponent', () => {
  let app: AppComponent;
  let fixture: ComponentFixture<AppComponent>;

  beforeEach(async () => {
    const dbService: Partial<DbService> = {
      getChildren: vi.fn().mockName('getChildren'),
      getClasses: vi.fn().mockName('getClasses'),
      getCourses: vi.fn().mockName('getCourses'),
      getEarlyCare: vi.fn().mockName('getEarlyCare'),
      getLunch: vi.fn().mockName('getLunch'),
      getHomework: vi.fn().mockName('getHomework'),
      getChildCourses: vi.fn().mockName('getChildCourses'),
      getPickup: vi.fn().mockName('getPickup'),
      getClassSchedules: vi.fn().mockName('getClassSchedules'),
    };

    await TestBed.configureTestingModule({
      imports: [RouterTestingModule, MatIconModule, MatToolbarModule, MatButtonModule, ToasterComponent, AppComponent],
      providers: [{ provide: DbService, useValue: dbService }],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(AppComponent);
    app = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the app', () => {
    expect(app).toBeTruthy();
  });

  it(`should have as title 'ogs-planer-app'`, () => {
    expect(app.title).toEqual('ogs-planer-app');
  });

  it('should offer an update only when there is one', async () => {
    // given
    const button = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button.update');
    const openSpy = vi.spyOn(app.dialog, 'open').mockReturnValue({} as MatDialogRef<unknown>);
    expect(button()).toBeNull();

    // when
    app.updateService.availableVersion.set('2.4.0');
    fixture.detectChanges();
    button()?.click();

    // then
    await vi.waitFor(() => {
      expect(openSpy).toHaveBeenCalledTimes(1);
    });
  });
});
