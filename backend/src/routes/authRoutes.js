import { Router } from "express";
import {
  completeRegister,
  findAccountForReset,
  googleConfig,
  googleLogin,
  login,
  me,
  resetPassword,
  sendPasswordOtp,
  sendRegisterOtp,
  verifyPasswordOtp,
  verifyRegisterOtp,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.post("/login", login);
router.get("/google/config", googleConfig);
router.post("/google", googleLogin);
router.get("/me", requireAuth, me);
router.post("/register/otp", sendRegisterOtp);
router.post("/register/verify", verifyRegisterOtp);
router.post("/register/complete", completeRegister);
router.post("/forgot/find", findAccountForReset);
router.post("/forgot/otp", sendPasswordOtp);
router.post("/forgot/verify", verifyPasswordOtp);
router.post("/forgot/reset", resetPassword);

export default router;
