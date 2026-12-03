import { MenuLateralComponent } from '../shared/menu-lateral.component';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { InventarioService, Movimiento, Producto, TipoMovimiento } from '../data/inventario.service';

@Component({
  selector: 'app-movimientos',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, MenuLateralComponent],
  templateUrl: './movimientos.page.html',
  styleUrls: ['./movimientos.page.scss']
})
export class MovimientosPage implements OnInit, OnDestroy {
  productos: Producto[] = [];
  movimientos: Movimiento[] = [];
estado: 'error' | 'conectando' | 'listo' | 'sin-sesion' = 'conectando';
  mensajeConexion = '';
  private suscripciones = new Subscription();

  productoId = '';
  tipoMovimiento: TipoMovimiento = 'Entrada';
  cantidad: number | null = null;
  fecha = '';
  motivo = '';
  observacion = '';

  mensaje = '';
  esError = false;

  constructor(private router: Router, private inventario: InventarioService) {}

  ngOnInit(): void {
    this.suscripciones.add(this.inventario.productos$.subscribe(items => this.productos = items));
    this.suscripciones.add(this.inventario.movimientos$.subscribe(items => this.movimientos = items));
    this.suscripciones.add(this.inventario.estado$.subscribe(estado => this.estado = estado));
    this.suscripciones.add(this.inventario.mensajeError$.subscribe(mensaje => this.mensajeConexion = mensaje));
  }

  ngOnDestroy(): void { this.suscripciones.unsubscribe(); }

  get productoSeleccionado(): Producto | undefined {
    return this.productos.find(
      producto => producto.id === this.productoId
    );
  }

  async registrarMovimiento(): Promise<void> {
    if (!this.productoSeleccionado || !this.fecha) {
      this.mensaje = 'Selecciona un producto y una fecha.';
      this.esError = true;
      return;
    }

    if (
      this.cantidad === null ||
      !Number.isInteger(this.cantidad) ||
      this.cantidad <= 0
    ) {
      this.mensaje = 'Ingresa una cantidad entera mayor que cero.';
      this.esError = true;
      return;
    }

    if (this.tipoMovimiento === 'Merma' && !this.motivo.trim()) {
      this.mensaje = 'Indica el motivo de la merma.';
      this.esError = true;
      return;
    }

    try {
      await this.inventario.registrarMovimiento({
        productoId: this.productoSeleccionado.id,
        tipo: this.tipoMovimiento,
        cantidad: this.cantidad,
        fecha: this.fecha,
        responsable: 'Usuario del sistema',
        motivo: this.motivo.trim(),
        observacion: this.observacion.trim(),
      });
      this.esError = false;
      this.mensaje = `Movimiento de ${this.tipoMovimiento.toLowerCase()} guardado y stock actualizado.`;
      this.limpiar(false);
    } catch (error) {
      this.esError = true;
      this.mensaje = error instanceof Error ? error.message : 'No se pudo registrar el movimiento.';
    }
  }

  limpiar(borrarMensaje = true) {
    this.productoId = '';
    this.tipoMovimiento = 'Entrada';
    this.cantidad = null;
    this.fecha = '';
    this.motivo = '';
    this.observacion = '';
    if (borrarMensaje) this.mensaje = '';
    this.esError = false;
  }

  irDashboard() {
    this.router.navigateByUrl('/dashboard');
  }

  irProductos() {
    this.router.navigateByUrl('/productos');
  }

  irAlertas() {
    this.router.navigateByUrl('/alertas');
  }

  irReportes() {
    this.router.navigateByUrl('/reportes');
  }

  irConfiguracion() {
    this.router.navigateByUrl('/configuracion');
  }
}
