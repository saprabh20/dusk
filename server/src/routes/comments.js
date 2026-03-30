import { Router } from 'express';
import { getComments, postComment } from '../controllers/commentController.js';

const router = Router();

router.get('/comments/:taskId', getComments);
router.post('/comments', postComment);

export default router;

