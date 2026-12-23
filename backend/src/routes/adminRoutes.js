import { Router } from "express";
import { deleteUser, listUsers } from "../controllers/adminController.js";

const router = Router();

router.get("/users", listUsers);
router.delete("/users/:email", deleteUser);

export default router;
