export const trainerDashboard = async (req, res, next) => {
  try {
    // Client assignments, workouts and diet plans arrive in Phase 2
    res.page("trainer/dashboard", { title: "Dashboard" }, "trainer");
  } catch (error) {
    next(error);
  }
};
