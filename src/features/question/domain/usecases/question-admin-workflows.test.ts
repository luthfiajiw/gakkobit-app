import { describe, expect, it, vi } from 'vitest';
import type { QuestionAdminRepository } from '../repositories/question-admin.repository';
import { GetQuestionAdminEditorUseCase } from './question-admin-editor.usecase';
import { ManageQuestionAdminContentUseCase } from './question-admin-content.usecase';
function fixture() {
	return {
		getAdminContentList: vi.fn().mockResolvedValue([]),
		getAdminContent: vi
			.fn()
			.mockResolvedValue({ data: { id: 'set', title: 'Live' }, draft: { title: 'Draft' } }),
		getAdminTemplates: vi.fn().mockResolvedValue([]),
		getAdminTemplate: vi.fn(),
		previewAdminTemplate: vi.fn(),
		saveAdminTemplate: vi.fn(),
		deleteAdminTemplate: vi.fn().mockResolvedValue(undefined),
		saveAdminContent: vi.fn().mockResolvedValue({ id: 'created' }),
		publishAdminContent: vi.fn().mockResolvedValue({ id: 'published-version' }),
		removeAdminContent: vi.fn().mockResolvedValue({ archived: true }),
		restoreAdminContent: vi.fn().mockResolvedValue(undefined)
	} satisfies QuestionAdminRepository;
}
describe('question administrative workflows', () => {
	it('loads the draft and injected course lookup without listing templates', async () => {
		const repo = fixture();
		const catalog = { getTitle: vi.fn().mockResolvedValue('Hiragana') };
		const data = await new GetQuestionAdminEditorUseCase(repo, catalog).exec('set', 'lesson');
		expect(data.draft).toEqual({ title: 'Draft' });
		expect(data.parentId).toBe('lesson');
		expect(data.targetTitle).toBe('Hiragana');
		expect(repo.getAdminTemplates).not.toHaveBeenCalled();
		expect(repo.getAdminTemplate).not.toHaveBeenCalled();
		expect(catalog.getTitle).toHaveBeenCalledExactlyOnceWith('lesson', 'lesson');
	});
	it('does not request course references for a new set without a parent', async () => {
		const repo = fixture();
		const catalog = { getTitle: vi.fn() };
		const data = await new GetQuestionAdminEditorUseCase(repo, catalog).exec('new', null);
		expect(data.record).toBeNull();
		expect(repo.getAdminContent).not.toHaveBeenCalled();
		expect(catalog.getTitle).not.toHaveBeenCalled();
	});
	it('resolves each attached template only once in a writing draft', async () => {
		const repo = fixture();
		repo.getAdminContent.mockResolvedValue({
			data: { id: 'set' },
			draft: {
				skill: 'writing',
				questions: [{ stroke_template_id: 'kana' }, { stroke_template_id: 'kana' }]
			}
		});
		repo.getAdminTemplate.mockResolvedValue({ id: 'kana' });
		const data = await new GetQuestionAdminEditorUseCase(repo, { getTitle: vi.fn() }).exec(
			'set',
			null
		);
		expect(data.templates).toEqual([{ id: 'kana' }]);
		expect(repo.getAdminTemplates).not.toHaveBeenCalled();
		expect(repo.getAdminTemplate).toHaveBeenCalledExactlyOnceWith('kana');
	});
	it.each([
		{ snapshot: true, historical: false },
		{ snapshot: false, historical: true }
	])('uses recorded kana for read-only sets ($snapshot, $historical)', async ({ snapshot, historical }) => {
		const repo = fixture();
		repo.getAdminContent.mockResolvedValue({
			data: {
				id: 'set',
				is_historical: historical,
				skill: 'writing',
				questions: [{ stroke_template_id: 'published-kana' }]
			},
			draft: { skill: 'writing', questions: [{ stroke_template_id: 'draft-kana' }] }
		});
		repo.getAdminTemplate.mockImplementation(async (id) => ({ id }));
		const data = await new GetQuestionAdminEditorUseCase(repo, { getTitle: vi.fn() }).exec(
			'set',
			null,
			{ snapshot }
		);
		expect(data.templates).toEqual([{ id: 'published-kana' }]);
		expect(repo.getAdminTemplate).toHaveBeenCalledExactlyOnceWith('published-kana');
	});
	it('creates drafts and rejects missing payloads', async () => {
		const repo = fixture();
		const usecase = new ManageQuestionAdminContentUseCase(repo);
		const payload = { title: 'Draft' };
		await expect(usecase.exec('save', 'new', payload)).resolves.toEqual({ id: 'created' });
		expect(repo.saveAdminContent).toHaveBeenCalledWith(null, payload);
		await expect(usecase.exec('save', 'new')).rejects.toMatchObject({ status: 400 });
	});
	it('requires a draft before publishing and returns the new version id', async () => {
		const repo = fixture();
		const usecase = new ManageQuestionAdminContentUseCase(repo);
		await expect(usecase.exec('publish', 'new')).rejects.toMatchObject({ status: 400 });
		expect(repo.publishAdminContent).not.toHaveBeenCalled();
		await expect(usecase.exec('publish', 'set')).resolves.toEqual({ id: 'published-version' });
	});
	it('keeps archive and restore operations independent', async () => {
		const repo = fixture();
		const usecase = new ManageQuestionAdminContentUseCase(repo);
		await expect(usecase.exec('remove', 'set')).resolves.toEqual({ archived: true });
		await usecase.exec('restore', 'set');
		expect(repo.removeAdminContent).toHaveBeenCalledWith('set');
		expect(repo.restoreAdminContent).toHaveBeenCalledWith('set');
	});
});
