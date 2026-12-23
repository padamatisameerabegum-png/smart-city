import { APPROVAL_STATUS, ROLE_TO_DEPARTMENT } from '../config/constants.js';
import { usersRepo } from '../db/repository.js';
import { verifyToken } from '../utils/crypto.js';

export function extractToken(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.smartcity_token) {
    return req.cookies.smartcity_token;
  }
  return null;
}

export async function authenticate(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (err) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session token. Please log in again.',
      });
    }

    // Always re-fetch user from DB — never trust token claims alone for role/status
    const user = await usersRepo.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account no longer exists. Please log in again.',
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact the Government Admin.',
      });
    }

    if (user.approvalStatus !== APPROVAL_STATUS.APPROVED) {
      return res.status(403).json({
        success: false,
        message:
          user.approvalStatus === APPROVAL_STATUS.PENDING
            ? 'Your government account is awaiting administrator approval.'
            : 'Your government account request was rejected.',
      });
    }

    req.user = {
      ...user,
      department: user.department || ROLE_TO_DEPARTMENT[user.role] || null,
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You do not have permission to access this resource.',
      });
    }
    return next();
  };
}
