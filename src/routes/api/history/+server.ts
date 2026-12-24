import { getSession, orError } from '$lib/server/session';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** TMDB ids of everything the user watched: m_<id> for movies and t_<id> for shows. */
export const GET: RequestHandler = async ({ cookies }) => {
	const { provider, accessToken } = getSession(cookies);
	if (!accessToken) error(401, 'Not signed in');

	const history = await orError(provider.getHistory(accessToken));
	const ids = history
		.filter((item) => item.tmdb)
		.map((item) => (item.type === 'movie' ? 'm_' : 't_') + item.tmdb);

	// Opening several titles in a row does not download the whole history again.
	return json(ids, { headers: { 'cache-control': 'private, max-age=300' } });
};
