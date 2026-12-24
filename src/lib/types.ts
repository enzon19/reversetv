import type { ProviderId } from './providers';

export type User = {
	provider: ProviderId;
	username: string;
	avatar?: string;
};

export type MediaType = 'movie' | 'show';

export type MediaItem = {
	/** What goes in our URLs: Trakt slug or WeTrakr id. */
	id: string;
	type: MediaType;
	/** Missing when the provider's history has only ids; Poster then gets it from TMDB. */
	title?: string;
	year?: number;
	tmdb?: number;
	poster?: string;
};

export type HistoryItem = MediaItem & { lastWatchedAt?: string };

export type SeasonProgress = { number: number; aired: number; completed: number };

export type EpisodeProgress = { number: number; completed: boolean; lastWatchedAt?: string };

export type ShowWithSeasons = MediaItem & { seasons: SeasonProgress[] };
