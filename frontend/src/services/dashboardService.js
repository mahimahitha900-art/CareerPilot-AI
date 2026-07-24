// ======================================================
// dashboardService.js
//
// Dashboard API functions.
//
// Purpose:
// Fetch dashboard summary from FastAPI.
// ======================================================

import api from "../api/api";

export const getDashboardSummary = async () => {

  const response = await api.get("/dashboard/summary");

  return response.data;

};