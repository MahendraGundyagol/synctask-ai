import { Router } from 'express';
import {
  createTask,
  deleteTask,
  getTaskById,
  listTasks,
  updateTask,
} from '../controllers/taskController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTaskSchema,
  taskIdParamSchema,
  taskQuerySchema,
  updateTaskSchema,
} from '../validators/taskValidator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validate(taskQuerySchema, 'query'), listTasks);
router.post('/', validate(createTaskSchema), createTask);
router.get('/:id', validate(taskIdParamSchema, 'params'), getTaskById);
router.patch(
  '/:id',
  validate(taskIdParamSchema, 'params'),
  validate(updateTaskSchema),
  updateTask
);
router.delete('/:id', validate(taskIdParamSchema, 'params'), deleteTask);

export default router;
