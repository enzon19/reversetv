import { orError, requireSession } from '$lib/server/session';
import { redirect } from '@sveltejs/kit';

export async function load({ params, cookies, parent }) {
	const seasonNumber = parseInt(params.seasonNumber);
	const episodeNumber = parseInt(params.episodeNumber);

	if (isNaN(seasonNumber)) redirect(303, '/shows/' + params.slug);
	const seasonPath = `/shows/${params.slug}/seasons/${seasonNumber}`;
	if (isNaN(episodeNumber)) redirect(303, seasonPath);

	const { provider, token } = await requireSession({ cookies, parent });
	const item = await orError(provider.getEpisode(params.slug, seasonNumber, episodeNumber, token));
	// The season page takes it from here if the season does not exist either.
	if (!item) redirect(303, seasonPath);

	return { item, seasonNumber, episodeNumber };
}
