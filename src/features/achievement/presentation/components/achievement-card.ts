import wordmark from '$lib/assets/images/gakkobit-wordmark.webp';
import type { Achievement } from '../../domain/entities/achievement.entity';
import { achievementArtUrl } from './achievement-art.svelte';

async function loadImage(src: string) {
	const image = new Image();
	image.src = src;
	await image.decode();
	return image;
}

export async function createAchievementCard(item: Achievement, tier?: string) {
	const [art, logo] = await Promise.all([
		achievementArtUrl(item.code).then((src) => (src ? loadImage(src) : null)),
		loadImage(wordmark),
		document.fonts.load('800 68px "Inter Variable"')
	]);

	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 1000;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Kanvas tidak tersedia.');

	const sky = ctx.createLinearGradient(0, 0, 0, 400);
	sky.addColorStop(0, '#ffe4be');
	sky.addColorStop(1, '#ffffff');
	ctx.fillStyle = sky;
	ctx.fillRect(0, 0, 1000, 1000);
	ctx.fillStyle = '#ffce7866';
	for (const [x, y, size] of [
		[180, 210, 22],
		[690, 68, 26],
		[817, 276, 16],
		[204, 510, 30],
		[770, 567, 36]
	]) {
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(Math.PI / 4);
		ctx.beginPath();
		ctx.roundRect(-size / 2, -size / 2, size, size, size / 4);
		ctx.fill();
		ctx.restore();
	}

	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.fillStyle = '#482c38';
	const centerY = tier ? 310 : 345;
	if (art) {
		const width = tier ? 540 : 590;
		const height = (width * art.naturalHeight) / art.naturalWidth;
		ctx.drawImage(art, 500 - width / 2, centerY - height / 2, width, height);
	} else {
		ctx.font = '400px sans-serif';
		ctx.fillText(item.icon || '★', 500, centerY, 500);
	}

	if (tier) {
		ctx.font = '800 38px "Inter Variable", sans-serif';
		const width = ctx.measureText(tier).width + 72;
		ctx.beginPath();
		ctx.roundRect(500 - width / 2, 555, width, 74, 37);
		ctx.fill();
		ctx.fillStyle = '#fff2ce';
		ctx.fillText(tier, 500, 594);
	}

	ctx.fillStyle = '#493941';
	ctx.font = '700 54px "Inter Variable", sans-serif';
	ctx.fillText('Saya meraih pencapaian', 500, 713, 900);
	ctx.font = '800 68px "Inter Variable", sans-serif';
	ctx.fillText(`${item.name}!`, 500, 805, 900);
	ctx.drawImage(logo, 370, 910, 260, (260 * logo.naturalHeight) / logo.naturalWidth);

	const { promise, resolve } = Promise.withResolvers<Blob | null>();
	canvas.toBlob(resolve, 'image/png');
	const blob = await promise;
	if (!blob) throw new Error('PNG gagal dibuat.');
	return new File([blob], `gakkobit-${item.code}.png`, { type: blob.type });
}
