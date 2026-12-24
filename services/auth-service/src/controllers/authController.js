const authService = require('../services/authService');

const register = async (req, res, next) => {
  try {
    const { name, email, password, role, requestedDepartments } = req.body;
    const { user, token, requiresApproval } = await authService.registerUser(
      { name, email, password, role, requestedDepartments },
      req.user || null
    );

    const pendingMessage =
      user.role === 'Doctor'
        ? 'Registration submitted. Waiting for Superintendent approval (or Admin approval) for department access.'
        : 'Registration submitted. Waiting for Admin approval for department access.';

    res.status(201).json({
      success: true,
      message: requiresApproval ? pendingMessage : 'User registered successfully',
      data: {
        user,
        token,
        requiresApproval,
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await authService.loginUser(
      { email, password },
      { ip: req.ip, userAgent: req.headers['user-agent'] || 'unknown' }
    );

    if (result.requiresTwoFactor) {
      return res.status(200).json({
        success: true,
        message: 'A 6-digit verification code has been sent to your email.',
        data: result,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

const verifyOtp = async (req, res, next) => {
  try {
    const { tempToken, otp } = req.body;
    const { user, token } = await authService.verifyTwoFactorOtp(
      { tempToken, otp },
      { ip: req.ip, userAgent: req.headers['user-agent'] || 'unknown' }
    );

    res.status(200).json({
      success: true,
      message: '2FA verification successful',
      data: { user, token },
    });
  } catch (error) {
    next(error);
  }
};

const resendOtp = async (req, res, next) => {
  try {
    const result = await authService.resendTwoFactorOtp({ tempToken: req.body.tempToken });
    res.status(200).json({
      success: true,
      message: 'A new 6-digit verification code has been sent to your email.',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const user = await authService.getUserProfile(req.user._id);

    res.status(200).json({
      success: true,
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logoutUser(req.token, req.tokenPayload);

    res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    next(error);
  }
};

const getPendingUsers = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'Superintendent'
        ? { approvalStatus: 'PENDING', role: 'Doctor' }
        : { approvalStatus: 'PENDING' };
    const users = await authService.listUsers(filter);
    res.status(200).json({
      success: true,
      count: users.length,
      data: { users },
    });
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user?.role === 'Superintendent') {
      filter.role = { $in: ['Doctor', 'Superintendent'] };
      const depts = Array.isArray(req.user.approvedDepartments)
        ? req.user.approvedDepartments.filter(Boolean)
        : [];
      if (depts.length > 0) {
        filter.$or = [
          { approvedDepartments: { $in: depts } },
          { requestedDepartments: { $in: depts } },
        ];
      }
    }
    const users = await authService.listUsers(filter);
    res.status(200).json({
      success: true,
      count: users.length,
      data: { users },
    });
  } catch (error) {
    next(error);
  }
};

const reviewApproval = async (req, res, next) => {
  try {
    const user = await authService.reviewUserApproval(req.params.id, req.body, req.user);
    res.status(200).json({
      success: true,
      message: `User ${user.approvalStatus.toLowerCase()} successfully`,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  verifyOtp,
  resendOtp,
  getProfile,
  logout,
  getPendingUsers,
  getAllUsers,
  reviewApproval,
};
