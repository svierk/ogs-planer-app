import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('routes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  });

  for (const [url, selector] of [
    ['/dashboard', 'ogs-dashboard'],
    ['/children', 'ogs-children'],
    ['/classes', 'ogs-classes'],
    ['/courses', 'ogs-courses'],
    ['/unknown', 'ogs-dashboard'],
  ]) {
    it(`should load the page for ${url}`, async () => {
      // when
      const harness = await RouterTestingHarness.create(url);

      // then
      expect(harness.fixture.nativeElement.querySelector(selector)).not.toBeNull();
    });
  }
});
