import { createComment, getCommentsByTaskId } from '../services/commentService.js';

export const getComments = async (req, res) => {
  try {
    const data = await getCommentsByTaskId(req.auth.token, req.params.taskId);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const postComment = async (req, res) => {
  try {
    const data = await createComment(req.auth.token, req.auth.user.id, req.body);
    return res.status(201).json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

