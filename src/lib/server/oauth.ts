import type { ProviderId } from '$lib/providers';
import type { Cookies } from '@sveltejs/kit';
import { providers } from './providers';

const NAME = 'oauth_login';
const OPTIONS = { httpOnly: true, secure: true, sameSite: 'lax', path: '/' } as const;

const base64url = (bytes: Uint8Array) =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replaceAll('=', '');

const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

/** Remembers the attempt in a short-lived cookie and returns the provider's sign-in page. */
export async function startLogin(cookies: Cookies, provider: ProviderId) {
	const state = random();
	const verifier = random();
	cookies.set(NAME, [provider, state, verifier].join('.'), { ...OPTIONS, maxAge: 60 * 15 });

	const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
	return providers[provider].authorizeUrl(state, base64url(new Uint8Array(hash)));
}

/** The PKCE verifier, or undefined if this browser did not start this login. */
export function finishLogin(cookies: Cookies, provider: ProviderId, state: string | null) {
	const [savedProvider, savedState, verifier] = cookies.get(NAME)?.split('.') ?? [];
	cookies.delete(NAME, { path: '/' });
	if (savedProvider === provider && savedState && savedState === state) return verifier;
}
