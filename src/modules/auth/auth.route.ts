import { Router } from "express";
import { auth_controller } from "./auth.controller";

const router = Router();

router.post("/signup", auth_controller.signup);
router.post("/login", auth_controller.login);

export const auth_route = router;
