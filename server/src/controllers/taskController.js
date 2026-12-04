import { asyncHandler } from '../middleware/errors.js';
import { parseNamedColor, parseTaskCreate, parseTaskUpdate, requireUuid } from '../middleware/validate.js';
import {
  createLabel,
  createMember,
  createTask,
  deleteLabel,
  deleteMember,
  deleteTask,
  getBoardData,
  getTaskDetail,
  updateTask,
} from '../services/taskService.js';

export const getBootstrap = asyncHandler(async (req, res) => {
  res.json(await getBoardData(req.auth.token, req.auth.user.id));
});

export const getTasks = asyncHandler(async (req, res) => {
  const data = await getBoardData(req.auth.token, req.auth.user.id);
  res.json(data.tasks);
});

export const getTask = asyncHandler(async (req, res) => {
  res.json(await getTaskDetail(req.auth.token, requireUuid(req.params.id, 'task id')));
});

export const postTask = asyncHandler(async (req, res) => {
  res.status(201).json(await createTask(req.auth.token, req.auth.user.id, parseTaskCreate(req.body)));
});

export const patchTask = asyncHandler(async (req, res) => {
  const taskId = requireUuid(req.params.id, 'task id');
  res.json(await updateTask(req.auth.token, req.auth.user.id, taskId, parseTaskUpdate(req.body)));
});

export const removeTask = asyncHandler(async (req, res) => {
  res.json(await deleteTask(req.auth.token, requireUuid(req.params.id, 'task id')));
});

export const postMember = asyncHandler(async (req, res) => {
  res.status(201).json(await createMember(req.auth.token, req.auth.user.id, parseNamedColor(req.body)));
});

export const postLabel = asyncHandler(async (req, res) => {
  res.status(201).json(await createLabel(req.auth.token, req.auth.user.id, parseNamedColor(req.body)));
});

export const removeMember = asyncHandler(async (req, res) => {
  res.json(await deleteMember(req.auth.token, requireUuid(req.params.id, 'member id')));
});

export const removeLabel = asyncHandler(async (req, res) => {
  res.json(await deleteLabel(req.auth.token, requireUuid(req.params.id, 'label id')));
});
