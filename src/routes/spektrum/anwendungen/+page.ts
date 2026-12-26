import { redirect } from '@sveltejs/kit';

/** Die Anwendungen im Spektrum sind in den Funkanwendungen aufgegangen. */
export function load() {
  redirect(308, '/datenbanken/funkdienste/');
}
