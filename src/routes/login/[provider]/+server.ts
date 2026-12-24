import { isProviderId } from '$lib/providers';
import { startLogin } from '$lib/server/oauth';
import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Someone already signed in keeps their session: /authorized sends them home.
export const GET: RequestHandler = async ({ params, cookies }) => {
	if (!isProviderId(params.provider)) error(404, 'Not found');

	redirect(303, await startLogin(cookies, params.provider));
};
