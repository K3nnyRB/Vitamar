import { ChangeDetectorRef, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular';
import { InventarioService } from '../data/inventario.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent]
})
export class HomePage {
  correo = '';
  contrasena = '';
  mensaje = '';
  esError = false;
  iniciando = false;

  constructor(
    private router: Router,
    private inventario: InventarioService,
    private cdr: ChangeDetectorRef
  ) {}

  async iniciarSesion(): Promise<void> {
    if (this.iniciando) {
      return;
    }

    if (!this.correo.trim() || !this.contrasena) {
      this.esError = true;
      this.mensaje = 'Escribe el correo y la contraseña.';
      this.cdr.markForCheck();
      return;
    }

    this.iniciando = true;
    this.mensaje = '';
    this.esError = false;
    this.cdr.markForCheck();

    try {
      await this.inventario.iniciarSesion(
        this.correo.trim(),
        this.contrasena
      );

      // Actualiza el botón antes de abrir el panel.
      this.iniciando = false;
      this.cdr.markForCheck();

      await this.router.navigateByUrl('/dashboard');
    } catch (error) {
      const codigo = (error as { code?: string })?.code;
      this.esError = true;

      if (
        codigo === 'auth/invalid-credential' ||
        codigo === 'auth/user-not-found' ||
        codigo === 'auth/wrong-password' ||
        codigo === 'auth/invalid-email'
      ) {
        this.mensaje =
          'El correo no está autorizado o los datos ingresados son incorrectos. No se puede iniciar sesión.';
      } else if (codigo === 'auth/user-disabled') {
        this.mensaje =
          'Esta cuenta está deshabilitada. Contacta al administrador.';
      } else if (codigo === 'auth/too-many-requests') {
        this.mensaje =
          'Hubo demasiados intentos. Espera un momento e inténtalo de nuevo.';
      } else if (codigo === 'auth/network-request-failed') {
        this.mensaje =
          'No se pudo conectar con Firebase. Revisa tu conexión a internet.';
      } else if (codigo === 'auth/admin-restricted-operation') {
        this.mensaje =
          'No se pudo validar la cuenta. Verifica la configuración de acceso de Firebase.';
      } else {
        this.mensaje =
          'No se pudo iniciar sesión. Inténtalo de nuevo o contacta al administrador.';
        console.error('Error al iniciar sesión:', error);
      }

      this.cdr.markForCheck();
    } finally {
      this.iniciando = false;
      this.cdr.markForCheck();
    }
  }
}