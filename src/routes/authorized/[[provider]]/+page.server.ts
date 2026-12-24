import { isProviderId } from '$lib/providers';
import { finishLogin } from '$lib/server/oauth';
import { providers } from '$lib/server/providers';
import { setSession } from '$lib/server/session';
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Trakt comes back to /authorized and WeTrakr to /authorized/wetrakr.
export const load: PageServerLoad = async ({ url, params, cookies, parent }) => {
	const provider = params.provider ?? 'trakt';
	if (!isProviderId(provider)) error(404, 'Not found');

	const { user } = await parent();
	if (user) redirect(303, '/');

	const verifier = finishLogin(cookies, provider, url.searchParams.get('state'));

	const denied = url.searchParams.get('error_description') || url.searchParams.get('error');
	if (denied) return { error: denied };

	const code = url.searchParams.get('code');
	if (!code) return { error: 'Code not found' };
	if (!verifier) return { error: 'This login has expired. Please, try again.' };

	try {
		setSession(cookies, provider, await providers[provider].exchangeCode(code, verifier));
	} catch (e) {
		console.error('Login failed:', e);
		return { error: e instanceof Error ? e.message : 'Unknown error' };
	}

	redirect(303, '/');
};
