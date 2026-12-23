import { User } from "../models/User.js";
import { sendError, toPublicUser } from "../utils/userHelpers.js";

export async function listUsers(req, res) {
  const users = (await User.find().sort({ createdAt: 1 })).map(toPublicUser);

  return res.json({
    ok: true,
    users,
    stats: {
      total: users.length,
      admins: users.filter((user) => user.role === "admin").length,
      members: users.filter((user) => user.role !== "admin").length,
      withPhone: users.filter((user) => Boolean(user.phone)).length,
    },
  });
}

export async function deleteUser(req, res) {
  const targetEmail = decodeURIComponent(req.params.email || "").trim().toLowerCase();

  if (!targetEmail) {
    return sendError(res, 400, "User not found.");
  }

  if (req.user.email === targetEmail) {
    return sendError(res, 400, "You cannot delete your own admin account.");
  }

  const targetUser = await User.findOne({ email: targetEmail });
  if (!targetUser) {
    return sendError(res, 404, "User not found.");
  }

  if (targetUser.role === "admin") {
    const remainingAdmins = await User.countDocuments({
      role: "admin",
      email: { $ne: targetEmail },
    });

    if (remainingAdmins === 0) {
      return sendError(res, 400, "The last admin account cannot be deleted.");
    }
  }

  await targetUser.deleteOne();

  return res.json({
    ok: true,
    message: `${targetUser.name} was removed.`,
  });
}
