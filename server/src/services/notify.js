import { notificationsRepo, usersRepo } from '../db/repository.js';
import { APPROVAL_STATUS } from '../config/constants.js';

export async function notifyUser({ userId, title, message, type = 'INFO', complaintId = null }) {
  if (!userId) return null;
  return notificationsRepo.create({
    userId,
    title,
    message,
    type,
    complaintId,
    read: false,
  });
}

export async function notifyRole(role, { title, message, type = 'INFO', complaintId = null }) {
  const recipients = await usersRepo.findAll({
    role,
    approvalStatus: APPROVAL_STATUS.APPROVED,
    isActive: true,
  });
  await Promise.all(
    recipients.map((u) => notifyUser({ userId: u.id, title, message, type, complaintId }))
  );
}
