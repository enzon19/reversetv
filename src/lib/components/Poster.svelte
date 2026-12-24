<script lang="ts">
	import { PUBLIC_TMDB_KEY } from '$env/static/public';
	import { Skeleton } from '$lib/elements/ui/skeleton';
	import type { MediaType } from '$lib/types';
	import { DateTime } from 'luxon';

	let {
		title,
		id,
		type,
		href,
		date,
		src
	}: {
		title?: string;
		/** TMDB id, used to find what is missing: the poster, the title or both. */
		id?: string | number;
		type: MediaType;
		href?: string;
		date?: string;
		src?: string;
	} = $props();

	type Details = { title?: string; src: string };

	const PLACEHOLDER = '/placeholder.png';

	/** A single request, whether or not the title is missing too. */
	async function loadDetails(
		id: string | number | undefined,
		type: MediaType,
		needsTitle: boolean
	): Promise<Details> {
		if (!id) return { src: PLACEHOLDER };

		try {
			const path = `${type === 'show' ? 'tv' : 'movie'}/${id}`;
			const res = await fetch(
				'https://api.themoviedb.org/3/' +
					(needsTitle ? `${path}?language=en-US` : `${path}/images?language=en`),
				{
					headers: { accept: 'application/json', Authorization: 'Bearer ' + PUBLIC_TMDB_KEY }
				}
			);
			const data = await res.json();
			const poster = needsTitle ? data.poster_path : data.posters?.[0]?.file_path;

			return {
				title: data.title ?? data.name,
				src: poster ? 'https://image.tmdb.org/t/p/w200' + poster : PLACEHOLDER
			};
		} catch {
			return { src: PLACEHOLDER };
		}
	}

	let details: Promise<Details> | undefined = $state();
	$effect(() => {
		const needsTitle = title === undefined;
		details = src && !needsTitle ? undefined : loadDetails(id, type, needsTitle);
	});
</script>

{#snippet poster(url: string, alt?: string)}
	<img src={url} {alt} class="aspect-[2/3] w-full object-cover" />
{/snippet}

{#snippet loading()}
	<div class="aspect-[2/3] w-full">
		<Skeleton class="bg-primary/40 h-full w-full" />
	</div>
{/snippet}

<a
	{href}
	class="flex flex-col items-center gap-2 {href
		? 'transition-all duration-300 sm:hover:scale-105'
		: ''}"
>
	{#if src}
		{@render poster(src, title)}
	{:else if details}
		{#await details}
			{@render loading()}
		{:then loaded}
			{@render poster(loaded.src, title ?? loaded.title)}
		{/await}
	{:else}
		{@render loading()}
	{/if}
	<div class="flex w-full flex-col gap-0.5 text-center">
		<span class="truncate px-2 font-medium text-ellipsis text-neutral-800 dark:text-neutral-100">
			{#if title !== undefined}
				{title}
			{:else if details}
				{#await details}&nbsp;{:then loaded}{loaded.title ?? 'Unknown title'}{/await}
			{:else}
				&nbsp;
			{/if}
		</span>
		{#if date}
			<span class="text-xs text-neutral-600 dark:text-neutral-400">
				{DateTime.fromISO(date).toLocaleString({ timeStyle: 'short', dateStyle: 'short' })}
			</span>
		{/if}
	</div>
</a>
