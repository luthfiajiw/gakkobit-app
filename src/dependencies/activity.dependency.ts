import { requestFetch } from '#request-fetch';
import { ActivitySource } from '$features/activity/data/sources/activity.source';
import { ActivityRepositoryImpl } from '$features/activity/data/repositories/activity.repository.impl';

export const activityRepository = new ActivityRepositoryImpl(new ActivitySource(requestFetch));
