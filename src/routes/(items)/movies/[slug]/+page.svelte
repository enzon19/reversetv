<script>
	import Results from '$lib/components/Results.svelte';
	import Details from '$lib/components/Details.svelte';

	let { data } = $props();
	let { user, item } = data;
	const type = 'movies';
</script>

<Details {item} {user}>
	<Results {user} {type} {item} />
</Details>
