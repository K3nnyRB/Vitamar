import { MenuLateralComponent } from '../shared/menu-lateral.component';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { InventarioService, Producto } from '../data/inventario.service';

type TipoAlerta = 'Stock bajo' | 'Próximo a vencer' | 'Vencido';
type FiltroAlerta = 'Todos' | TipoAlerta;
type EstadoVencimiento = 'Vencido' | 'Próximo' | 'Vigente';

interface Lote {
  id: string;
  producto: string;
  lote: string;
  stock: number;
  stockMinimo: number;
  vencimiento: string;
  ubicacion: string;
}

interface Alerta extends Lote {
  alertaId: string;
  tipo: TipoAlerta;
}

@Component({
  selector: 'app-alertas',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, MenuLateralComponent],
  templateUrl: './alertas.page.html',
  styleUrls: ['./alertas.page.scss']
})
export class AlertasPage implements OnInit, OnDestroy {
  busqueda = '';
  filtro: FiltroAlerta = 'Todos';
  alertaSeleccionada: Alerta | null = null;
  lotes: Lote[] = [];
  alertas: Alerta[] = [];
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
        this.lotes = productos.map(producto => this.convertirALote(producto));
        this.alertas = this.generarAlertas(this.lotes);

        if (
          this.alertaSeleccionada &&
          !this.lotes.some(lote => lote.id === this.alertaSeleccionada?.id)
        ) {
          this.alertaSeleccionada = null;
        }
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

  private convertirALote(producto: Producto): Lote {
    return {
      id: producto.id,
      producto: producto.nombre,
      lote: producto.lote,
      stock: Number(producto.stock || 0),
      stockMinimo: Number(producto.stockMinimo || 0),
      vencimiento: producto.vencimiento || '',
      ubicacion: producto.ubicacion || 'Sin ubicación'
    };
  }

  diasRestantes(fechaTexto: string): number {
    if (!fechaTexto) return Number.NaN;

    const [anio, mes, dia] = fechaTexto.split('-').map(Number);
    if (!anio || !mes || !dia) return Number.NaN;

    const fechaVencimiento = Date.UTC(anio, mes - 1, dia);
    const hoy = new Date();
    const fechaActual = Date.UTC(
      hoy.getFullYear(),
      hoy.getMonth(),
      hoy.getDate()
    );

    return Math.round((fechaVencimiento - fechaActual) / 86400000);
  }

  estadoVencimiento(fechaTexto: string): EstadoVencimiento {
    const dias = this.diasRestantes(fechaTexto);

    if (Number.isNaN(dias)) return 'Vigente';
    if (dias < 0) return 'Vencido';
    if (dias <= 30) return 'Próximo';

    return 'Vigente';
  }

  private generarAlertas(lotes: Lote[]): Alerta[] {
    const resultado: Alerta[] = [];

    for (const lote of lotes) {
      if (lote.stock <= lote.stockMinimo) {
        resultado.push({
          ...lote,
          alertaId: `${lote.id}-stock`,
          tipo: 'Stock bajo'
        });
      }

      const estadoVencimiento = this.estadoVencimiento(lote.vencimiento);

      if (estadoVencimiento === 'Vencido') {
        resultado.push({
          ...lote,
          alertaId: `${lote.id}-vencido`,
          tipo: 'Vencido'
        });
      } else if (estadoVencimiento === 'Próximo') {
        resultado.push({
          ...lote,
          alertaId: `${lote.id}-proximo`,
          tipo: 'Próximo a vencer'
        });
      }
    }

    return resultado;
  }

  get stockBajo(): number {
    return this.alertas.filter(
      alerta => alerta.tipo === 'Stock bajo'
    ).length;
  }

  get proximosVencer(): number {
    return this.alertas.filter(
      alerta => alerta.tipo === 'Próximo a vencer'
    ).length;
  }

  get vencidos(): number {
    return this.alertas.filter(
      alerta => alerta.tipo === 'Vencido'
    ).length;
  }

  get totalAlertas(): number {
    return this.alertas.length;
  }

  get alertasFiltradas(): Alerta[] {
    const texto = this.busqueda.toLowerCase().trim();

    return this.alertas.filter(alerta => {
      const coincideTexto =
        alerta.producto.toLowerCase().includes(texto) ||
        alerta.lote.toLowerCase().includes(texto);

      const coincideTipo =
        this.filtro === 'Todos' || alerta.tipo === this.filtro;

      return coincideTexto && coincideTipo;
    });
  }

  verDetalle(alerta: Alerta): void {
    this.alertaSeleccionada = alerta;
  }

  cerrarDetalle(): void {
    this.alertaSeleccionada = null;
  }

  formatearFecha(fecha: string): string {
    if (!fecha) return 'Sin fecha registrada';

    const [anio, mes, dia] = fecha.split('-');

    return anio && mes && dia
      ? `${dia}/${mes}/${anio}`
      : fecha;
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

  irReportes(): void {
    this.router.navigateByUrl('/reportes');
  }

  irConfiguracion(): void {
    this.router.navigateByUrl('/configuracion');
  }
}