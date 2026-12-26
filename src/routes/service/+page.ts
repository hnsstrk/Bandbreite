import { redirect } from '@sveltejs/kit';

/** Der Service-Hub ist entfallen, seine beiden Seiten stehen im Fuß. */
export function load() {
  redirect(308, '/service/quellen/');
}
