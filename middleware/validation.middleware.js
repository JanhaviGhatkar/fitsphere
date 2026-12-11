import { errorResponse } from "../utils/response/apiResponse.js";
import { validateBody } from "../utils/helpers/validate.js";

// API only: validates req.body and answers 400 JSON with every message on failure.
// Web controllers call validateBody() themselves and re-render the form.
export const validate = (schema) => (req, res, next) => {
  const { value, errors } = validateBody(schema, req.body);
  if (errors) return errorResponse(res, "Validation failed", errors, 400);
  req.body = value;
  next();
};
