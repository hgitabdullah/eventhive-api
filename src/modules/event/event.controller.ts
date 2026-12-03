import type { Request, Response } from "express";
import { event_service } from "./event.service";
import { create_event_schema, update_event_schema } from "./event.validation";
import { parse_id, validate } from "../../utils/validate";
import send_response from "../../utils/send_response";

const create_event = async (req: Request, res: Response) => {
  const payload = validate(create_event_schema, req.body);
  // organizer_id always comes from the token, never from the body
  const event = await event_service.create_event(payload, req.user!.id);

  send_response(res, {
    status_code: 201,
    message: "Event created successfully",
    data: event,
  });
};

const get_all_events = async (req: Request, res: Response) => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : undefined;
  const events = await event_service.get_all_events(search);

  send_response(res, {
    status_code: 200,
    message: "Events retrieved successfully",
    data: events,
  });
};

const get_single_event = async (req: Request, res: Response) => {
  const event_id = parse_id(req.params.id);
  const event = await event_service.get_single_event(event_id);

  send_response(res, {
    status_code: 200,
    message: "Event retrieved successfully",
    data: event,
  });
};

const update_event = async (req: Request, res: Response) => {
  const event_id = parse_id(req.params.id);
  const payload = validate(update_event_schema, req.body);
  const event = await event_service.update_event(
    event_id,
    payload,
    req.user!.id,
  );

  send_response(res, {
    status_code: 200,
    message: "Event updated successfully",
    data: event,
  });
};

const delete_event = async (req: Request, res: Response) => {
  const event_id = parse_id(req.params.id);
  await event_service.delete_event(event_id, req.user!.id);

  send_response(res, {
    status_code: 200,
    message: "Event deleted successfully",
    data: null,
  });
};

export const event_controller = {
  create_event,
  get_all_events,
  get_single_event,
  update_event,
  delete_event,
};
