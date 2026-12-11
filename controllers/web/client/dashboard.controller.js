import { getMemberOverview } from "../../../services/analytics/dashboard.service.js";
import { calculateBMI } from "../../../utils/calculators/bmi.js";
import { clearAuthCookie } from "../../../utils/helpers/authCookie.js";

export const clientDashboard = async (req, res, next) => {
  try {
    // Tokens issued before profileId was added: force a fresh login.
    // (Never query with id: undefined - TypeORM would match any row.)
    if (!req.user.profileId) {
      clearAuthCookie(res);
      return res.redirect("/login");
    }
    const overview = await getMemberOverview(req.user.profileId);
    const { latest, previous } = overview;

    const bmi = latest ? latest.bmi ?? calculateBMI(Number(latest.weight), Number(latest.height)) : null;
    const weightChange =
      latest && previous ? Number((Number(latest.weight) - Number(previous.weight)).toFixed(1)) : null;

    res.page("client/dashboard", { title: "My Dashboard", ...overview, bmi, weightChange }, "client");
  } catch (error) {
    next(error);
  }
};
