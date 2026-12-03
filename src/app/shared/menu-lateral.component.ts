
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-menu-lateral',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <aside class="sidebar">

      <div class="marca">
        <span class="logo">V</span>
        <div>
          <strong>VITAMAR</strong>
          <small>Sistema de inventario</small>
        </div>
      </div>

      <nav class="menu" aria-label="Menú principal">
        <a
          *ngFor="let opcion of opciones"
          [routerLink]="opcion.ruta"
          routerLinkActive="activo"
          [routerLinkActiveOptions]="{ exact: true }"
          ariaCurrentWhenActive="page">
          {{ opcion.nombre }}
        </a>
      </nav>

      <div class="pie-menu">
        <small>Vitamar Natural S.A.C.</small>
        <span> Conectado con Firebase </span>

        <a class="volver" routerLink="/home">
          Volver al inicio
        </a>
      </div>

    </aside>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }

    .sidebar {
      box-sizing: border-box;
      background: white;
      border-right: 1px solid #e3eae5;
      padding: 25px 15px;
      min-height: 100%;
      display: flex;
      flex-direction: column;
      gap: 35px;
    }

    .marca {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .logo {
      background: #20764e;
      color: white;
      padding: 12px 16px;
      border-radius: 10px;
      font-weight: bold;
      font-size: 20px;
    }

    .marca strong {
      display: block;
      color: #176b45;
      font-size: 15px;
    }

    .marca small {
      color: #819087;
      font-size: 11px;
    }

    .menu {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .menu a {
      display: block;
      text-decoration: none;
      padding: 13px 15px;
      border-radius: 8px;
      color: #69786f;
      font-size: 13px;
      transition: background 0.2s;
    }

    .menu a:hover,
    .menu a.activo {
      background: #e4f2ea;
      color: #176b45;
    }

    .menu a.activo {
      font-weight: bold;
    }

    .pie-menu {
      margin-top: auto;
      display: flex;
      flex-direction: column;
      gap: 10px;
      color: #819087;
      font-size: 12px;
    }

    .volver {
      color: #176b45;
      text-decoration: none;
      border: 1px solid #dce5df;
      border-radius: 8px;
      padding: 12px;
      text-align: center;
    }

    .volver:hover {
      background: #e4f2ea;
    }

    @media (max-width: 768px) {
      .sidebar {
        gap: 16px;
      }

      .menu {
        flex-direction: row;
        flex-wrap: wrap;
      }
    }
  `]
})
export class MenuLateralComponent {

  opciones = [
    { nombre: 'Panel principal', ruta: '/dashboard' },
    { nombre: 'Productos', ruta: '/productos' },
    { nombre: 'Movimientos', ruta: '/movimientos' },
    { nombre: 'Alertas y lotes', ruta: '/alertas' },
    { nombre: 'Reportes', ruta: '/reportes' },
    { nombre: 'Configuración', ruta: '/configuracion' }
  ];

}
