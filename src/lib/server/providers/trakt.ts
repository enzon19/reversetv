import { TRAKT_SECRET } from '$env/static/private';
import { PUBLIC_HOSTNAME, PUBLIC_TRAKT_ID } from '$env/static/public';
import type { HistoryItem, MediaItem, MediaType } from '$lib/types';
import { request, USER_AGENT } from './http';
import type { Provider, Tokens } from './types';

const API = 'https://api.trakt.tv';
const REDIRECT_URI = PUBLIC_HOSTNAME + '/authorized';

type TraktItem = {
	title: string;
	year: number;
	ids: { trakt: number; slug: string; tmdb?: number };
};

type TraktWatched = { last_watched_at: string; movie?: TraktItem; show?: TraktItem };

type TraktProgress = {
	seasons: {
		number: number;
		aired: number;
		completed: number;
		episodes: { number: number; completed: boolean; last_watched_at: string | null }[];
	}[];
};

function headers(token?: string): Record<string, string> {
	return {
		'Content-Type': 'application/json',
		'User-Agent': USER_AGENT,
		'trakt-api-version': '2',
		'trakt-api-key': PUBLIC_TRAKT_ID,
		...(token && { Authorization: 'Bearer ' + token })
	};
}

const get = (path: string, token?: string) =>
	request('Trakt', API + path, { headers: headers(token) });

const post = (path: string, body: Record<string, unknown>) =>
	request('Trakt', API + path, {
		method: 'POST',
		headers: headers(),
		body: JSON.stringify({ client_id: PUBLIC_TRAKT_ID, client_secret: TRAKT_SECRET, ...body })
	});

const toItem = (type: MediaType, { title, year, ids }: TraktItem): MediaItem => ({
	id: ids.slug,
	type,
	title,
	year,
	tmdb: ids.tmdb
});

async function getWatched(type: MediaType, token: string): Promise<HistoryItem[]> {
	const all: HistoryItem[] = [];

	for (let page = 1; ; page++) {
		const res = await get(`/users/me/watched/${type}s?page=${page}&limit=100`, token);
		const rows: TraktWatched[] = await res.json();
		for (const row of rows) {
			all.push({ ...toItem(type, row[type]!), lastWatchedAt: row.last_watched_at });
		}

		const pageCount = Number(res.headers.get('x-pagination-page-count'));
		if (page >= pageCount || rows.length === 0) return all;
	}
}

async function getItem(type: MediaType, slug: string): Promise<MediaItem> {
	const res = await get(`/${type}s/${encodeURIComponent(slug)}`);
	return toItem(type, await res.json());
}

async function getProgress(slug: string, token: string): Promise<TraktProgress> {
	const path = `/shows/${encodeURIComponent(slug)}/progress/watched`;
	return (await get(path + '?specials=true&count_specials=false', token)).json();
}

export const trakt: Provider = {
	refreshTokenMaxAge: 60 * 60 * 24 * 365,

	authorizeUrl(state) {
		const params = new URLSearchParams({
			client_id: PUBLIC_TRAKT_ID,
			redirect_uri: REDIRECT_URI,
			response_type: 'code',
			state
		});
		return 'https://trakt.tv/oauth/authorize?' + params;
	},

	async exchangeCode(code): Promise<Tokens> {
		const body = { code, redirect_uri: REDIRECT_URI, grant_type: 'authorization_code' };
		return (await post('/oauth/token', body)).json();
	},

	async refresh(refresh_token): Promise<Tokens> {
		const body = { refresh_token, redirect_uri: REDIRECT_URI, grant_type: 'refresh_token' };
		return (await post('/oauth/token', body)).json();
	},

	async revoke({ accessToken }) {
		if (accessToken) await post('/oauth/revoke', { token: accessToken });
	},

	async getUser(token) {
		const { user } = await (await get('/users/settings', token)).json();
		return { provider: 'trakt', username: user.username, avatar: user.images?.avatar?.full };
	},

	async getHistory(token) {
		const [movies, shows] = await Promise.all([
			getWatched('movie', token),
			getWatched('show', token)
		]);
		return [...movies, ...shows];
	},

	async search(query) {
		const res = await get('/search/movie,show?query=' + encodeURIComponent(query));
		const results: { type: MediaType; movie?: TraktItem; show?: TraktItem }[] = await res.json();
		return results.map((result) => toItem(result.type, result[result.type]!));
	},

	getMovie: (slug) => getItem('movie', slug),

	async getShow(slug, token) {
		const [item, progress] = await Promise.all([getItem('show', slug), getProgress(slug, token)]);
		return {
			...item,
			seasons: progress.seasons.map(({ number, aired, completed }) => ({
				number,
				aired,
				completed
			}))
		};
	},

	async getSeason(slug, seasonNumber, token) {
		const { seasons } = await getProgress(slug, token);
		const season = seasons.find((e) => e.number === seasonNumber);
		if (!season) return null;

		return {
			item: await getItem('show', slug),
			episodes: season.episodes.map((e) => ({
				number: e.number,
				completed: e.completed,
				lastWatchedAt: e.last_watched_at ?? undefined
			}))
		};
	},

	async getEpisode(slug, seasonNumber, episodeNumber, token) {
		const { seasons } = await getProgress(slug, token);
		const season = seasons.find((e) => e.number === seasonNumber);
		if (!season || episodeNumber < 1 || episodeNumber > season.aired) return null;
		return getItem('show', slug);
	}
};
