import { MenuLateralComponent } from '../shared/menu-lateral.component';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { Subscription } from 'rxjs';
import {
  InventarioService,
  Movimiento,
  Producto
} from '../data/inventario.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, IonContent, MenuLateralComponent],
  templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.scss']
})
export class DashboardPage implements OnInit, OnDestroy {
  productos: Producto[] = [];
  movimientos: Movimiento[] = [];
  estado: 'conectando' | 'listo' | 'sin-sesion' | 'error' = 'conectando';
  mensajeConexion = '';

  private suscripciones = new Subscription();

  constructor(
    private router: Router,
    private inventario: InventarioService
  ) {}

  ngOnInit(): void {
    this.suscripciones.add(
      this.inventario.productos$.subscribe(productos => {
        this.productos = productos;
      })
    );

    this.suscripciones.add(
      this.inventario.movimientos$.subscribe(movimientos => {
        this.movimientos = movimientos;
      })
    );

    this.suscripciones.add(
      this.inventario.estado$.subscribe(estado => {
        this.estado = estado;
      })
    );

    this.suscripciones.add(
      this.inventario.mensajeError$.subscribe(mensaje => {
        this.mensajeConexion = mensaje;
      })
    );
  }

  ngOnDestroy(): void {
    this.suscripciones.unsubscribe();
  }

  get totalProductos(): number {
    return this.productos.length;
  }

  get totalUnidades(): number {
    return this.productos.reduce(
      (total, producto) => total + Number(producto.stock || 0),
      0
    );
  }

  get productosBajoStock(): Producto[] {
    return this.productos.filter(
      producto => Number(producto.stock) <= Number(producto.stockMinimo)
    );
  }

  get proximosVencer(): Producto[] {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    const limite = new Date(hoy);
    limite.setDate(limite.getDate() + 30);

    return this.productos.filter(producto => {
      if (!producto.vencimiento) return false;

      const fecha = new Date(`${producto.vencimiento}T00:00:00`);

      return (
        !Number.isNaN(fecha.getTime()) &&
        fecha >= hoy &&
        fecha <= limite
      );
    });
  }

  get movimientosRecientes(): Movimiento[] {
    return this.movimientos.slice(0, 5);
  }

  formatearFecha(fecha: string): string {
    if (!fecha) return '—';

    const [anio, mes, dia] = fecha.split('-');

    return anio && mes && dia
      ? `${dia}/${mes}/${anio}`
      : fecha;
  }

  volverInicio(): void {
    this.router.navigateByUrl('/home');
  }

  irProductos(): void {
    this.router.navigateByUrl('/productos');
  }

  irMovimientos(): void {
    this.router.navigateByUrl('/movimientos');
  }

  irAlertas(): void {
    this.router.navigateByUrl('/alertas');
  }

  irReportes(): void {
    this.router.navigateByUrl('/reportes');
  }

  irConfiguracion(): void {
    this.router.navigateByUrl('/configuracion');
  }
}