import express from 'express';
import { notificationsRepo } from '../db/repository.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = express.Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const notifications = await notificationsRepo.findAll({ userId: req.user.id });
    const unreadCount = notifications.filter((n) => !n.read).length;
    res.json({ success: true, notifications, unreadCount });
  })
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    await notificationsRepo.updateMany({ userId: req.user.id, read: false }, { read: true });
    res.json({ success: true, message: 'All notifications marked as read.' });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const notif = await notificationsRepo.findById(req.params.id);
    if (!notif || notif.userId !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    const updated = await notificationsRepo.updateById(notif.id, { read: true });
    res.json({ success: true, notification: updated });
  })
);

export default router;
