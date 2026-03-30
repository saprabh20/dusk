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

export const getBootstrap = async (req, res) => {
  try {
    const data = await getBoardData(req.auth.token, req.auth.user.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getTasks = async (req, res) => {
  try {
    const data = await getBoardData(req.auth.token, req.auth.user.id);
    return res.json(data.tasks);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getTask = async (req, res) => {
  try {
    const data = await getTaskDetail(req.auth.token, req.params.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const postTask = async (req, res) => {
  try {
    const data = await createTask(req.auth.token, req.auth.user.id, req.body);
    return res.status(201).json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const patchTask = async (req, res) => {
  try {
    const data = await updateTask(req.auth.token, req.auth.user.id, req.params.id, req.body);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const removeTask = async (req, res) => {
  try {
    const data = await deleteTask(req.auth.token, req.auth.user.id, req.params.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const postMember = async (req, res) => {
  try {
    const data = await createMember(req.auth.token, req.auth.user.id, req.body);
    return res.status(201).json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const postLabel = async (req, res) => {
  try {
    const data = await createLabel(req.auth.token, req.auth.user.id, req.body);
    return res.status(201).json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const removeMember = async (req, res) => {
  try {
    const data = await deleteMember(req.auth.token, req.params.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const removeLabel = async (req, res) => {
  try {
    const data = await deleteLabel(req.auth.token, req.params.id);
    return res.json(data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
