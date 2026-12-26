import { redirect } from '@sveltejs/kit';

/** Das Kapitel steht jetzt unter Verstehen › Wellenausbreitung. */
export function load() {
  redirect(308, '/wissen/wellenausbreitung/ionosphaere/');
}
