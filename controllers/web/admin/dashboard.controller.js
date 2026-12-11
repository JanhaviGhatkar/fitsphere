import { getAdminStats } from "../../../services/analytics/dashboard.service.js";

export const adminDashboard = async (req, res, next) => {
  try {
    const stats = await getAdminStats();
    res.page("admin/dashboard", { title: "Dashboard", stats }, "admin");
  } catch (error) {
    next(error);
  }
};
