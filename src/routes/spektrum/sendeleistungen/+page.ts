import { redirect } from '@sveltejs/kit';

/** Die Sendeleistungen sind in den Funkanwendungen aufgegangen. */
export function load() {
  redirect(308, '/datenbanken/funkdienste/');
}
