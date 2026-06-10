export const generateCode = (prefix, id, length = 5) => {
  return `${prefix}${String(id).padStart(length, "0")}`;
};
