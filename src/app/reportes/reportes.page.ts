import { MenuLateralComponent } from '../shared/menu-lateral.component';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { Subscription } from 'rxjs';
import {
  InventarioService,
  Movimiento,
  Producto
} from '../data/inventario.service';

type TipoReporte = 'resumen' | 'movimientos' | 'vencimientos';

interface MesGrafico {
  nombre: string;
  entradas: number;
  salidas: number;
}

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, MenuLateralComponent],
  templateUrl: './reportes.page.html',
  styleUrls: ['./reportes.page.scss']
})
export class ReportesPage implements OnInit, OnDestroy {
  tipoReporte: TipoReporte = 'resumen';
  fechaDesde = this.inicioDelMes();
  fechaHasta = this.fechaRelativa(0);

  productos: Producto[] = [];
  movimientos: Movimiento[] = [];
  grafica: MesGrafico[] = [];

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
        this.grafica = this.generarGrafica(movimientos);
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

  fechaRelativa(dias: number): string {
    const fecha = new Date();
    fecha.setHours(12, 0, 0, 0);
    fecha.setDate(fecha.getDate() + dias);
    return this.fechaISO(fecha);
  }

  private fechaISO(fecha: Date): string {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');

    return `${anio}-${mes}-${dia}`;
  }

  private inicioDelMes(): string {
    const fecha = new Date();
    fecha.setDate(1);
    return this.fechaISO(fecha);
  }

  generarGrafica(movimientos: Movimiento[]): MesGrafico[] {
    const meses: MesGrafico[] = [];
    const hoy = new Date();

    // Muestra el mes actual y los cinco meses siguientes.
    for (let desplazamiento = 0; desplazamiento < 6; desplazamiento++) {
      const fechaMes = new Date(
        hoy.getFullYear(),
        hoy.getMonth() + desplazamiento,
        1
      );

      const anio = fechaMes.getFullYear();
      const mes = fechaMes.getMonth();
      const prefijoMes = `${anio}-${String(mes + 1).padStart(2, '0')}`;

      const movimientosMes = movimientos.filter(movimiento =>
        (movimiento.fecha || '').startsWith(prefijoMes)
      );

      meses.push({
        nombre: new Intl.DateTimeFormat('es-PE', {
          month: 'short'
        }).format(fechaMes),

        entradas: movimientosMes
          .filter(movimiento => movimiento.tipo === 'Entrada')
          .reduce(
            (total, movimiento) =>
              total + Number(movimiento.cantidad || 0),
            0
          ),

        salidas: movimientosMes
          .filter(
            movimiento =>
              movimiento.tipo === 'Salida' ||
              movimiento.tipo === 'Merma'
          )
          .reduce(
            (total, movimiento) =>
              total + Number(movimiento.cantidad || 0),
            0
          )
      });
    }

    return meses;
  }

  get maximoGrafico(): number {
    return Math.max(
      1,
      ...this.grafica.map(mes =>
        Math.max(mes.entradas, mes.salidas)
      )
    );
  }

  get totalProductos(): number {
    return this.productos.length;
  }

  get totalUnidades(): number {
    return this.productos.reduce(
      (total, producto) =>
        total + Number(producto.stock || 0),
      0
    );
  }

  get stockBajo(): number {
    return this.productos.filter(producto =>
      Number(producto.stock || 0) <=
      Number(producto.stockMinimo || 0)
    ).length;
  }

  get movimientosFiltrados(): Movimiento[] {
    if (!this.rangoFechasValido) {
      return [];
    }

    return this.movimientos.filter(
      movimiento =>
        (movimiento.fecha || '') >= this.fechaDesde &&
        (movimiento.fecha || '') <= this.fechaHasta
    );
  }

  get rangoFechasValido(): boolean {
    return Boolean(
      this.fechaDesde &&
      this.fechaHasta &&
      this.fechaDesde <= this.fechaHasta
    );
  }

  get totalEntradas(): number {
    return this.movimientosFiltrados
      .filter(movimiento => movimiento.tipo === 'Entrada')
      .reduce(
        (total, movimiento) =>
          total + Number(movimiento.cantidad || 0),
        0
      );
  }

  get totalSalidas(): number {
    return this.movimientosFiltrados
      .filter(
        movimiento =>
          movimiento.tipo === 'Salida' ||
          movimiento.tipo === 'Merma'
      )
      .reduce(
        (total, movimiento) =>
          total + Number(movimiento.cantidad || 0),
        0
      );
  }

  diasRestantes(fechaTexto: string): number {
    if (!fechaTexto) {
      return Number.NaN;
    }

    const [anio, mes, dia] = fechaTexto.split('-').map(Number);

    if (!anio || !mes || !dia) {
      return Number.NaN;
    }

    const vencimiento = Date.UTC(anio, mes - 1, dia);
    const hoy = new Date();

    const fechaActual = Date.UTC(
      hoy.getFullYear(),
      hoy.getMonth(),
      hoy.getDate()
    );

    return Math.round((vencimiento - fechaActual) / 86400000);
  }

  get proximosVencer(): Producto[] {
    return this.productos.filter(producto => {
      const dias = this.diasRestantes(producto.vencimiento || '');
      return dias >= 0 && dias <= 30;
    });
  }

  formatearFecha(fecha: string): string {
    if (!fecha) {
      return 'Sin fecha registrada';
    }

    const [anio, mes, dia] = fecha.split('-');

    return anio && mes && dia
      ? `${dia}/${mes}/${anio}`
      : fecha;
  }

  exportarReporte(): void {
    if (!this.rangoFechasValido || this.estado !== 'listo') {
      return;
    }

    let nombreArchivo = 'reporte-inventario';
    let filas: (string | number)[][];

    if (this.tipoReporte === 'movimientos') {
      nombreArchivo = 'reporte-movimientos';

      filas = [
        [
          'Producto',
          'Lote',
          'Tipo',
          'Cantidad',
          'Fecha',
          'Responsable',
          'Motivo',
          'Observación'
        ],
        ...this.movimientosFiltrados.map(movimiento => [
          movimiento.producto,
          movimiento.lote || '',
          movimiento.tipo,
          movimiento.cantidad,
          this.formatearFecha(movimiento.fecha),
          movimiento.responsable || '',
          movimiento.motivo || '',
          movimiento.observacion || ''
        ])
      ];
    } else if (this.tipoReporte === 'vencimientos') {
      nombreArchivo = 'reporte-vencimientos';

      filas = [
        [
          'Producto',
          'Categoría',
          'Stock',
          'Vencimiento',
          'Días restantes'
        ],
        ...this.proximosVencer.map(producto => [
          producto.nombre,
          producto.categoria,
          producto.stock,
          this.formatearFecha(producto.vencimiento),
          this.diasRestantes(producto.vencimiento)
        ])
      ];
    } else {
      filas = [
        [
          'Producto',
          'Código',
          'Categoría',
          'Stock',
          'Stock mínimo',
          'Precio',
          'Lote',
          'Vencimiento'
        ],
        ...this.productos.map(producto => [
          producto.nombre,
          producto.codigo,
          producto.categoria,
          producto.stock,
          producto.stockMinimo,
          producto.precio,
          producto.lote || '',
          this.formatearFecha(producto.vencimiento)
        ])
      ];
    }

    const contenido =
      '\uFEFF' +
      filas
        .map(fila =>
          fila.map(valor => this.valorCSV(valor)).join(';')
        )
        .join('\r\n');

    const archivo = new Blob([contenido], {
      type: 'text/csv;charset=utf-8;'
    });

    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement('a');

    enlace.href = url;
    enlace.download =
      `${nombreArchivo}-${this.fechaDesde}-${this.fechaHasta}.csv`;

    enlace.click();
    URL.revokeObjectURL(url);
  }

  private valorCSV(valor: string | number): string {
    const texto = String(valor ?? '').replace(/"/g, '""');
    return `"${texto}"`;
  }

  irDashboard(): void {
    this.router.navigateByUrl('/dashboard');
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

  irConfiguracion(): void {
    this.router.navigateByUrl('/configuracion');
  }
}