import { requestFetch } from '#request-fetch';
import { SrsSource } from '$features/srs/data/sources/srs.source';
import { SrsRepositoryImpl } from '$features/srs/data/repositories/srs.repository.impl';

export const srsRepository = new SrsRepositoryImpl(new SrsSource(requestFetch));
