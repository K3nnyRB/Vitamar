import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type User
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
  type Firestore,
  type Unsubscribe
} from 'firebase/firestore';
import { environment } from '../../environments/environment';

export interface Producto {
  id: string;
  codigo: string;
  nombre: string;
  categoria: string;
  proveedor: string;
  precio: number;
  stock: number;
  stockMinimo: number;
  lote: string;
  vencimiento: string;
  ubicacion: string;
}

export type TipoMovimiento = 'Entrada' | 'Salida' | 'Merma';

export interface Movimiento {
  id: string;
  productoId: string;
  producto: string;
  lote: string;
  tipo: TipoMovimiento;
  cantidad: number;
  fecha: string;
  responsable: string;
  motivo: string;
  observacion: string;
}

type EstadoConexion = 'conectando' | 'listo' | 'sin-sesion' | 'error';

@Injectable({ providedIn: 'root' })
export class InventarioService {
  readonly productos$ = new BehaviorSubject<Producto[]>([]);
  readonly movimientos$ = new BehaviorSubject<Movimiento[]>([]);
  readonly usuario$ = new BehaviorSubject<User | null>(null);
  readonly autenticacionLista$ = new BehaviorSubject(false);
  readonly estado$ = new BehaviorSubject<EstadoConexion>('conectando');
  readonly mensajeError$ = new BehaviorSubject('');

  private db!: Firestore;
  private auth!: Auth;
  private configurado = false;
  private cancelarProductos?: Unsubscribe;
  private cancelarMovimientos?: Unsubscribe;
  private cancelarObservadorAuth?: Unsubscribe;

  constructor() {
    const config = environment.firebaseConfig;

    if (!config.apiKey || config.apiKey.includes('REEMPLAZAR')) {
      this.estado$.next('error');
      this.mensajeError$.next(
        'Falta configurar src/environments/environment.ts con los datos de Firebase.'
      );
      this.autenticacionLista$.next(true);
      return;
    }

    const app = initializeApp(config);
    this.db = getFirestore(app);
    this.auth = getAuth(app);
    this.configurado = true;

    this.cancelarObservadorAuth = onAuthStateChanged(
      this.auth,
      usuario => this.cambiarUsuario(usuario),
      error => this.fallar(error)
    );
  }

  private cambiarUsuario(usuario: User | null): void {
    this.detenerLecturas();

    const tieneCorreoYContrasena =
      usuario !== null &&
      !usuario.isAnonymous &&
      usuario.providerData.some(proveedor => proveedor.providerId === 'password');

    const usuarioValido = tieneCorreoYContrasena ? usuario : null;

    this.usuario$.next(usuarioValido);
    this.autenticacionLista$.next(true);
    this.mensajeError$.next('');

    if (!usuarioValido) {
      this.productos$.next([]);
      this.movimientos$.next([]);

      if (usuario) {
        this.estado$.next('error');
        this.mensajeError$.next(
          'Esta aplicación requiere una cuenta autorizada con correo y contraseña.'
        );

        void signOut(this.auth);
      } else {
        this.estado$.next('sin-sesion');
      }

      return;
    }

    this.cancelarProductos = onSnapshot(
      collection(this.db, 'productos'),
      snapshot => {
        const productos = snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        }) as Producto);

        this.productos$.next(productos);
      },
      error => this.fallar(error)
    );

    this.cancelarMovimientos = onSnapshot(
      collection(this.db, 'movimientos'),
      snapshot => {
        const movimientos = snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        }) as Movimiento);

        movimientos.sort((a, b) =>
          `${b.fecha}${b.id}`.localeCompare(`${a.fecha}${a.id}`)
        );

        this.movimientos$.next(movimientos);
      },
      error => this.fallar(error)
    );

    this.estado$.next('listo');
  }

  private detenerLecturas(): void {
    this.cancelarProductos?.();
    this.cancelarMovimientos?.();

    this.cancelarProductos = undefined;
    this.cancelarMovimientos = undefined;
  }

  async iniciarSesion(correo: string, contrasena: string): Promise<void> {
    if (!this.configurado) {
      throw new Error(
        'Completa la configuración de Firebase antes de iniciar sesión.'
      );
    }

    // Valida las credenciales contra una cuenta existente de Firebase.
    // Este método NO crea cuentas nuevas.
    await signInWithEmailAndPassword(
      this.auth,
      correo.trim(),
      contrasena
    );
  }

  async cerrarSesion(): Promise<void> {
    if (this.configurado) {
      await signOut(this.auth);
    }
  }

  private comprobarConexion(): void {
    const usuario = this.usuario$.value;
    const usaCorreoYContrasena =
      usuario?.providerData.some(
        proveedor => proveedor.providerId === 'password'
      ) ?? false;

    if (
      !this.configurado ||
      !usuario ||
      usuario.isAnonymous ||
      !usaCorreoYContrasena ||
      this.estado$.value !== 'listo'
    ) {
      throw new Error(
        'Inicia sesión con una cuenta autorizada para usar la base de datos.'
      );
    }
  }

  private fallar(error: unknown): void {
    console.error('Error de Firebase:', error);
    this.estado$.next('error');
    this.mensajeError$.next(
      error instanceof Error
        ? error.message
        : 'No se pudo conectar con Firebase.'
    );
  }

  async crearProducto(producto: Omit<Producto, 'id'>): Promise<void> {
    this.comprobarConexion();

    await addDoc(collection(this.db, 'productos'), {
      ...producto,
      creadoEn: serverTimestamp()
    });
  }

  async actualizarProducto(producto: Producto): Promise<void> {
    this.comprobarConexion();

    const { id, ...datos } = producto;

    await updateDoc(doc(this.db, 'productos', id), {
      ...datos,
      actualizadoEn: serverTimestamp()
    });
  }

  async eliminarProducto(id: string): Promise<void> {
    this.comprobarConexion();
    await deleteDoc(doc(this.db, 'productos', id));
  }

  async registrarMovimiento(
    datos: Omit<Movimiento, 'id' | 'producto' | 'lote'>
  ): Promise<void> {
    this.comprobarConexion();

    const productoRef = doc(this.db, 'productos', datos.productoId);
    const movimientoRef = doc(collection(this.db, 'movimientos'));

    await runTransaction(this.db, async transaction => {
      const productoSnap = await transaction.get(productoRef);

      if (!productoSnap.exists()) {
        throw new Error(
          'El producto ya no existe. Actualiza la pantalla e inténtalo otra vez.'
        );
      }

      const producto = productoSnap.data() as Omit<Producto, 'id'>;
      const variacion =
        datos.tipo === 'Entrada' ? datos.cantidad : -datos.cantidad;
      const nuevoStock = Number(producto.stock) + variacion;

      if (nuevoStock < 0) {
        throw new Error(
          `Stock insuficiente. Stock disponible: ${producto.stock}.`
        );
      }

      transaction.update(productoRef, {
        stock: nuevoStock,
        actualizadoEn: serverTimestamp()
      });

      transaction.set(movimientoRef, {
        ...datos,
        producto: producto.nombre,
        lote: producto.lote,
        creadoEn: serverTimestamp()
      });
    });
  }

  destruir(): void {
    this.detenerLecturas();
    this.cancelarObservadorAuth?.();
  }
}