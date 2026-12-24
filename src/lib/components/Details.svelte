<script lang="ts">
	import { page } from '$app/state';
	import { Button } from '$lib/elements/ui/button';
	import { PROVIDERS } from '$lib/providers';
	import type { MediaItem, User } from '$lib/types';
	import type { Snippet } from 'svelte';

	let { item, user, children }: { item: MediaItem; user: User; children?: Snippet } = $props();

	const { name, site } = $derived(PROVIDERS[user.provider]);
</script>

<svelte:head>
	<title>{item.title} - ReverseTV</title>
</svelte:head>

<div class="flex flex-col gap-2 sm:container">
	<div class="flex flex-col items-center justify-between gap-1.5 md:flex-row">
		<h1 class="text-center text-3xl font-black sm:text-left">
			{item.title}{item.year ? ` (${item.year})` : ''}
		</h1>
		<!-- Both services use the same paths as this site -->
		<Button href={site + page.url.pathname} target="_blank" class="w-max">Open in {name}</Button>
	</div>
	{@render children?.()}
</div>
