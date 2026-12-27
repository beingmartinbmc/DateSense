import { Routes } from '@angular/router';
import { Home } from './pages/home/home';

const report = () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard);

export const routes: Routes = [
  { path: '', title: 'DateSense — Decode Your Dating Chats', component: Home },
  { path: 'sample', title: 'Sample analysis | DateSense', loadComponent: report },
  { path: 'dashboard', title: 'Your analysis | DateSense', loadComponent: report },
  { path: 'r/:token', title: 'Shared verdict | DateSense', loadComponent: report },
  { path: '**', redirectTo: '' },
];
