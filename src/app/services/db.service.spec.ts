import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { Child } from '../models/child';
import { ChildCourse } from '../models/child-course';
import { Class } from '../models/class';
import { Course } from '../models/course';
import { Days } from '../models/days';
import { EarlyCare } from '../models/early-care';
import { Homework } from '../models/homework';
import { Lunch } from '../models/lunch';
import { Pickup } from '../models/pickup';
import { DesktopBridge } from '../models/desktop-bridge';
import { DbService } from './db.service';

describe('DbService', () => {
  let service: DbService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [],
    });
    service = TestBed.inject(DbService);
  });

  it('should be created', () => {
    // given
    const spy = vi.spyOn(service, 'isElectron', 'get').mockReturnValue(true);

    // then
    expect(service.isElectron).toBe(true);
    expect(spy).toHaveBeenCalledWith();
  });

  describe('bridge methods', () => {
    let mockBridge: MockedObject<any>;

    beforeEach(() => {
      mockBridge = {
        send: vi.fn().mockName('bridge.send'),
        on: vi.fn().mockName('bridge.on'),
      };
      service.bridge = mockBridge;
    });

    it('should call get children', () => {
      service.getChildren();

      expect(mockBridge.send).toHaveBeenCalledWith('getChildren');
    });

    it('should call create child', () => {
      const child: Child = { firstName: 'Max', lastName: 'Mustermann' };
      service.createChild(child);

      expect(mockBridge.send).toHaveBeenCalledWith('createChild', child);
    });

    it('should call update child', () => {
      const child: Child = { id: 1, firstName: 'Max', lastName: 'Mustermann' };
      service.updateChild(child);

      expect(mockBridge.send).toHaveBeenCalledWith('updateChild', child);
    });

    it('should call delete child', () => {
      service.deleteChild(1);

      expect(mockBridge.send).toHaveBeenCalledWith('deleteChild', 1);
    });

    it('should call get classes', () => {
      service.getClasses();

      expect(mockBridge.send).toHaveBeenCalledWith('getClasses');
    });

    it('should call create class', () => {
      const classItem: Class = { name: '1a' };
      service.createClass(classItem);

      expect(mockBridge.send).toHaveBeenCalledWith('createClass', classItem);
    });

    it('should call update class', () => {
      const classItem: Class = { id: 1, name: '1a' };
      service.updateClass(classItem);

      expect(mockBridge.send).toHaveBeenCalledWith('updateClass', classItem);
    });

    it('should call delete class', () => {
      service.deleteClass(1);

      expect(mockBridge.send).toHaveBeenCalledWith('deleteClass', 1);
    });

    it('should call get class schedules', () => {
      service.getClassSchedules();

      expect(mockBridge.send).toHaveBeenCalledWith('getClassSchedules');
    });

    it('should call get courses', () => {
      service.getCourses();

      expect(mockBridge.send).toHaveBeenCalledWith('getCourses');
    });

    it('should call create course', () => {
      const course: Course = { name: 'Kurs', teacher: 'Lehrer', day: Days.Monday, start: '14:00', end: '15:00' };
      service.createCourse(course);

      expect(mockBridge.send).toHaveBeenCalledWith('createCourse', course);
    });

    it('should call update course', () => {
      const course: Course = { id: 1, name: 'Kurs', teacher: 'Lehrer', day: Days.Monday, start: '14:00', end: '15:00' };
      service.updateCourse(course);

      expect(mockBridge.send).toHaveBeenCalledWith('updateCourse', course);
    });

    it('should call delete course', () => {
      service.deleteCourse(1);

      expect(mockBridge.send).toHaveBeenCalledWith('deleteCourse', 1);
    });

    it('should call get early care', () => {
      service.getEarlyCare();

      expect(mockBridge.send).toHaveBeenCalledWith('getEarlyCare');
    });

    it('should call create early care', () => {
      const items: EarlyCare[] = [{ childId: 1, day: 'Montag', participation: 1, start: '1. Stunde' }];
      service.createEarlyCare(items);

      expect(mockBridge.send).toHaveBeenCalledWith('createEarlyCare', items);
    });

    it('should call update early care', () => {
      const items: EarlyCare[] = [{ childId: 1, day: 'Montag', participation: 1, start: '1. Stunde' }];
      service.updateEarlyCare(items);

      expect(mockBridge.send).toHaveBeenCalledWith('updateEarlyCare', items);
    });

    it('should call get lunch', () => {
      service.getLunch();

      expect(mockBridge.send).toHaveBeenCalledWith('getLunch');
    });

    it('should call create lunch', () => {
      const items: Lunch[] = [{ childId: 1, day: 'Montag', participation: 1 }];
      service.createLunch(items);

      expect(mockBridge.send).toHaveBeenCalledWith('createLunch', items);
    });

    it('should call update lunch', () => {
      const items: Lunch[] = [{ childId: 1, day: 'Montag', participation: 1 }];
      service.updateLunch(items);

      expect(mockBridge.send).toHaveBeenCalledWith('updateLunch', items);
    });

    it('should call get homework', () => {
      service.getHomework();

      expect(mockBridge.send).toHaveBeenCalledWith('getHomework');
    });

    it('should call create homework', () => {
      const items: Homework[] = [{ childId: 1, day: 'Montag', participation: 1 }];
      service.createHomework(items);

      expect(mockBridge.send).toHaveBeenCalledWith('createHomework', items);
    });

    it('should call update homework', () => {
      const items: Homework[] = [{ childId: 1, day: 'Montag', participation: 1 }];
      service.updateHomework(items);

      expect(mockBridge.send).toHaveBeenCalledWith('updateHomework', items);
    });

    it('should call get child courses', () => {
      service.getChildCourses();

      expect(mockBridge.send).toHaveBeenCalledWith('getChildCourses');
    });

    it('should call create child courses', () => {
      const courseInfo: ChildCourse[] = [{ childId: 1, courseId: 1 }];
      service.createChildCourses(courseInfo);

      expect(mockBridge.send).toHaveBeenCalledWith('createChildCourses', courseInfo);
    });

    it('should call update child courses with courses array', () => {
      const courses: ChildCourse[] = [{ childId: 1, courseId: 1 }];
      service.updateChildCourses(courses);

      expect(mockBridge.send).toHaveBeenCalledWith('updateChildCourses', courses);
    });

    it('should call update child courses with number', () => {
      service.updateChildCourses(1);

      expect(mockBridge.send).toHaveBeenCalledWith('updateChildCourses', 1);
    });

    it('should call get pickup', () => {
      service.getPickup();

      expect(mockBridge.send).toHaveBeenCalledWith('getPickup');
    });

    it('should call create pickup', () => {
      const items: Pickup[] = [{ childId: 1, day: 'Montag', pickupType: 'Wird abgeholt' }];
      service.createPickup(items);

      expect(mockBridge.send).toHaveBeenCalledWith('createPickup', items);
    });

    it('should call update pickup', () => {
      const items: Pickup[] = [{ childId: 1, day: 'Montag', pickupType: 'Wird abgeholt' }];
      service.updatePickup(items);

      expect(mockBridge.send).toHaveBeenCalledWith('updatePickup', items);
    });
  });

  describe('database backup', () => {
    it('should return the path picked in the save dialog', async () => {
      service.bridge = {
        exportDatabase: vi.fn().mockName('bridge.exportDatabase').mockReturnValue(Promise.resolve('/tmp/backup.db')),
      } as unknown as DesktopBridge;

      await expect(service.exportDatabase()).resolves.toEqual('/tmp/backup.db');
    });

    it('should return the result of the import', async () => {
      service.bridge = {
        importDatabase: vi.fn().mockName('bridge.importDatabase').mockReturnValue(Promise.resolve('invalid')),
      } as unknown as DesktopBridge;

      await expect(service.importDatabase()).resolves.toEqual('invalid');
    });

    it('should do nothing outside of the desktop app', async () => {
      expect(service.isElectron).toBe(false);
      await expect(service.exportDatabase()).resolves.toEqual('');
      await expect(service.importDatabase()).resolves.toEqual('');
    });
  });

  it('should pass data from the desktop app on to its subscribers', () => {
    // given
    const listeners: Record<string, (data: unknown) => void> = {};
    const bridge = { on: (channel: string, listener: (data: unknown) => void) => (listeners[channel] = listener) };
    (globalThis as any).ogsPlaner = bridge;
    const connected = new DbService();
    delete (globalThis as any).ogsPlaner;

    const subjects = {
      getChildren: connected.children,
      getClasses: connected.classes,
      getClassSchedules: connected.classSchedules,
      getCourses: connected.courses,
      getEarlyCare: connected.earlyCare,
      getLunch: connected.lunch,
      getHomework: connected.homework,
      getChildCourses: connected.childCourses,
      getPickup: connected.pickup,
    };

    // then
    for (const [channel, subject] of Object.entries(subjects)) {
      const data = [{ id: channel }];
      listeners[channel](data);

      expect(subject.value as unknown).toBe(data);
    }
  });
});
