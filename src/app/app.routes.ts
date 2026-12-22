import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'dashboard',
    pathMatch: 'full',
    loadComponent: () => import('./components/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'children',
    pathMatch: 'full',
    loadComponent: () => import('./components/children/children.component').then((m) => m.ChildrenComponent),
  },
  {
    path: 'classes',
    pathMatch: 'full',
    loadComponent: () => import('./components/classes/classes.component').then((m) => m.ClassesComponent),
  },
  {
    path: 'courses',
    pathMatch: 'full',
    loadComponent: () => import('./components/courses/courses.component').then((m) => m.CoursesComponent),
  },
  {
    path: '**',
    redirectTo: '/dashboard',
  },
];
