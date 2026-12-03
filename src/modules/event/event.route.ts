import { Router } from "express";
import { event_controller } from "./event.controller";
import auth from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../types";

const router = Router();

router.get("/", event_controller.get_all_events);
router.get("/:id", event_controller.get_single_event);
router.post("/", auth(USER_ROLE.organizer), event_controller.create_event);
router.patch("/:id", auth(USER_ROLE.organizer), event_controller.update_event);
router.delete("/:id", auth(USER_ROLE.organizer), event_controller.delete_event);

export const event_route = router;
