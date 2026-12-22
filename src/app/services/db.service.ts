import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Child } from '../models/child';
import { ChildCourse } from '../models/child-course';
import { Class } from '../models/class';
import { ClassSchedule } from '../models/class-schedule';
import { Course } from '../models/course';
import { DesktopBridge } from '../models/desktop-bridge';
import { EarlyCare } from '../models/early-care';
import { Homework } from '../models/homework';
import { Lunch } from '../models/lunch';
import { Pickup } from '../models/pickup';

@Injectable({
  providedIn: 'root',
})
export class DbService {
  children = new BehaviorSubject<any[]>([]);
  classes = new BehaviorSubject<any[]>([]);
  classSchedules = new BehaviorSubject<ClassSchedule[]>([]);
  courses = new BehaviorSubject<any[]>([]);
  earlyCare = new BehaviorSubject<EarlyCare[]>([]);
  lunch = new BehaviorSubject<Lunch[]>([]);
  homework = new BehaviorSubject<Homework[]>([]);
  childCourses = new BehaviorSubject<any[]>([]);
  pickup = new BehaviorSubject<Pickup[]>([]);
  bridge = (globalThis as { ogsPlaner?: DesktopBridge }).ogsPlaner as DesktopBridge;

  constructor() {
    if (this.isElectron) {
      this.bridge.on('getChildren', (children: any[]) => {
        this.children.next(children);
      });
      this.bridge.on('getClasses', (classes: any[]) => {
        this.classes.next(classes);
      });
      this.bridge.on('getClassSchedules', (classSchedules: ClassSchedule[]) => {
        this.classSchedules.next(classSchedules);
      });
      this.bridge.on('getCourses', (courses: any[]) => {
        this.courses.next(courses);
      });
      this.bridge.on('getEarlyCare', (earlyCare: EarlyCare[]) => {
        this.earlyCare.next(earlyCare);
      });
      this.bridge.on('getLunch', (lunch: Lunch[]) => {
        this.lunch.next(lunch);
      });
      this.bridge.on('getHomework', (homework: Homework[]) => {
        this.homework.next(homework);
      });
      this.bridge.on('getChildCourses', (childCourses: any[]) => {
        this.childCourses.next(childCourses);
      });
      this.bridge.on('getPickup', (pickup: Pickup[]) => {
        this.pickup.next(pickup);
      });
    }
  }

  get isElectron(): boolean {
    return !!this.bridge;
  }

  getChildren() {
    this.bridge.send('getChildren');
  }

  createChild(child: Child) {
    this.bridge.send('createChild', child);
  }

  updateChild(child: Child) {
    this.bridge.send('updateChild', child);
  }

  deleteChild(id: number) {
    this.bridge.send('deleteChild', id);
  }

  getClasses() {
    this.bridge.send('getClasses');
  }

  createClass(classItem: Class) {
    this.bridge.send('createClass', classItem);
  }

  updateClass(classItem: Class) {
    this.bridge.send('updateClass', classItem);
  }

  deleteClass(id: number) {
    this.bridge.send('deleteClass', id);
  }

  getClassSchedules() {
    this.bridge.send('getClassSchedules');
  }

  getCourses() {
    this.bridge.send('getCourses');
  }

  createCourse(course: Course) {
    this.bridge.send('createCourse', course);
  }

  updateCourse(course: Course) {
    this.bridge.send('updateCourse', course);
  }

  deleteCourse(id: number) {
    this.bridge.send('deleteCourse', id);
  }

  getEarlyCare() {
    this.bridge.send('getEarlyCare');
  }

  createEarlyCare(items: EarlyCare[]) {
    this.bridge.send('createEarlyCare', items);
  }

  updateEarlyCare(items: EarlyCare[]) {
    this.bridge.send('updateEarlyCare', items);
  }

  getLunch() {
    this.bridge.send('getLunch');
  }

  createLunch(items: Lunch[]) {
    this.bridge.send('createLunch', items);
  }

  updateLunch(items: Lunch[]) {
    this.bridge.send('updateLunch', items);
  }

  getHomework() {
    this.bridge.send('getHomework');
  }

  createHomework(items: Homework[]) {
    this.bridge.send('createHomework', items);
  }

  updateHomework(items: Homework[]) {
    this.bridge.send('updateHomework', items);
  }

  getChildCourses() {
    this.bridge.send('getChildCourses');
  }

  createChildCourses(courseInfo: ChildCourse[]) {
    this.bridge.send('createChildCourses', courseInfo);
  }

  updateChildCourses(courses: ChildCourse[] | number) {
    this.bridge.send('updateChildCourses', courses);
  }

  getPickup() {
    this.bridge.send('getPickup');
  }

  createPickup(items: Pickup[]) {
    this.bridge.send('createPickup', items);
  }

  updatePickup(items: Pickup[]) {
    this.bridge.send('updatePickup', items);
  }

  /**
   * Writes a copy of the live database wherever the user picks.
   * @returns the chosen path, or '' if the save dialog was cancelled
   */
  async exportDatabase(): Promise<string> {
    return this.isElectron ? this.bridge.exportDatabase() : '';
  }

  /**
   * Replaces the live database with a previously exported one. On success the
   * app restarts, so nothing after this call runs.
   * @returns '' if cancelled, or 'invalid' if the file is not a usable database
   * of this app
   */
  async importDatabase(): Promise<string> {
    return this.isElectron ? this.bridge.importDatabase() : '';
  }
}
