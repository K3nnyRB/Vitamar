import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { InventarioService } from './data/inventario.service';

export const autenticadoGuard: CanActivateFn = async () => {
  const inventario = inject(InventarioService);
  const router = inject(Router);

  await firstValueFrom(
    inventario.autenticacionLista$.pipe(filter(lista => lista))
  );

  return inventario.usuario$.value
    ? true
    : router.createUrlTree(['/home']);
};