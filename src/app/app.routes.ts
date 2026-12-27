import { Routes } from '@angular/router';
import { Home } from './pages/home/home';

const report = () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard);

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'sample', loadComponent: report },
  { path: 'dashboard', loadComponent: report },
  { path: 'r/:token', loadComponent: report },
  { path: '**', redirectTo: '' },
];
