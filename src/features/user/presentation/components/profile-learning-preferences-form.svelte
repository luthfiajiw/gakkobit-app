<script lang="ts">
	import { enhance } from '$app/forms';
	import * as Card from '$lib/components/ui/card/index.js';
	import * as Field from '$lib/components/ui/field/index.js';
	import { Button } from '$lib/components/ui/button/index.js';
	import { Input } from '$lib/components/ui/input/index.js';
	import { Badge } from '$lib/components/ui/badge/index.js';
	import * as Select from '$lib/components/ui/select';
	import {
		Check,
		Clock,
		Compass,
		Flame,
		Globe,
		LoaderCircle,
		Mail,
		Sparkles,
		Volume2
	} from '@lucide/svelte';
	import { saveSoundEffects, soundEffectsEnabled } from '$lib/sound-effects';
	import { cn } from '$lib/utils.js';
	import type {
		DailyXpGoalOption,
		UserProfileData
	} from '../../domain/entities/user-profile.entity';

	interface Props {
		profile: UserProfileData;
	}

	const XP_GOAL_PRESETS: {
		value: DailyXpGoalOption;
		title: string;
		description: string;
	}[] = [
		{ value: 10, title: 'Santai', description: 'Cocok untuk menjaga kebiasaan ringan' },
		{ value: 20, title: 'Reguler', description: 'Rekomendasi belajar konsisten setiap hari' },
		{ value: 50, title: 'Serius', description: 'Progres kosakata & materi lebih cepat' },
		{ value: 100, title: 'Intensif', description: 'Persiapan ujian JLPT dengan ritme tinggi' }
	];

	const PRESET_TIMEZONES: { value: string; label: string }[] = [
		{ value: 'Asia/Jakarta', label: 'WIB — Asia/Jakarta (UTC+7)' },
		{ value: 'Asia/Makassar', label: 'WITA — Asia/Makassar (UTC+8)' },
		{ value: 'Asia/Jayapura', label: 'WIT — Asia/Jayapura (UTC+9)' },
		{ value: 'Asia/Tokyo', label: 'JST — Asia/Tokyo (UTC+9)' },
		{ value: 'Asia/Singapore', label: 'SGT — Asia/Singapore (UTC+8)' },
		{ value: 'Asia/Kuala_Lumpur', label: 'MYT — Asia/Kuala_Lumpur (UTC+8)' },
		{ value: 'Asia/Seoul', label: 'KST — Asia/Seoul (UTC+9)' },
		{ value: 'Australia/Sydney', label: 'AEST — Australia/Sydney' },
		{ value: 'Europe/London', label: 'GMT/BST — Europe/London' },
		{ value: 'America/New_York', label: 'EST/EDT — America/New_York' },
		{ value: 'America/Los_Angeles', label: 'PST/PDT — America/Los_Angeles' },
		{ value: 'UTC', label: 'UTC' }
	];

	const REMINDER_HOURS = Array.from({ length: 24 }, (_, hour) => ({
		value: String(hour),
		label: `${String(hour).padStart(2, '0')}:00 (waktu lokal)`
	}));

	let { profile }: Props = $props();

	let dailyNewLimit = $derived(profile.daily_new_limit || 10);
	let dailyXpGoal = $derived(profile.daily_xp_goal || 20);
	let timezone = $derived(profile.timezone || 'Asia/Jakarta');
	let emailReminderEnabled = $derived(profile.email_reminder_enabled ?? true);
	let emailReminderHour = $derived(
		typeof profile.email_reminder_hour === 'number' ? profile.email_reminder_hour : 19
	);
	let isSaving = $state(false);
	let detectedNotice = $state('');
	let soundEnabled = $state(true);
	let soundError = $state(false);

	$effect(() => {
		soundEnabled = soundEffectsEnabled(profile.id);
		soundError = false;
	});

	function toggleSound() {
		soundError = !saveSoundEffects(profile.id, !soundEnabled);
		if (!soundError) soundEnabled = !soundEnabled;
	}

	const timezoneOptions = $derived.by(() => {
		if (!timezone || PRESET_TIMEZONES.some((tz) => tz.value === timezone)) {
			return PRESET_TIMEZONES;
		}
		return [{ value: timezone, label: `${timezone} (Saat ini)` }, ...PRESET_TIMEZONES];
	});

	function handleDetectTimezone() {
		try {
			const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
			if (detected) {
				timezone = detected;
				detectedNotice = `Terdeteksi dari browser: ${detected}. Klik "Simpan Preferensi" untuk menerapkan.`;
			}
		} catch {
			detectedNotice = 'Tidak dapat mendeteksi zona waktu browser secara otomatis.';
		}
	}

	function handleReset() {
		dailyNewLimit = profile.daily_new_limit || 10;
		dailyXpGoal = profile.daily_xp_goal || 20;
		timezone = profile.timezone || 'Asia/Jakarta';
		emailReminderEnabled = profile.email_reminder_enabled ?? true;
		emailReminderHour =
			typeof profile.email_reminder_hour === 'number' ? profile.email_reminder_hour : 19;
		detectedNotice = '';
	}
</script>

{#snippet preferenceSwitch(id: string, label: string, checked: boolean, toggle: () => void)}
	<button
		{id}
		type="button"
		role="switch"
		aria-checked={checked}
		aria-label={label}
		disabled={isSaving}
		onclick={toggle}
		class={cn(
			'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
			checked ? 'bg-primary' : 'bg-muted-foreground/30'
		)}
	>
		<span
			class={cn(
				'pointer-events-none block size-5 rounded-full bg-background shadow-sm transition-transform',
				checked ? 'translate-x-5' : 'translate-x-0'
			)}
		></span>
	</button>
{/snippet}

<Card.Root class="p-6">
	<Card.Header class="px-0 pt-0">
		<Card.Title class="text-lg font-bold">Preferensi Belajar</Card.Title>
		<Card.Description>
			Atur kuota kata baru SRS harian, target XP untuk menjaga ritme belajar, dan zona waktu lokal
			yang menentukan batas hari (rollover pukul 04:00).
		</Card.Description>
	</Card.Header>

	<Card.Content class="px-0">
		<div class="mb-6 flex items-start justify-between gap-4 border-b pb-6">
			<div class="space-y-1">
				<h3 class="flex items-center gap-2 text-sm font-semibold">
					<Volume2 class="size-4 text-primary-ink" aria-hidden="true" />
					Efek Suara
				</h3>
				<p class="text-xs leading-relaxed text-muted-foreground">
					Putar suara saat mendapat XP, mencapai target harian, atau naik level. Pilihan langsung
					tersimpan di browser ini.
				</p>
				{#if soundError}
					<p class="text-xs text-destructive" role="alert">
						Browser tidak dapat menyimpan pilihan suara.
					</p>
				{/if}
			</div>
			{@render preferenceSwitch('sound_effects', 'Efek Suara', soundEnabled, toggleSound)}
		</div>
		<form
			method="POST"
			action="?/updatePreferences"
			use:enhance={() => {
				isSaving = true;
				detectedNotice = '';
				return async ({ update }) => {
					isSaving = false;
					await update();
				};
			}}
			class="flex flex-col gap-6"
		>
			<input type="hidden" name="manual_timezone" value="true" />

			<Field.FieldGroup class="gap-6">
				<!-- Batas Kata Baru per Hari -->
				<Field.Field>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<Field.FieldLabel for="daily_new_limit" class="text-sm font-medium">
							Batas Kata Baru Harian
						</Field.FieldLabel>
						<Badge variant="secondary" class="gap-1.5 font-semibold">
							<Sparkles class="size-3.5 text-primary-ink" />
							{dailyNewLimit} kata / hari
						</Badge>
					</div>

					<div class="flex flex-col gap-3 sm:flex-row sm:items-center">
						<input
							id="daily_new_limit_slider"
							type="range"
							min="5"
							max="30"
							step="1"
							bind:value={dailyNewLimit}
							aria-label="Geser batas kata baru harian"
							class="h-2 w-full cursor-pointer accent-primary"
						/>
						<Input
							id="daily_new_limit"
							name="daily_new_limit"
							type="number"
							min={5}
							max={30}
							required
							bind:value={dailyNewLimit}
							class="w-full text-center font-semibold sm:w-24"
						/>
					</div>
					<Field.FieldDescription class="text-xs">
						Jumlah maksimum kosakata baru yang diperkenalkan dalam sesi review SRS setiap hari (5–30
						kata). Kartu jatuh tempo tetap diprioritaskan.
					</Field.FieldDescription>
				</Field.Field>

				<!-- Target XP Harian -->
				<Field.Field>
					<div class="flex items-center justify-between">
						<Field.FieldLabel class="text-sm font-medium">Target XP Harian</Field.FieldLabel>
						<span class="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
							<Flame class="size-3.5 text-amber-500" />
							Saat ini: {dailyXpGoal} XP
						</span>
					</div>

					<div
						class="grid grid-cols-1 gap-3 sm:grid-cols-2"
						role="radiogroup"
						aria-label="Pilih target XP harian"
					>
						{#each XP_GOAL_PRESETS as preset (preset.value)}
							{@const selected = Number(dailyXpGoal) === preset.value}
							<label
								class={cn(
									'flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition',
									selected
										? 'border-primary bg-primary/5 ring-1 ring-primary/30'
										: 'border-border bg-card hover:border-primary/40 hover:bg-muted/40'
								)}
							>
								<div class="flex flex-col gap-0.5">
									<div class="flex items-center gap-2">
										<span class="text-sm font-semibold text-foreground">{preset.title}</span>
										<Badge variant={selected ? 'default' : 'secondary'} class="text-[11px]">
											{preset.value} XP
										</Badge>
									</div>
									<span class="text-xs text-muted-foreground">{preset.description}</span>
								</div>
								<input
									type="radio"
									name="daily_xp_goal"
									value={preset.value}
									checked={selected}
									onchange={() => (dailyXpGoal = preset.value)}
									class="mt-1 size-4 accent-primary"
								/>
							</label>
						{/each}
					</div>
					<Field.FieldDescription class="text-xs">
						XP diperoleh dari review kartu jatuh tempo (+1 XP), kata baru (+2 XP), menyelesaikan
						materi (+10 XP), dan menyelesaikan latihan/ujian (+10 XP).
					</Field.FieldDescription>
				</Field.Field>

				<!-- Zona Waktu IANA -->
				<Field.Field>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<Field.FieldLabel for="timezone" class="text-sm font-medium">
							Zona Waktu (IANA)
						</Field.FieldLabel>
						{#if profile.timezone_manually_set}
							<Badge variant="outline" class="text-[11px]">Diatur manual</Badge>
						{:else}
							<Badge variant="secondary" class="text-[11px]">Otomatis dari browser</Badge>
						{/if}
					</div>

					<div class="flex flex-col gap-2.5 sm:flex-row">
						<Select.Root
							type="single"
							name="timezone"
							items={timezoneOptions}
							bind:value={timezone}
						>
							<Select.Trigger id="timezone" class="w-full min-w-0 flex-1">
								<span class="flex min-w-0 items-center gap-2">
									<Globe class="size-4 text-muted-foreground" aria-hidden="true" />
									<Select.Value />
								</span>
							</Select.Trigger>
							<Select.Content>
								{#each timezoneOptions as option (option.value)}
									<Select.Item {...option} />
								{/each}
							</Select.Content>
						</Select.Root>

						<Button
							type="button"
							variant="outline"
							onclick={handleDetectTimezone}
							disabled={isSaving}
							class="shrink-0 gap-2"
						>
							<Compass class="size-4" />
							Deteksi Otomatis
						</Button>
					</div>

					{#if detectedNotice}
						<p class="text-xs font-medium text-primary-ink" role="status">{detectedNotice}</p>
					{/if}

					<Field.FieldDescription class="text-xs">
						Pergantian hari belajar dan perhitungan streak dilakukan setiap pukul 04:00 pagi sesuai
						zona waktu Anda.
					</Field.FieldDescription>
				</Field.Field>

				<!-- Pengingat Email Harian -->
				<div class="flex flex-col gap-4 border-t pt-6">
					<div class="flex items-start justify-between gap-4">
						<div class="space-y-1">
							<div class="flex items-center gap-2">
								<Mail class="size-4 text-primary-ink" aria-hidden="true" />
								<h3 class="text-sm font-semibold text-foreground">Pengingat Email Harian</h3>
							</div>
							<p class="text-xs leading-relaxed text-muted-foreground">
								Kirim maksimal 1 email pengingat per hari saat ada minimal 10 kata jatuh tempo atau
								streak belajar Anda berisiko putus hari ini.
							</p>
						</div>

						<input
							type="hidden"
							name="email_reminder_enabled"
							value={emailReminderEnabled ? 'true' : 'false'}
						/>
						{@render preferenceSwitch(
							'email_reminder_enabled',
							'Aktifkan pengingat email harian',
							emailReminderEnabled,
							() => (emailReminderEnabled = !emailReminderEnabled)
						)}
					</div>

					<Field.Field class={cn('transition-opacity', !emailReminderEnabled && 'opacity-60')}>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<Field.FieldLabel for="email_reminder_hour" class="text-sm font-medium">
								Jam Pengiriman Pengingat
							</Field.FieldLabel>
							<Badge variant={emailReminderEnabled ? 'secondary' : 'outline'} class="text-[11px]">
								{emailReminderEnabled
									? `Aktif · ${String(emailReminderHour).padStart(2, '0')}:00`
									: 'Nonaktif'}
							</Badge>
						</div>
						<input type="hidden" name="email_reminder_hour" value={emailReminderHour} />
						<Select.Root
							type="single"
							items={REMINDER_HOURS}
							value={String(emailReminderHour)}
							onValueChange={(value) => (emailReminderHour = Number(value))}
							disabled={isSaving || !emailReminderEnabled}
						>
							<Select.Trigger
								id="email_reminder_hour"
								aria-label="Pilih jam pengiriman pengingat email"
								class="w-full max-w-xs"
							>
								<span class="flex items-center gap-2">
									<Clock class="size-4 text-muted-foreground" aria-hidden="true" />
									<Select.Value />
								</span>
							</Select.Trigger>
							<Select.Content>
								{#each REMINDER_HOURS as option (option.value)}
									<Select.Item {...option} />
								{/each}
							</Select.Content>
						</Select.Root>
						<Field.FieldDescription class="text-xs">
							Email dikirim sesuai zona waktu Anda ({timezone}). Jika Anda sudah belajar hari itu,
							pengingat tidak akan dikirim.
						</Field.FieldDescription>
					</Field.Field>
				</div>
			</Field.FieldGroup>

			<!-- Form Action Bar -->
			<div class="flex items-center justify-between border-t pt-4">
				<span class="hidden text-xs text-muted-foreground sm:inline">
					Pengaturan langsung berlaku untuk sesi review berikutnya
				</span>
				<div class="flex w-full items-center justify-end gap-3 sm:w-auto">
					<Button type="button" variant="outline" onclick={handleReset} disabled={isSaving}>
						Batal
					</Button>
					<Button type="submit" disabled={isSaving} class="gap-2">
						{#if isSaving}
							<LoaderCircle class="animate-spin" data-icon="inline-start" />
							Menyimpan…
						{:else}
							<Check data-icon="inline-start" />
							Simpan Preferensi
						{/if}
					</Button>
				</div>
			</div>
		</form>
	</Card.Content>
</Card.Root>
