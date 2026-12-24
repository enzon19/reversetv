export const USER_AGENT = 'ReverseTV/0.2.0';

export class ProviderError extends Error {
	constructor(
		message: string,
		public status: number
	) {
		super(message);
	}
}

export async function request(provider: string, url: string | URL, init?: RequestInit) {
	const res = await fetch(url, init);
	if (!res.ok) {
		const body = await res.json().catch(() => null);
		const detail = body?.error_description || body?.message || body?.error;
		throw new ProviderError(
			typeof detail === 'string' ? detail : `${provider} error: ${res.status}`,
			res.status
		);
	}
	return res;
}
