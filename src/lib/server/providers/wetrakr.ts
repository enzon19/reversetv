import { WETRAKR_CLIENT_ID, WETRAKR_CLIENT_SECRET } from '$env/static/private';
import { PUBLIC_HOSTNAME } from '$env/static/public';
import type { HistoryItem, MediaItem, MediaType } from '$lib/types';
import { ProviderError, request, USER_AGENT } from './http';
import type { Provider, Tokens } from './types';

// Docs: https://api.wetrakr.com
const API = 'https://api.wetrakr.com';
const REDIRECT_URI = PUBLIC_HOSTNAME + '/authorized/wetrakr';

// WeTrakr leaves out empty values, so almost everything is optional.
type ExternalIds = { tmdb?: number };

type WeTrakrItem = {
	id: number;
	type: MediaType;
	title: string;
	ids?: ExternalIds;
	poster_path?: string;
	release_date?: string;
	first_air_date?: string;
};

// Only comes with extended=interactions, even though the docs examples show it without.
type Tracking<T> = { interactions?: { user?: { tracking?: { last?: T } } } };

type Episode = { number: number; air_date?: string; air_datetime?: string };

type ShowTree = WeTrakrItem & {
	seasons?: { id: number; number: number; episodes?: Episode[] }[];
};

type SeasonState = { number: number } & Tracking<{
	episodes_watched?: number;
	episodes?: { watched?: boolean }[];
}>;

type EpisodeState = Episode &
	Tracking<{
		status?: string;
		watched_count?: number;
		last_watched_at?: string;
		tracked_at?: string;
		last_watched_unknown?: boolean;
	}>;

type WatchedMovieRow = { id: number; ids?: ExternalIds; last_watched_at?: string };
type WatchedEpisodeRow = { show_id: number; show_ids?: ExternalIds; last_watched_at?: string };

function headers(token?: string): Record<string, string> {
	return {
		'Content-Type': 'application/json',
		'User-Agent': USER_AGENT,
		'wetrakr-api-version': '1',
		'wetrakr-api-key': WETRAKR_CLIENT_ID,
		...(token && { Authorization: 'Bearer ' + token })
	};
}

const get = (path: string, token?: string) =>
	request('WeTrakr', API + path, { headers: headers(token) });

const post = (path: string, body: Record<string, unknown>, token?: string) =>
	request('WeTrakr', API + path, {
		method: 'POST',
		headers: headers(token),
		body: JSON.stringify(body)
	});

function toItem(type: MediaType, item: WeTrakrItem): MediaItem {
	const date = item.release_date ?? item.first_air_date;
	const poster = item.poster_path;
	return {
		id: String(item.id),
		type,
		title: item.title,
		year: date ? Number(date.slice(0, 4)) : undefined,
		tmdb: item.ids?.tmdb,
		// Titles that are not on TMDB carry a complete URL.
		poster: poster?.startsWith('/') ? 'https://image.tmdb.org/t/p/w200' + poster : poster
	};
}

/**
 * Compact lists: small rows without titles, 5,000 per page instead of 100.
 * It keeps the number of requests low even for large libraries.
 */
async function getWatched<T>(target: 'movies' | 'episodes', token: string): Promise<T[]> {
	const all: T[] = [];
	let after: string | null = null;

	do {
		const params = new URLSearchParams({ compact: 'true', limit: '5000' });
		if (after) params.set('after', after);
		const res = await get(`/sync/tracking/watched/${target}?${params}`, token);
		for (const row of (await res.json()) as T[]) all.push(row);
		after = res.headers.get('x-pagination-next');
	} while (after);

	return all;
}

/** WeTrakr ids are numbers. Fail before the request for anything else, like a Trakt slug. */
function assertId(id: string) {
	if (!/^\d+$/.test(id)) {
		throw new ProviderError('This is not a WeTrakr address. Try searching for the title.', 404);
	}
}

/** The show with all its seasons and episodes, in a single request. */
async function getShowTree(id: string, token: string): Promise<ShowTree> {
	assertId(id);
	return (await get(`/shows/${id}?append=episodes`, token)).json();
}

function hasAired({ air_datetime, air_date }: Episode) {
	const date = air_datetime ?? air_date;
	return !!date && Date.parse(date) <= Date.now();
}

export const wetrakr: Provider = {
	refreshTokenMaxAge: 60 * 60 * 24 * 180,

	authorizeUrl(state, codeChallenge) {
		const params = new URLSearchParams({
			client_id: WETRAKR_CLIENT_ID,
			redirect_uri: REDIRECT_URI,
			code_challenge: codeChallenge,
			code_challenge_method: 'S256',
			state
		});
		return `${API}/oauth/authorize?${params}`;
	},

	async exchangeCode(code, code_verifier): Promise<Tokens> {
		const body = {
			client_id: WETRAKR_CLIENT_ID,
			client_secret: WETRAKR_CLIENT_SECRET,
			code,
			code_verifier
		};
		return (await post('/oauth/token', body)).json();
	},

	async refresh(refresh_token): Promise<Tokens> {
		return (await post('/oauth/token/refresh', { refresh_token })).json();
	},

	async revoke({ accessToken, refreshToken }) {
		if (accessToken && refreshToken) {
			await post('/oauth/logout', { refresh_token: refreshToken }, accessToken);
		}
	},

	async getUser(token) {
		const { info, images } = await (await get('/account/settings', token)).json();
		const avatar: string | undefined = images?.avatar;
		return {
			provider: 'wetrakr',
			username: info.username,
			avatar: avatar && (avatar.startsWith('http') ? avatar : `${API}/uploads/avatars/${avatar}`)
		};
	},

	async getHistory(token) {
		// Shows come from the watched episodes because the watched list of shows
		// leaves out the ones in progress, on hold or dropped.
		const [movies, episodes] = await Promise.all([
			getWatched<WatchedMovieRow>('movies', token),
			getWatched<WatchedEpisodeRow>('episodes', token)
		]);

		const shows = new Map<number, HistoryItem>();
		for (const { show_id, show_ids, last_watched_at } of episodes) {
			const show = shows.get(show_id);
			if (!show) {
				shows.set(show_id, {
					id: String(show_id),
					type: 'show',
					tmdb: show_ids?.tmdb,
					lastWatchedAt: last_watched_at
				});
			} else if (last_watched_at && last_watched_at > (show.lastWatchedAt ?? '')) {
				show.lastWatchedAt = last_watched_at;
			}
		}

		return [
			...movies.map(
				({ id, ids, last_watched_at }): HistoryItem => ({
					id: String(id),
					type: 'movie',
					tmdb: ids?.tmdb,
					lastWatchedAt: last_watched_at
				})
			),
			...shows.values()
		];
	},

	async search(query, token) {
		const params = new URLSearchParams({ q: query, filter_type: 'media' });
		const results: WeTrakrItem[] = await (await get('/search?' + params, token)).json();
		return results.map((item) => toItem(item.type, item));
	},

	async getMovie(id, token) {
		assertId(id);
		return toItem('movie', await (await get('/movies/' + id, token)).json());
	},

	async getShow(id, token) {
		assertId(id);
		const [show, states] = await Promise.all([
			getShowTree(id, token),
			get(`/shows/${id}/seasons?extended=interactions`, token).then(
				(res) => res.json() as Promise<SeasonState[]>
			)
		]);
		const stateByNumber = new Map(states.map((state) => [state.number, state]));

		return {
			...toItem('show', show),
			seasons: (show.seasons ?? [])
				.map(({ number, episodes = [] }) => {
					const last = stateByNumber.get(number)?.interactions?.user?.tracking?.last;
					return {
						number,
						aired: episodes.filter(hasAired).length,
						completed:
							last?.episodes_watched ?? last?.episodes?.filter((e) => e.watched).length ?? 0
					};
				})
				.filter(({ aired, completed }) => aired > 0 || completed > 0)
		};
	},

	async getSeason(id, seasonNumber, token) {
		const show = await getShowTree(id, token);
		const season = show.seasons?.find((e) => e.number === seasonNumber);
		if (!season) return null;

		const res = await get(`/seasons/${season.id}/episodes?extended=interactions`, token);
		const episodes: EpisodeState[] = await res.json();

		return {
			item: toItem('show', show),
			episodes: episodes
				.map((episode) => {
					const last = episode.interactions?.user?.tracking?.last;
					return {
						number: episode.number,
						aired: hasAired(episode),
						completed: last?.status === 'watched' || !!last?.watched_count,
						lastWatchedAt: last?.last_watched_unknown
							? undefined
							: (last?.last_watched_at ?? last?.tracked_at)
					};
				})
				.filter(({ aired, completed }) => aired || completed)
				.map(({ aired, ...episode }) => episode)
		};
	},

	async getEpisode(id, seasonNumber, episodeNumber, token) {
		const show = await getShowTree(id, token);
		const episode = show.seasons
			?.find((e) => e.number === seasonNumber)
			?.episodes?.find((e) => e.number === episodeNumber);
		return episode && hasAired(episode) ? toItem('show', show) : null;
	}
};
