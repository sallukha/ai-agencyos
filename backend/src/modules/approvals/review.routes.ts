import { Router } from 'express';
import { reviewDecide, reviewInfo } from './clientReview.controller.js';

export const reviewRouter = Router();

reviewRouter.get('/:token', reviewInfo);
reviewRouter.post('/:token/decision', reviewDecide);
