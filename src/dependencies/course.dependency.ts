import {
	GetCourseAdminLevelsUseCase,
	GetCourseAdminLevelEditorUseCase,
	SaveCourseAdminLevelUseCase,
	DeleteCourseAdminLevelUseCase,
	UpdateCourseAdminLevelPriceUseCase,
	UpdateCourseAdminLevelStatusUseCase
} from '$features/course/domain/usecases/course-admin-levels.usecase';
import { GetPublicLevelsUseCase } from '$features/course/domain/usecases/get-public-levels.usecase';
import { ReorderCourseAdminContentUseCase } from '$features/course/domain/usecases/course-admin-reorder.usecase';
import { PreviewCourseAdminLessonUseCase } from '$features/course/domain/usecases/course-admin-lesson-preview.usecase';
import { ManageCourseAdminContentUseCase } from '$features/course/domain/usecases/course-admin-content.usecase';
import {
	GetCourseAdminEditorUseCase,
	readCourseAdminTitle
} from '$features/course/domain/usecases/course-admin-editor.usecase';
import { GetCourseAdminDetailUseCase } from '$features/course/domain/usecases/course-admin-detail.usecase';
import { GetCourseAdminContentListUseCase } from '$features/course/domain/usecases/course-admin-content-list.usecase';
import { GetCourseAdminCatalogUseCase } from '$features/course/domain/usecases/course-admin-catalog.usecase';
import { requestFetch } from '#request-fetch';
import { CourseActivityRepositoryImpl } from '$features/course/data/repositories/course-activity.repository';
import { CourseRepositoryImpl } from '$features/course/data/repositories/course.repository.impl';
import { CourseSource } from '$features/course/data/sources/course.source';
import { LessonSpeechSource } from '$features/course/data/sources/lesson-speech.source';
import type { CourseAdminContentKind } from '$features/course/domain/entities/course-admin.entity';
import {
	ListCourseActivitiesUseCase,
	SaveCourseActivitiesUseCase,
	SearchCourseActivityItemsUseCase
} from '$features/course/domain/usecases/course-activity.usecase';
import { GetLessonSpeechTokenUseCase } from '$features/course/domain/usecases/get-lesson-speech-token.usecase';
import { GetListCoursesUseCase } from '$features/course/domain/usecases/get-list-courses.usecase';
import { GetCourseDetailUseCase } from '$features/course/domain/usecases/get-course-detail.usecase';
import { GetCourseModulesUseCase } from '$features/course/domain/usecases/get-course-modules.usecase';
import { GetLessonDetailUseCase } from '$features/course/domain/usecases/get-lesson-detail.usecase';
import { UpdateModuleProgressUseCase } from '$features/course/domain/usecases/update-module-progress.usecase';
import { UpdateLessonProgressUseCase } from '$features/course/domain/usecases/update-lesson-progress.usecase';

const courseSource = new CourseSource(requestFetch);
const courseRepository = new CourseRepositoryImpl(courseSource);
const courseActivityRepository = new CourseActivityRepositoryImpl(requestFetch);
const lessonSpeechRepository = new LessonSpeechSource(requestFetch);

export const listCourseActivitiesUseCase = new ListCourseActivitiesUseCase(
	courseActivityRepository
);
export const saveCourseActivitiesUseCase = new SaveCourseActivitiesUseCase(
	courseActivityRepository
);
export const searchCourseActivityItemsUseCase = new SearchCourseActivityItemsUseCase(
	courseActivityRepository
);
export const getLessonSpeechTokenUseCase = new GetLessonSpeechTokenUseCase(lessonSpeechRepository);

export const getListCoursesUseCase = new GetListCoursesUseCase(courseRepository);
export const getCourseDetailUseCase = new GetCourseDetailUseCase(courseRepository);
export const getCourseModulesUseCase = new GetCourseModulesUseCase(courseRepository);
export const getLessonDetailUseCase = new GetLessonDetailUseCase(courseRepository);
export const updateModuleProgressUseCase = new UpdateModuleProgressUseCase(courseRepository);
export const updateLessonProgressUseCase = new UpdateLessonProgressUseCase(courseRepository);
export const getPublicLevelsUseCase = new GetPublicLevelsUseCase(courseRepository);

export const getCourseAdminCatalogUseCase = new GetCourseAdminCatalogUseCase(courseRepository);

export const getCourseAdminContentListUseCase = new GetCourseAdminContentListUseCase(
	courseRepository
);

export const getCourseAdminDetailUseCase = new GetCourseAdminDetailUseCase(courseRepository);

export const getCourseAdminEditorUseCase = new GetCourseAdminEditorUseCase(courseRepository);

export const getCourseAdminLevelsUseCase = new GetCourseAdminLevelsUseCase(courseRepository);
export const getCourseAdminLevelEditorUseCase = new GetCourseAdminLevelEditorUseCase(
	courseRepository
);
export const saveCourseAdminLevelUseCase = new SaveCourseAdminLevelUseCase(courseRepository);
export const deleteCourseAdminLevelUseCase = new DeleteCourseAdminLevelUseCase(courseRepository);
export const updateCourseAdminLevelPriceUseCase = new UpdateCourseAdminLevelPriceUseCase(
	courseRepository
);
export const updateCourseAdminLevelStatusUseCase = new UpdateCourseAdminLevelStatusUseCase(
	courseRepository
);

export const manageCourseAdminContentUseCase = new ManageCourseAdminContentUseCase(
	courseRepository
);

export const previewCourseAdminLessonUseCase = new PreviewCourseAdminLessonUseCase(
	courseRepository
);

export const reorderCourseAdminContentUseCase = new ReorderCourseAdminContentUseCase(
	courseRepository
);

export const courseAdminCatalogReader = {
	getTitle: (kind: 'module' | 'lesson', id: string) =>
		readCourseAdminTitle(courseRepository, kind, id)
};

export async function searchCourseAdminReferences(kind: CourseAdminContentKind, search: string) {
	const { items } = await getCourseAdminContentListUseCase.exec(kind, {
		page: 1,
		limit: 20,
		search
	});
	return items.map(({ id, title }) => ({ value: id, label: title }));
}

export async function searchCourseAdminLevels(search: string) {
	const { items } = await getCourseAdminLevelsUseCase.exec({ page: 1, limit: 20, search });
	return items.map(({ id, name }) => ({ value: id, label: name }));
}
