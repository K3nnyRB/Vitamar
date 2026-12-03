import { MenuLateralComponent } from '../shared/menu-lateral.component';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { InventarioService, Producto } from '../data/inventario.service';

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, MenuLateralComponent],
  templateUrl: './productos.page.html',
  styleUrls: ['./productos.page.scss']
})
export class ProductosPage implements OnInit, OnDestroy {
  busqueda = '';
  mostrarFormulario = false;
  mensaje = '';
  esError = false;
  productos: Producto[] = [];
  estado: 'error' | 'conectando' | 'listo' | 'sin-sesion' = 'conectando';
  mensajeConexion = '';
  formulario: Producto = this.nuevoProducto();
  private suscripciones = new Subscription();

  constructor(private router: Router, private inventario: InventarioService) {}

  ngOnInit(): void {
    this.suscripciones.add(this.inventario.productos$.subscribe(items => this.productos = items));
    this.suscripciones.add(this.inventario.estado$.subscribe(estado => this.estado = estado));
    this.suscripciones.add(this.inventario.mensajeError$.subscribe(mensaje => this.mensajeConexion = mensaje));
  }

  ngOnDestroy(): void { this.suscripciones.unsubscribe(); }

  nuevoProducto(): Producto {
    return { id: '', codigo: '', nombre: '', categoria: '', proveedor: '', precio: 0, stock: 0, stockMinimo: 10, lote: '', vencimiento: '', ubicacion: '' };
  }

  get productosFiltrados(): Producto[] {
    const texto = this.busqueda.toLowerCase().trim();
    return this.productos.filter(producto => producto.nombre.toLowerCase().includes(texto) || producto.codigo.toLowerCase().includes(texto) || producto.categoria.toLowerCase().includes(texto));
  }

  abrirFormulario(): void { this.formulario = this.nuevoProducto(); this.mostrarFormulario = true; this.mensaje = ''; }
  cancelar(): void { this.mostrarFormulario = false; this.formulario = this.nuevoProducto(); this.mensaje = ''; }

  async guardarProducto(): Promise<void> {
    const datos = this.formulario;
    if (![datos.codigo, datos.nombre, datos.categoria, datos.proveedor, datos.lote, datos.vencimiento, datos.ubicacion].every(valor => String(valor).trim())) {
      this.mostrarMensaje('Completa todos los campos obligatorios.', true); return;
    }
    if (!Number.isFinite(datos.precio) || datos.precio < 0 || !Number.isInteger(datos.stock) || datos.stock < 0 || !Number.isInteger(datos.stockMinimo) || datos.stockMinimo < 0) {
      this.mostrarMensaje('Verifica los valores de precio y stock.', true); return;
    }
    const codigoDuplicado = this.productos.some(p => p.codigo.toLowerCase() === datos.codigo.trim().toLowerCase() && p.id !== datos.id);
    if (codigoDuplicado) { this.mostrarMensaje('Ya existe un producto con ese código.', true); return; }

    const producto = { ...datos, codigo: datos.codigo.trim(), nombre: datos.nombre.trim() };
    try {
      if (producto.id) {
        await this.inventario.actualizarProducto(producto);
        this.mostrarMensaje('Producto actualizado en la base de datos.', false);
      } else {
        const { id: _id, ...nuevo } = producto;
        await this.inventario.crearProducto(nuevo);
        this.mostrarMensaje('Producto registrado en la base de datos.', false);
      }
      this.mostrarFormulario = false;
      this.formulario = this.nuevoProducto();
    } catch (error) {
      this.mostrarMensaje(error instanceof Error ? error.message : 'No se pudo guardar el producto.', true);
    }
  }

  editarProducto(producto: Producto): void { this.formulario = { ...producto }; this.mostrarFormulario = true; this.mensaje = ''; }

  async eliminarProducto(producto: Producto): Promise<void> {
    if (!window.confirm(`¿Deseas eliminar el producto "${producto.nombre}"?`)) return;
    try {
      await this.inventario.eliminarProducto(producto.id);
      this.mostrarMensaje('Producto eliminado de la base de datos.', false);
    } catch (error) {
      this.mostrarMensaje(error instanceof Error ? error.message : 'No se pudo eliminar el producto.', true);
    }
  }

  mostrarMensaje(texto: string, error: boolean): void { this.mensaje = texto; this.esError = error; }
  volverDashboard(): void { this.router.navigateByUrl('/dashboard'); }
}
