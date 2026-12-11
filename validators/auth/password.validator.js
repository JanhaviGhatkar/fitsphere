import Joi from "joi";

export const passwordRule = () =>
  Joi.string()
    .min(8)
    .max(64)
    .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .messages({
      "string.min": "Password must be at least 8 characters",
      "string.pattern.base": "Password must contain letters and numbers",
    });

export const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({ "any.required": "Enter your current password" }),
  newPassword: passwordRule().required().messages({ "any.required": "Enter a new password" }),
  confirmPassword: Joi.any().valid(Joi.ref("newPassword")).required().messages({
    "any.only": "Passwords don't match",
    "any.required": "Confirm your new password",
  }),
});
