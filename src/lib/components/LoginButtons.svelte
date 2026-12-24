<script lang="ts">
	import { Button } from '$lib/elements/ui/button';
	import { PROVIDERS, type ProviderId } from '$lib/providers';

	// Trakt's red is already the primary color of the site.
	const colors: Partial<Record<ProviderId, string>> = {
		wetrakr: 'bg-[#676BFF] text-white hover:bg-[#676BFF]/90'
	};

	const ids = Object.keys(PROVIDERS) as ProviderId[];
</script>

{#each ids as id}
	<Button href="/login/{id}" class={colors[id]} data-sveltekit-reload
		>Continue with {PROVIDERS[id].name}</Button
	>
{/each}
