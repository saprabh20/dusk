import { Router } from 'express';
import {
  getBootstrap,
  getTasks,
  getTask,
  patchTask,
  postLabel,
  postMember,
  postTask,
  removeLabel,
  removeMember,
  removeTask,
} from '../controllers/taskController.js';

const router = Router();

router.get('/bootstrap', getBootstrap);
router.get('/tasks/:id', getTask);
router.get('/tasks', getTasks);
router.post('/tasks', postTask);
router.patch('/tasks/:id', patchTask);
router.delete('/tasks/:id', removeTask);
router.post('/team-members', postMember);
router.delete('/team-members/:id', removeMember);
router.post('/labels', postLabel);
router.delete('/labels/:id', removeLabel);

export default router;
