import { redirect } from '@sveltejs/kit';

/** Umzug zu Nachschlagen › Frequenzbänder. */
export function load() {
  redirect(308, '/datenbanken/frequenzbaender/');
}
