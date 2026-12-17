import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  breakdownTask,
  generateDescription,
  getInsights,
} from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  breakdownTaskSchema,
  generateDescriptionSchema,
} from '../validators/aiValidator.js';

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many AI requests. Please wait a moment and try again.',
  },
});

router.use(requireAuth, aiLimiter);

router.post('/generate-description', validate(generateDescriptionSchema), generateDescription);
router.post('/breakdown-task', validate(breakdownTaskSchema), breakdownTask);
router.get('/insights', getInsights);

export default router;
