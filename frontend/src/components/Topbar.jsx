// ======================================================
// Topbar.jsx
// Top navigation bar displayed on all authenticated pages.
//
// Purpose:
// - Shows the page title
// - Welcomes the logged-in user
// - Displays the user's avatar
//
// This component is reused across all dashboard pages.
// ======================================================

// Material UI Components
import {
  AppBar,
  Avatar,
  Box,
  Toolbar,
  Typography,
} from "@mui/material";

function Topbar() {

  // ======================================================
  // Temporary User Information
  // ======================================================
  // For now, the user's name is hardcoded.
  // Later, we'll fetch it from the backend after login.

  const userName = "Mahitha";

  return (

    <AppBar
      position="static"
      elevation={1}
      color="inherit"
    >

      <Toolbar>

        {/* Left Section */}
        <Box sx={{ flexGrow: 1 }}>

          <Typography
            variant="h5"
            fontWeight="bold"
          >
            Dashboard
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
          >
            Welcome back, {userName} 👋
          </Typography>

        </Box>

        {/* Right Section - User Avatar */}

        <Avatar
          sx={{
            bgcolor: "primary.main",
          }}
        >
          {userName.charAt(0)}
        </Avatar>

      </Toolbar>

    </AppBar>

  );
}

export default Topbar;