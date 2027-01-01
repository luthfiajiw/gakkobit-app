<script lang="ts">
	import { viewportReveal } from '$lib/actions/viewport-reveal';
	import * as Accordion from '$lib/components/ui/accordion';
	import lantern from '$lib/assets/images/landing-lantern.svg';

	let { free }: { free: boolean } = $props();
</script>

<section class="landing-reveal border-t border-foreground/15" use:viewportReveal={{ once: true }}>
	<div
		class="mx-auto grid max-w-7xl gap-6 px-5 py-12 sm:px-10 sm:py-16 md:grid-cols-[1fr_2fr] md:gap-12"
	>
		<div
			class="flex items-center justify-between gap-4 md:flex-col md:items-start md:justify-start"
		>
			<h2 class="text-3xl font-extrabold tracking-tight sm:text-4xl">
				Masih ada <span class="text-primary">pertanyaan?</span>
			</h2>
			<img src={lantern} alt="" width="120" height="108" class="w-20 md:w-30" loading="lazy" />
		</div>
		<Accordion.Root type="single" value="access">
			<Accordion.Item value="access">
				<Accordion.Trigger>
					<span class="text-base font-bold">Berapa lama akses paket berlaku?</span>
				</Accordion.Trigger>
				<Accordion.Content>
					<p class="leading-relaxed text-muted-foreground">
						{free
							? 'Kamu bisa mengakses paket ini secara gratis tanpa batas waktu.'
							: 'Sekali bayar untuk akses selamanya, termasuk pembaruan materi. Tidak ada biaya langganan bulanan.'}
					</p>
				</Accordion.Content>
			</Accordion.Item>
			{#if !free}
				<Accordion.Item value="simulation">
					<Accordion.Trigger>
						<span class="text-base font-bold">Apa yang terjadi saat simulasi pembayaran?</span>
					</Accordion.Trigger>
					<Accordion.Content>
						Kamu bisa mencoba memilih metode pembayaran dan melihat ringkasan pesanan. Simulasi
						tidak menagih biaya atau mengaktifkan paket.
					</Accordion.Content>
				</Accordion.Item>
			{/if}
			<Accordion.Item value="devices">
				<Accordion.Trigger>
					<span class="text-base font-bold">Bisa belajar lewat ponsel?</span>
				</Accordion.Trigger>
				<Accordion.Content>
					Bisa. Progresmu tersimpan di akun yang sama, jadi kamu bisa melanjutkan belajar dari
					ponsel, tablet, atau laptop.
				</Accordion.Content>
			</Accordion.Item>
			<Accordion.Item value="help">
				<Accordion.Trigger>
					<span class="text-base font-bold">Siapa yang bisa membantu kalau aku kesulitan?</span>
				</Accordion.Trigger>
				<Accordion.Content>
					Kamu bisa bertanya kepada AI Sensei tentang tata bahasa, kosakata, kanji, dan contoh
					penggunaannya kapan saja.
				</Accordion.Content>
			</Accordion.Item>
			{#if !free}
				<Accordion.Item value="refund">
					<Accordion.Trigger>
						<span class="text-base font-bold">Bagaimana cara klaim garansi 7 hari?</span>
					</Accordion.Trigger>
					<Accordion.Content>
						Jika materi tidak cocok, hubungi tim dukungan lewat WhatsApp atau email dalam 7 hari
						sejak pembelian untuk meminta pengembalian dana penuh.
					</Accordion.Content>
				</Accordion.Item>
			{/if}
		</Accordion.Root>
	</div>
</section>
