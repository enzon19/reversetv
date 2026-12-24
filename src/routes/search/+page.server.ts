import { getSession, orError } from '$lib/server/session';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url, cookies, parent }) => {
	const query = url.searchParams.get('q')?.trim();
	if (!query) return { query, results: [] };

	await parent(); // refreshes an expired token
	const { provider, accessToken } = getSession(cookies);

	return { query, results: await orError(provider.search(query, accessToken)) };
};
