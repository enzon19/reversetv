import { getSession, orError } from '$lib/server/session';
import lodash from 'lodash';
import type { PageServerLoad } from './$types';

// More than the widest grid shows.
const MAX_ITEMS = 24;

export const load: PageServerLoad = async ({ parent, cookies }) => {
	const { user } = await parent();
	const { provider, accessToken } = getSession(cookies);
	if (!user || !accessToken) return { recent: [], random: [] };

	// Without a title and a TMDB id there is nothing to show in a poster.
	const history = (await orError(provider.getHistory(accessToken))).filter(
		(item) => item.title || item.tmdb
	);

	return {
		recent: lodash
			.orderBy(history, (item) => Date.parse(item.lastWatchedAt ?? '') || 0, 'desc')
			.slice(0, MAX_ITEMS),
		random: lodash.sampleSize(history, MAX_ITEMS)
	};
};
