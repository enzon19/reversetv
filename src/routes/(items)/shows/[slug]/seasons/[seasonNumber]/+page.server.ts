import { orError, requireSession } from '$lib/server/session';
import { redirect } from '@sveltejs/kit';

export async function load({ params, cookies, parent }) {
	const seasonNumber = parseInt(params.seasonNumber);
	if (isNaN(seasonNumber)) redirect(303, '/shows/' + params.slug);

	const { provider, token } = await requireSession({ cookies, parent });
	const season = await orError(provider.getSeason(params.slug, seasonNumber, token));
	if (!season) redirect(303, '/shows/' + params.slug);

	return { ...season, seasonNumber };
}
