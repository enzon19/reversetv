<script lang="ts">
	import { PUBLIC_HOSTNAME } from '$env/static/public';

	import * as Alert from '$lib/elements/ui/alert/index';

	import Bulb from '~icons/ion/bulb';

	import LoginButtons from '$lib/components/LoginButtons.svelte';
	import PosterGrid from '$lib/components/PosterGrid.svelte';
	import { PROVIDERS } from '$lib/providers';

	let { data } = $props();
	let { user, recent, random } = data;

	const host = PUBLIC_HOSTNAME.replace(/https?:\/\//, '');
</script>

<svelte:head>
	<title>ReverseTV for Trakt and WeTrakr</title>
</svelte:head>

{#if user}
	{@const { site, example } = PROVIDERS[user.provider]}
	{@const siteHost = site.replace('https://', '')}
	<Alert.Root class="mx-auto mb-2 max-w-max bg-yellow-600/15">
		<Bulb class="size-4 outline-hidden" />
		<Alert.Title class="font-semibold">Tip</Alert.Title>
		<Alert.Description
			>You can change any <strong>{siteHost}</strong> url to
			<strong>{host}</strong>
			to know about the connections of that movie or show and your history.<br /><strong
				>For example</strong
			>:
			<code>{siteHost}{example}</code> =>
			<code>{host}{example}</code>
		</Alert.Description>
	</Alert.Root>
	<div class="flex flex-col gap-2">
		<h2 class="text-center text-2xl font-semibold sm:text-left">Last Watched</h2>
		<PosterGrid data={recent} limit="dynamic" />
	</div>
	<div class="flex flex-col gap-2">
		<div class="flex flex-col gap-1">
			<h2 class="text-center text-2xl font-semibold sm:text-left">Random Items Watched</h2>
			<span
				class="sm:mx-right mx-auto block w-full text-center text-sm font-normal sm:inline sm:text-left"
				>powered by <a href="https://randomtv.enzon19.com" class="underline" target="_blank"
					>RandomTV for Trakt</a
				></span
			>
		</div>
		<PosterGrid data={random} limit="dynamic" />
	</div>
{:else}
	<h2 class="container mx-auto mt-2 text-center text-3xl font-extrabold">
		To start, please continue with Trakt or WeTrakr.
	</h2>
	<div class="mx-auto mt-2 text-center text-neutral-800 lg:w-[50%] dark:text-neutral-400">
		Connect your account to discover other roles that each actor in a movie or series has had in
		other productions based on your history.
	</div>
	<div class="mx-auto flex flex-col gap-2 sm:flex-row"><LoginButtons /></div>
	<h3 class="text-center text-xl font-bold">
		It's simple: just click a movie or show and see the results.
	</h3>
	<img
		src="https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExNHc2ZXJ4MTB1dXU4bmUzaXg1ZzFudHNnOG01dXc2ODI1MTlxczV5bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/6l8WvqAfhPfGuOA2O9/giphy.gif"
		class="dark:drop-shadow-primary/20 mx-auto max-h-92 w-min dark:drop-shadow-[0_0_25px_rgba(0,0,0,0.25)]"
		alt="How to use ReverseTV"
	/>
{/if}
