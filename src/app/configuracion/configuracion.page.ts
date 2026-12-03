
import { MenuLateralComponent } from '../shared/menu-lateral.component';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';

type Seccion = 'general' | 'usuarios' | 'permisos';

type RolUsuario =
  | 'Administrador'
  | 'Almacenero'
  | 'Gerente';

interface UsuarioDemo {
  id: number;
  nombre: string;
  correo: string;
  rol: RolUsuario;
  estado: 'Activo' | 'Inactivo';
}

interface VistaPrevia {
  stockMinimo: number;
  diasAviso: number;
  mostrarAlertas: boolean;
}

@Component({
  selector: 'app-configuracion',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent, MenuLateralComponent],
  templateUrl: './configuracion.page.html',
  styleUrls: ['./configuracion.page.scss']
})
export class ConfiguracionPage {

  seccion: Seccion = 'general';

  nombreEmpresa = 'Vitamar Natural S.A.C.';

  // Parámetros ficticios.
  stockMinimo: number | null = 10;
  diasAviso: number | null = 30;
  mostrarAlertas = true;

  vistaPrevia: VistaPrevia | null = null;
  mensaje = '';
  esError = false;

  busquedaUsuario = '';
  filtroRol: 'Todos' | RolUsuario = 'Todos';
  usuarioSeleccionado: UsuarioDemo | null = null;

  // Usuarios exclusivamente de demostración.
  usuarios: UsuarioDemo[] = [
    {
      id: 1,
      nombre: 'Administrador Demo',
      correo: 'admin@ejemplo.com',
      rol: 'Administrador',
      estado: 'Activo'
    },
    {
      id: 2,
      nombre: 'Almacenero Demo',
      correo: 'almacen@ejemplo.com',
      rol: 'Almacenero',
      estado: 'Activo'
    },
    {
      id: 3,
      nombre: 'Gerente Demo',
      correo: 'gerencia@ejemplo.com',
      rol: 'Gerente',
      estado: 'Activo'
    },
    {
      id: 4,
      nombre: 'Operador Inactivo',
      correo: 'operador@ejemplo.com',
      rol: 'Almacenero',
      estado: 'Inactivo'
    }
  ];

  constructor(private router: Router) {}

  get usuariosFiltrados(): UsuarioDemo[] {
    const texto = this.busquedaUsuario
      .toLowerCase()
      .trim();

    return this.usuarios.filter(usuario => {
      const coincideTexto =
        usuario.nombre.toLowerCase().includes(texto) ||
        usuario.correo.toLowerCase().includes(texto);

      const coincideRol =
        this.filtroRol === 'Todos' ||
        usuario.rol === this.filtroRol;

      return coincideTexto && coincideRol;
    });
  }

  previsualizarConfiguracion() {

    if (
      this.stockMinimo === null ||
      !Number.isInteger(this.stockMinimo) ||
      this.stockMinimo < 1
    ) {
      this.mensaje =
        'El stock mínimo debe ser un entero mayor que cero.';
      this.esError = true;
      this.vistaPrevia = null;
      return;
    }

    if (
      this.diasAviso === null ||
      !Number.isInteger(this.diasAviso) ||
      this.diasAviso < 1 ||
      this.diasAviso > 365
    ) {
      this.mensaje =
        'Los días de aviso deben estar entre 1 y 365.';
      this.esError = true;
      this.vistaPrevia = null;
      return;
    }

    this.vistaPrevia = {
      stockMinimo: this.stockMinimo,
      diasAviso: this.diasAviso,
      mostrarAlertas: this.mostrarAlertas
    };

    this.mensaje =
      'Vista previa generada. No se guardaron cambios reales.';
    this.esError = false;
  }

  restablecerDemo() {
    this.stockMinimo = 10;
    this.diasAviso = 30;
    this.mostrarAlertas = true;
    this.vistaPrevia = null;
    this.mensaje = '';
    this.esError = false;
  }

  verUsuario(usuario: UsuarioDemo) {
    this.usuarioSeleccionado = usuario;
  }

  cerrarDetalle() {
    this.usuarioSeleccionado = null;
  }

  irDashboard() {
    this.router.navigateByUrl('/dashboard');
  }

  irProductos() {
    this.router.navigateByUrl('/productos');
  }

  irMovimientos() {
    this.router.navigateByUrl('/movimientos');
  }

  irAlertas() {
    this.router.navigateByUrl('/alertas');
  }

  irReportes() {
    this.router.navigateByUrl('/reportes');
  }

}
