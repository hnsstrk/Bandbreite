import { redirect } from '@sveltejs/kit';

/** Der Konverter-Hub ist im Bereich Rechnen aufgegangen. */
export function load() {
  redirect(308, '/rechner/');
}
