import { Router } from 'express';
import authRoutes from './auth.routes';
import categoryRoutes from './category.routes';
import postRoutes from './post.routes';
import commentRoutes from './comment.routes';
import documentRoutes from './document.routes';
import interactionRoutes from './interaction.routes';
import adminRoutes from './admin.routes';
import aiRoutes from './ai.routes';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ success: true, message: 'IT Knowledge API is running' });
});

router.use('/auth', authRoutes);
router.use('/', categoryRoutes);
router.use('/posts', postRoutes);
router.use('/comments', commentRoutes);
router.use('/documents', documentRoutes);
router.use('/', interactionRoutes);
router.use('/admin', adminRoutes);
router.use('/ai', aiRoutes);

export default router;
