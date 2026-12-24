import { clearSession, getSession } from '$lib/server/session';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ cookies }) => {
	const { provider, accessToken, refreshToken } = getSession(cookies);

	try {
		await provider.revoke({ accessToken, refreshToken });
	} catch (e) {
		// The user still leaves this site, even if the service did not answer.
		console.error('Token revoke failed:', e);
	}

	clearSession(cookies);
	return new Response('Success');
};
