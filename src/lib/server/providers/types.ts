import type { EpisodeProgress, HistoryItem, MediaItem, ShowWithSeasons, User } from '$lib/types';

export type Tokens = { access_token: string; refresh_token: string; expires_in?: number };

export type Session = { accessToken?: string; refreshToken?: string };

export interface Provider {
	/** How long the refresh token lives, in seconds. */
	refreshTokenMaxAge: number;
	authorizeUrl(state: string, codeChallenge: string): string;
	exchangeCode(code: string, codeVerifier: string): Promise<Tokens>;
	refresh(refreshToken: string): Promise<Tokens>;
	revoke(session: Session): Promise<void>;

	getUser(token: string): Promise<User>;
	/** Every watched movie and show, one entry per title. */
	getHistory(token: string): Promise<HistoryItem[]>;
	search(query: string, token?: string): Promise<MediaItem[]>;
	getMovie(id: string, token: string): Promise<MediaItem>;
	getShow(id: string, token: string): Promise<ShowWithSeasons>;
	/** null when the show has no such season. */
	getSeason(
		id: string,
		season: number,
		token: string
	): Promise<{ item: MediaItem; episodes: EpisodeProgress[] } | null>;
	/** null when the episode does not exist or has not aired. */
	getEpisode(id: string, season: number, episode: number, token: string): Promise<MediaItem | null>;
}
