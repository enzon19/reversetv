// Safe to import from the browser: no keys here.
export const PROVIDERS = {
	trakt: { name: 'Trakt', site: 'https://trakt.tv', example: '/movies/the-matrix-1999' },
	wetrakr: { name: 'WeTrakr', site: 'https://wetrakr.com', example: '/movies/483' }
} as const;

export type ProviderId = keyof typeof PROVIDERS;

export function isProviderId(value: unknown): value is ProviderId {
	return typeof value === 'string' && Object.hasOwn(PROVIDERS, value);
}
