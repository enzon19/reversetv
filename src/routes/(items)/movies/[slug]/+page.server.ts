import { orError, requireSession } from '$lib/server/session';

export async function load({ params, cookies, parent }) {
	const { provider, token } = await requireSession({ cookies, parent });
	return { item: await orError(provider.getMovie(params.slug, token)) };
}
