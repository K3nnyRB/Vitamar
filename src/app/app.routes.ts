import { autenticadoGuard } from './authenticated.guard';
import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'home',
    loadComponent: () =>
      import('./home/home.page').then(m => m.HomePage)
  },
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    canActivate: [autenticadoGuard],
    loadComponent: () =>
      import('./dashboard/dashboard.page').then(m => m.DashboardPage)
  },
  {
    path: 'productos',
    canActivate: [autenticadoGuard],
    loadComponent: () =>
      import('./productos/productos.page').then(m => m.ProductosPage)
  },
  {
    path: 'movimientos',
    canActivate: [autenticadoGuard],
    loadComponent: () =>
      import('./movimientos/movimientos.page').then(m => m.MovimientosPage)
  },
  {
    path: 'alertas',
    canActivate: [autenticadoGuard],
    loadComponent: () =>
      import('./alertas/alertas.page').then(m => m.AlertasPage)
  },
  {
    path: 'reportes',
    canActivate: [autenticadoGuard],
    loadComponent: () =>
      import('./reportes/reportes.page').then(m => m.ReportesPage)
  },
  {
    path: 'configuracion',
    canActivate: [autenticadoGuard],
    loadComponent: () =>
      import('./configuracion/configuracion.page').then(m => m.ConfiguracionPage)
  }
];