/*
 * Helpers for web forms: turn validation / service errors into
 * { errors: { field: message }, error: "general message" } for re-rendering.
 */

export const fieldErrors = (errors = []) => {
  const out = {};
  for (const e of errors) {
    const key = e.field || "_form";
    if (!out[key]) out[key] = e.message;
  }
  return out;
};

/**
 * Known (4xx) service errors become form messages; anything else is re-thrown
 * so the error page / logs handle it.
 */
export const formErrorFrom = (error) => {
  if (!error.statusCode || error.statusCode >= 500) throw error;
  if (error.field) return { errors: { [error.field]: error.message }, status: error.statusCode };
  return { errors: { _form: error.message }, status: error.statusCode };
};

// Unticked checkboxes are not sent by browsers; make them explicit "0"
export const withCheckboxes = (body = {}, names = []) => {
  const copy = { ...body };
  for (const name of names) if (copy[name] === undefined) copy[name] = "0";
  return copy;
};
