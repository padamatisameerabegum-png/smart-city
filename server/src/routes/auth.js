import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  APPROVAL_STATUS,
  GOVERNMENT_ROLES,
  ROLES,
  ROLE_LABELS,
  ROLE_TO_DEPARTMENT,
  sanitizeUser,
} from '../config/constants.js';
import { ENV } from '../config/env.js';
import { passwordResetsRepo, usersRepo } from '../db/repository.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';
import { notifyRole } from '../services/notify.js';
import {
  comparePassword,
  generateResetToken,
  hashPassword,
  hashToken,
  signToken,
} from '../utils/crypto.js';
import {
  cleanString,
  isValidEmail,
  isValidMobile,
  normalizeEmail,
  validatePassword,
} from '../utils/validation.js';

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in a few minutes.',
  },
});

function setAuthCookie(res, token) {
  res.cookie('smartcity_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: ENV.NODE_ENV === 'production',
    maxAge: 8 * 60 * 60 * 1000,
  });
}

// Public metadata endpoint for login dropdown roles
router.get('/roles', (_req, res) => {
  res.json({
    success: true,
    roles: Object.entries(ROLE_LABELS).map(([key, label]) => ({
      key,
      label,
      isGovernment: GOVERNMENT_ROLES.includes(key),
      department: ROLE_TO_DEPARTMENT[key] || null,
    })),
  });
});

// Public Citizen Registration — STRICTLY forbids government roles!
router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const fullName = cleanString(req.body.fullName, 120);
    const email = normalizeEmail(req.body.email);
    const mobile = cleanString(req.body.mobile, 24);
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');
    const city = cleanString(req.body.city, 80);
    const address = cleanString(req.body.address, 260);
    const requestedRole = req.body.role ? cleanString(req.body.role, 50).toUpperCase() : ROLES.CITIZEN;

    // Security check: never allow public registration to claim a government role
    if (requestedRole && requestedRole !== ROLES.CITIZEN) {
      return res.status(403).json({
        success: false,
        message:
          'Public registration is restricted to Citizens only. Government roles require administrator creation or verification approval.',
      });
    }

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({ success: false, message: 'Full name is required (min 2 characters).' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid mobile number (10-15 digits).',
      });
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      return res.status(400).json({ success: false, message: pwdErr });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }
    if (!city) {
      return res.status(400).json({ success: false, message: 'City is required.' });
    }
    if (!address) {
      return res.status(400).json({ success: false, message: 'Address is required.' });
    }

    const existing = await usersRepo.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists. Please log in instead.',
      });
    }

    const passwordHash = await hashPassword(password);
    const user = await usersRepo.create({
      fullName,
      email,
      mobile,
      passwordHash,
      role: ROLES.CITIZEN, // Hard-enforced server-side
      department: null,
      city,
      address,
      approvalStatus: APPROVAL_STATUS.APPROVED,
      isActive: true,
      lastLoginAt: new Date().toISOString(),
    });

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Citizen account created successfully!',
      token,
      user: sanitizeUser(user),
    });
  })
);

// Public Government Account Verification Request — enters PENDING queue, NEVER grants login access
router.post(
  '/government/request-account',
  authLimiter,
  asyncHandler(async (req, res) => {
    const fullName = cleanString(req.body.fullName, 120);
    const email = normalizeEmail(req.body.email);
    const mobile = cleanString(req.body.mobile, 24);
    const password = String(req.body.password || '');
    const confirmPassword = String(req.body.confirmPassword || '');
    const role = cleanString(req.body.role, 50).toUpperCase();
    const employeeId = cleanString(req.body.employeeId, 60);
    const designation = cleanString(req.body.designation, 120);
    const city = cleanString(req.body.city, 80);
    const address = cleanString(req.body.address, 260);
    const verificationNote = cleanString(req.body.verificationNote, 400);

    if (!GOVERNMENT_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid government role.',
      });
    }
    if (!fullName || !isValidEmail(email) || !isValidMobile(mobile) || !employeeId) {
      return res.status(400).json({
        success: false,
        message: 'Full name, valid official email, mobile number, and Employee ID are required.',
      });
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      return res.status(400).json({ success: false, message: pwdErr });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const existing = await usersRepo.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account or pending request with this email already exists.',
      });
    }

    const passwordHash = await hashPassword(password);
    const pendingUser = await usersRepo.create({
      fullName,
      email,
      mobile,
      passwordHash,
      role,
      department: ROLE_TO_DEPARTMENT[role] || null,
      employeeId,
      designation: designation || ROLE_LABELS[role],
      city: city || 'Smart City',
      address: address || 'Municipal HQ',
      verificationNote,
      approvalStatus: APPROVAL_STATUS.PENDING, // Strictly pending until Admin approves
      isActive: false, // Cannot authenticate until Admin approves
    });

    await notifyRole(ROLES.GOV_ADMIN, {
      title: 'New Government Account Request',
      message: `${fullName} (${employeeId}) requested access as ${ROLE_LABELS[role]}. Verification required.`,
      type: 'WARNING',
    });

    return res.status(201).json({
      success: true,
      message:
        'Your government account request has been submitted for administrator verification. You will be able to log in only after approval.',
      request: sanitizeUser(pendingUser),
    });
  })
);

// Unified Secure Login — NEVER trusts role from frontend!
router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || '');
    const selectedRole = req.body.role ? cleanString(req.body.role, 50).toUpperCase() : null;

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Valid email address and password are required.',
      });
    }

    const user = await usersRepo.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const passwordOk = await comparePassword(password, user.passwordHash);
    if (!passwordOk) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    // Check approval status before granting session
    if (user.approvalStatus === APPROVAL_STATUS.PENDING) {
      return res.status(403).json({
        success: false,
        message:
          'Your government account is awaiting Government Admin approval. Access is denied until verified.',
      });
    }
    if (user.approvalStatus === APPROVAL_STATUS.REJECTED) {
      return res.status(403).json({
        success: false,
        message: 'Your account verification request was rejected. Contact the Government Admin.',
      });
    }
    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Contact the Government Admin.',
      });
    }

    // Verify selected dropdown role matches the authoritative database role!
    if (selectedRole && selectedRole !== user.role) {
      return res.status(403).json({
        success: false,
        message: `Role mismatch: Your account is not authorized as "${
          ROLE_LABELS[selectedRole] || selectedRole
        }". Please select your authorized role.`,
      });
    }

    const updated = await usersRepo.updateById(user.id, {
      lastLoginAt: new Date().toISOString(),
    });

    const token = signToken(updated);
    setAuthCookie(res, token);

    return res.json({
      success: true,
      message: `Welcome back, ${updated.fullName}!`,
      token,
      user: sanitizeUser(updated),
    });
  })
);

// Logout
router.post('/logout', (_req, res) => {
  res.clearCookie('smartcity_token', { httpOnly: true, sameSite: 'lax' });
  res.json({ success: true, message: 'Logged out successfully.' });
});

// Get currently authenticated user (always authoritative DB state)
router.get('/me', authenticate, (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

// Forgot password — generates time-limited reset token
router.post(
  '/forgot-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const user = await usersRepo.findOne({ email });
    // Always return generic message to avoid user enumeration
    if (!user) {
      return res.json({
        success: true,
        message:
          'If an account exists for that email, a password reset instruction has been generated.',
      });
    }

    const { raw, hash } = generateResetToken();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    await passwordResetsRepo.create({
      userId: user.id,
      email: user.email,
      tokenHash: hash,
      expiresAt,
      used: false,
    });

    return res.json({
      success: true,
      message:
        'Password reset token generated. Enter it below to set a new password (valid for 30 minutes).',
      // Returned in development mode only so users can test end-to-end without SMTP
      ...(ENV.NODE_ENV !== 'production' ? { devResetToken: raw } : {}),
    });
  })
);

// Reset password using reset token
router.post(
  '/reset-password',
  authLimiter,
  asyncHandler(async (req, res) => {
    const email = normalizeEmail(req.body.email);
    const token = cleanString(req.body.token, 128);
    const newPassword = String(req.body.newPassword || '');
    const confirmPassword = String(req.body.confirmPassword || '');

    if (!isValidEmail(email) || !token) {
      return res.status(400).json({
        success: false,
        message: 'Email and reset token are required.',
      });
    }
    const pwdErr = validatePassword(newPassword);
    if (pwdErr) {
      return res.status(400).json({ success: false, message: pwdErr });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const tokenHash = hashToken(token);
    const resetDoc = await passwordResetsRepo.findOne({
      email,
      tokenHash,
      used: false,
    });

    if (!resetDoc || new Date(resetDoc.expiresAt) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is invalid or has expired. Please request a new one.',
      });
    }

    const passwordHash = await hashPassword(newPassword);
    await usersRepo.updateById(resetDoc.userId, { passwordHash });
    await passwordResetsRepo.updateById(resetDoc.id, { used: true });

    return res.json({
      success: true,
      message: 'Your password has been reset successfully. You can now log in.',
    });
  })
);

export default router;
