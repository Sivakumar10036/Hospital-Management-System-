const { User } = require('../models/User');
const AdminAuditLog = require('../models/AdminAuditLog');
const { RolePermission, DEFAULT_ROLE_PERMISSIONS } = require('../models/RolePermission');
const { AppError } = require('../middlewares/errorHandler');

const recordAudit = async ({ req, action, targetResource, result = 'SUCCESS', details = '' }) => {
  try {
    await AdminAuditLog.create({
      actorUserId: req.user.userId,
      actorRole: req.user.role,
      actorEmail: req.user.email || '',
      action,
      targetResource,
      result,
      details,
    });
  } catch (err) {
    console.error('[Auth Service] Admin audit log write failed:', err.message);
  }
};

const updateUserByAdmin = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    const { name, phone, role, isActive, approvalStatus, approvedDepartments } = req.body;

    // Prevent deactivating self or removing the last active Admin
    const deactivatingTarget = isActive === false && targetUser.isActive !== false;
    const demotingAdmin = role && role !== 'Admin' && targetUser.role === 'Admin';

    if (String(targetUser._id) === String(req.user.userId) && (deactivatingTarget || demotingAdmin)) {
      throw new AppError('You cannot deactivate or demote your own active Admin account', 400);
    }

    if (targetUser.role === 'Admin' && (deactivatingTarget || demotingAdmin)) {
      const activeAdmins = await User.countDocuments({ role: 'Admin', isActive: { $ne: false } });
      if (activeAdmins <= 1) {
        throw new AppError('Cannot deactivate or demote the last active Admin account', 400);
      }
    }

    if (typeof name === 'string' && name.trim()) targetUser.name = name.trim();
    if (typeof phone === 'string') targetUser.phone = phone.trim();
    if (role && ['Patient', 'Doctor', 'Admin', 'Superintendent'].includes(role)) {
      targetUser.role = role;
    }
    if (typeof isActive === 'boolean') {
      targetUser.isActive = isActive;
      if (!isActive) {
        targetUser.activeSessions = [];
      }
    }
    if (approvalStatus && ['APPROVED', 'PENDING', 'REJECTED'].includes(approvalStatus)) {
      targetUser.approvalStatus = approvalStatus;
    }
    if (Array.isArray(approvedDepartments)) {
      targetUser.approvedDepartments = approvedDepartments;
    }

    await targetUser.save();

    await recordAudit({
      req,
      action: 'ADMIN_USER_UPDATED',
      targetResource: `${targetUser.email} (${targetUser.role})`,
      details: `isActive=${targetUser.isActive}, approvalStatus=${targetUser.approvalStatus}`,
    });

    res.status(200).json({
      success: true,
      message: 'User updated successfully',
      data: { user: targetUser },
    });
  } catch (error) {
    next(error);
  }
};

const resetUserPasswordByAdmin = async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || String(newPassword).length < 8) {
      throw new AppError('New password must be at least 8 characters long', 400);
    }

    const targetUser = await User.findById(req.params.id).select('+password');
    if (!targetUser) {
      throw new AppError('User not found', 404);
    }

    targetUser.password = newPassword;
    targetUser.activeSessions = [];
    await targetUser.save();

    await recordAudit({
      req,
      action: 'ADMIN_PASSWORD_RESET',
      targetResource: targetUser.email,
      details: 'Password reset and active sessions revoked by Admin',
    });

    res.status(200).json({
      success: true,
      message: 'User password reset successfully',
    });
  } catch (error) {
    next(error);
  }
};

const getRolePermissions = async (_req, res, next) => {
  try {
    const stored = await RolePermission.find({}).lean();
    const byName = stored.reduce((acc, item) => {
      acc[item.roleName] = item;
      return acc;
    }, {});

    const roles = Object.keys(DEFAULT_ROLE_PERMISSIONS).map((roleName) => ({
      roleName,
      description: byName[roleName]?.description || `${roleName} portal access`,
      permissions: {
        ...DEFAULT_ROLE_PERMISSIONS[roleName],
        ...(byName[roleName]?.permissions || {}),
      },
      updatedAt: byName[roleName]?.updatedAt || null,
    }));

    res.status(200).json({ success: true, data: { roles } });
  } catch (error) {
    next(error);
  }
};

const updateRolePermissions = async (req, res, next) => {
  try {
    const { roleName } = req.params;
    if (!DEFAULT_ROLE_PERMISSIONS[roleName]) {
      throw new AppError('Invalid role name', 400);
    }

    const incoming = req.body.permissions || {};
    // Protect critical Admin userManagement & systemConfiguration permissions
    if (roleName === 'Admin') {
      incoming.userManagement = true;
      incoming.systemConfiguration = true;
      incoming.dashboardAccess = true;
    }

    const updated = await RolePermission.findOneAndUpdate(
      { roleName },
      {
        $set: {
          roleName,
          description: req.body.description || `${roleName} portal access`,
          permissions: {
            ...DEFAULT_ROLE_PERMISSIONS[roleName],
            ...incoming,
          },
          updatedBy: req.user.userId,
        },
      },
      { upsert: true, new: true }
    );

    await recordAudit({
      req,
      action: 'ROLE_PERMISSIONS_UPDATED',
      targetResource: roleName,
      details: 'Updated RBAC module permissions',
    });

    res.status(200).json({
      success: true,
      message: `Permissions updated for ${roleName}`,
      data: { role: updated },
    });
  } catch (error) {
    next(error);
  }
};

const getAdminAuditLogs = async (_req, res, next) => {
  try {
    const [adminLogs, users] = await Promise.all([
      AdminAuditLog.find({}).sort({ createdAt: -1 }).limit(150).lean(),
      User.find({}).select('email role loginHistory createdAt').lean(),
    ]);

    const loginEvents = [];
    users.forEach((u) => {
      (u.loginHistory || []).slice(-5).forEach((entry, idx) => {
        loginEvents.push({
          eventId: `LOG-${String(u._id).slice(-4).toUpperCase()}-${idx + 1}`,
          actorUserId: u._id,
          actorRole: u.role,
          actorEmail: u.email,
          action: entry.status === 'FAILED' ? 'FAILED_LOGIN_ATTEMPT' : 'USER_LOGIN',
          targetResource: entry.ipAddress || 'portal',
          result: entry.status === 'FAILED' ? 'FAILED' : 'SUCCESS',
          details: entry.userAgent || 'Browser session',
          createdAt: entry.loginAt,
        });
      });
    });

    const combined = [...adminLogs, ...loginEvents]
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .slice(0, 200);

    res.status(200).json({ success: true, count: combined.length, data: { logs: combined } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateUserByAdmin,
  resetUserPasswordByAdmin,
  getRolePermissions,
  updateRolePermissions,
  getAdminAuditLogs,
};
