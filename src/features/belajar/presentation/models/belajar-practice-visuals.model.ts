import { BookOpenText, BookText, Headphones, Languages, Mic, PenTool } from '@lucide/svelte';
import type { PracticeKind } from '../../domain/entities/belajar-path.entity';

export const practiceVisuals = {
	kotoba: { icon: Languages, color: '#3069bb' },
	kanji: { icon: PenTool, color: '#c35419' },
	grammar: { icon: BookText, color: '#8052ba' },
	reading: { icon: BookOpenText, color: '#238363' },
	listening: { icon: Headphones, color: '#147b92' },
	speaking: { icon: Mic, color: '#bb4374' }
} satisfies Record<PracticeKind, { icon: typeof Languages; color: string }>;
