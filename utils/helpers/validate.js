/**
 * Runs a Joi schema and returns { value, errors } instead of throwing.
 * Used by the API validation middleware and by web controllers
 * (which re-render the form instead of returning JSON).
 */
export const validateBody = (schema, body) => {
  const { error, value } = schema.validate(body ?? {}, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (!error) return { value, errors: null };

  return {
    value,
    errors: error.details.map((d) => ({
      field: d.path.join("."),
      message: d.message.replace(/"/g, ""),
    })),
  };
};

/**
 * For list filters (?q=&status=&page=): keep the valid ones, silently drop invalid ones,
 * so a hand-edited URL shows an unfiltered list instead of an error.
 */
export const cleanQuery = (schema, query) => {
  const { value, errors } = validateBody(schema, query);
  if (!errors) return value;
  const bad = new Set(errors.map((e) => e.field.split(".")[0]));
  return Object.fromEntries(Object.entries(value || {}).filter(([k]) => !bad.has(k)));
};
