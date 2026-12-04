import { asyncHandler } from '../middleware/errors.js';
import { parseComment, requireUuid } from '../middleware/validate.js';
import { createComment, getCommentsByTaskId } from '../services/commentService.js';

export const getComments = asyncHandler(async (req, res) => {
  res.json(await getCommentsByTaskId(req.auth.token, requireUuid(req.params.taskId, 'task id')));
});

export const postComment = asyncHandler(async (req, res) => {
  res.status(201).json(await createComment(req.auth.token, req.auth.user.id, parseComment(req.body)));
});
