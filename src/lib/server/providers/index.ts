import type { ProviderId } from '$lib/providers';
import { trakt } from './trakt';
import type { Provider } from './types';
import { wetrakr } from './wetrakr';

export const providers: Record<ProviderId, Provider> = { trakt, wetrakr };
