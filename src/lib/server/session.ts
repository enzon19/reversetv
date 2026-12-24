import { isProviderId, type ProviderId } from '$lib/providers';
import type { User } from '$lib/types';
import { error, isHttpError, isRedirect, redirect, type Cookies } from '@sveltejs/kit';
import { providers } from './providers';
import { ProviderError } from './providers/http';
import type { Tokens } from './providers/types';

const COOKIE = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const;
const WEEK = 60 * 60 * 24 * 7;

/** There is a single session: one provider and its pair of tokens. */
export function getSession(cookies: Cookies) {
	const id = cookies.get('provider');
	// Sessions from before WeTrakr have no provider cookie.
	const providerId: ProviderId = isProviderId(id) ? id : 'trakt';
	return {
		providerId,
		provider: providers[providerId],
		accessToken: cookies.get('access_token'),
		refreshToken: cookies.get('refresh_token')
	};
}

export function setSession(cookies: Cookies, providerId: ProviderId, tokens: Tokens) {
	const { refreshTokenMaxAge } = providers[providerId];
	cookies.set('provider', providerId, { ...COOKIE, maxAge: refreshTokenMaxAge });
	cookies.set('refresh_token', tokens.refresh_token, { ...COOKIE, maxAge: refreshTokenMaxAge });
	cookies.set('access_token', tokens.access_token, {
		...COOKIE,
		maxAge: tokens.expires_in || WEEK
	});
}

export function clearSession(cookies: Cookies) {
	for (const name of ['provider', 'access_token', 'refresh_token']) {
		cookies.delete(name, { path: '/' });
	}
}

const isRejected = (e: unknown) => e instanceof ProviderError && [400, 401].includes(e.status);

/** The signed-in user, refreshing the tokens when they have expired. */
export async function loadUser(cookies: Cookies): Promise<User | undefined> {
	const { provider, providerId, accessToken, refreshToken } = getSession(cookies);

	if (accessToken) {
		try {
			return await provider.getUser(accessToken);
		} catch (e) {
			// Only a rejected token is worth a refresh, not an outage or a rate limit.
			if (!(e instanceof ProviderError && e.status === 401)) {
				console.error('Failed to fetch user:', e);
				return;
			}
		}
	}

	if (!refreshToken) return;

	try {
		const tokens = await provider.refresh(refreshToken);
		setSession(cookies, providerId, tokens);
		return await provider.getUser(tokens.access_token);
	} catch (e) {
		console.error('Token refresh failed:', e);
		if (isRejected(e)) clearSession(cookies);
	}
}

/**
 * Provider and token for a page that needs a user.
 * Waits for the layout, which is what refreshes an expired token.
 */
export async function requireSession({
	cookies,
	parent
}: {
	cookies: Cookies;
	parent: () => Promise<{ user?: User }>;
}) {
	const { user } = await parent();
	const { provider, accessToken } = getSession(cookies);
	if (!user || !accessToken) redirect(303, '/');
	return { provider, token: accessToken };
}

/** Turns a provider failure into an error page with its message. */
export async function orError<T>(promise: Promise<T>): Promise<T> {
	try {
		return await promise;
	} catch (e) {
		if (isRedirect(e) || isHttpError(e)) throw e;
		console.error(e);
		if (e instanceof ProviderError) {
			error([404, 429].includes(e.status) ? e.status : 502, e.message);
		}
		error(502, 'Could not reach the service. Please, try again.');
	}
}
