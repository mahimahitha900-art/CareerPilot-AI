// ======================================================
// DashboardLayout.jsx
// Common layout used by all authenticated pages.
//
// Purpose:
// - Displays the Top Navigation Bar
// - Displays the Sidebar
// - Provides a content area for each page
//
// This layout will be reused by:
// Dashboard
// Resume
// Jobs
// Interview
// Analytics
// Profile
// ======================================================

import { Box } from "@mui/material";

// Reusable Components
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

function DashboardLayout({ children }) {
  return (
    <Box sx={{ display: "flex" }}>

      {/* ======================================================
          Sidebar Navigation
          ====================================================== */}
      <Sidebar />

      {/* ======================================================
          Right Side of the Screen
          Contains:
          - Topbar
          - Page Content
          ====================================================== */}
      <Box
        sx={{
          flexGrow: 1,
          minHeight: "100vh",
          bgcolor: "#f5f5f5",
        }}
      >

        {/* Top Navigation Bar */}
        <Topbar />

        {/* ======================================================
            Dynamic Page Content

            "children" represents whichever page is currently
            being displayed (Dashboard, Resume, Jobs, etc.)
            ====================================================== */}
        <Box
          sx={{
            p: 4,
          }}
        >
          {children}
        </Box>

      </Box>

    </Box>
  );
}

export default DashboardLayout;