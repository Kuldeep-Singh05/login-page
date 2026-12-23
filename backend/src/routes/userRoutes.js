import { Router } from "express";
import { changePassword, updateProfile } from "../controllers/userController.js";

const router = Router();

router.put("/profile", updateProfile);
router.put("/password", changePassword);

export default router;
