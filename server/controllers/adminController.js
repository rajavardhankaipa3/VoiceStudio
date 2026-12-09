const mongoose = require("mongoose");
const User = require("../models/User");

// ==========================================
// 1. Administrator Profile
// ==========================================

const getAdminProfile = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Administrator access granted.",
    admin: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      isActive: req.user.isActive,
      createdAt: req.user.createdAt,
    },
  });
};

// ==========================================
// 2. Format User Response
// ==========================================

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

// ==========================================
// 3. Escape Search Characters
// ==========================================

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// ==========================================
// 4. Get All Users
// ==========================================

const getAllUsers = async (req, res) => {
  try {
    const {
      search = "",
      role = "all",
      status = "all",
      page = "1",
      limit = "10",
    } = req.query;

    // Validate query parameters

    if (
      [search, role, status, page, limit].some(
        (value) => typeof value !== "string"
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters.",
      });
    }

    if (search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search cannot exceed 100 characters.",
      });
    }

    if (!["all", "user", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role filter.",
      });
    }

    if (
      !["all", "active", "inactive"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid status filter.",
      });
    }

    // Validate pagination

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isSafeInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > 10000 ||
      !Number.isSafeInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    const skip = (pageNumber - 1) * limitNumber;

    const filter = {};

    // Search by name or email

    if (search.trim()) {
      const safeSearch = escapeRegex(search.trim());

      filter.$or = [
        {
          name: {
            $regex: safeSearch,
            $options: "i",
          },
        },
        {
          email: {
            $regex: safeSearch,
            $options: "i",
          },
        },
      ];
    }

    // Filter by role

    if (role !== "all") {
      filter.role = role;
    }

    // Filter by account status

    if (status === "active") {
      filter.isActive = true;
    }

    if (status === "inactive") {
      filter.isActive = false;
    }

    // Retrieve users and total count

    const [users, totalUsers] = await Promise.all([
      User.find(filter)
        .select(
          "name email role isActive createdAt updatedAt"
        )
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limitNumber)
        .lean(),

      User.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(
      totalUsers / limitNumber
    );

    return res.status(200).json({
      success: true,
      message: "Users retrieved successfully.",

      users: users.map(formatUser),

      pagination: {
        currentPage: pageNumber,
        pageSize: limitNumber,
        totalUsers,
        totalPages,
        hasNextPage: pageNumber < totalPages,
        hasPreviousPage: pageNumber > 1,
      },

      filters: {
        search: search.trim(),
        role,
        status,
      },
    });

  } catch (error) {
    console.error(
      "Get all users error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve users.",
    });
  }
};

// ==========================================
// 5. Get Individual User
// ==========================================

const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    const user = await User.findById(id)
      .select(
        "name email role isActive createdAt updatedAt"
      )
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User retrieved successfully.",
      user: formatUser(user),
    });

  } catch (error) {
    console.error(
      "Get user details error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve user details.",
    });
  }
};
// ==========================================
// 6. Update User Account Status
// ==========================================

const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body || {};

    // Validate user ID

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    // Validate account status

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false.",
      });
    }

    // Prevent self-modification

    if (req.user._id.toString() === id.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: "You cannot modify your own account status.",
      });
    }

    // Update normal users only

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: id,
        role: "user",
      },
      {
        $set: {
          isActive,
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    )
      .select(
        "name email role isActive createdAt updatedAt"
      )
      .lean();

    if (!updatedUser) {
      const existingUser = await User.findById(id)
        .select("role")
        .lean();

      if (!existingUser) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      return res.status(403).json({
        success: false,
        message: "Administrator accounts cannot be modified.",
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "User account activated successfully."
        : "User account deactivated successfully.",

      user: formatUser(updatedUser),
    });

  } catch (error) {
    console.error(
      "Update user status error:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Unable to update user status.",
    });
  }
};

// ==========================================
// Export Controllers
// ==========================================

module.exports = {
  getAdminProfile,
  getAllUsers,
  getUserById,
  updateUserStatus,
};