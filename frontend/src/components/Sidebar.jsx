// ======================================================
// Sidebar.jsx
// Left navigation panel for CareerPilot AI.
//
// Purpose:
// - Allows users to navigate between pages
// - Highlights the current page automatically
// - Provides a Logout option
//
// This sidebar is reused across all authenticated pages.
// ======================================================

// React Router Hooks
import { useNavigate, useLocation } from "react-router-dom";

// Material UI Components
import {
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Toolbar,
  Typography,
  Divider,
} from "@mui/material";

// Material UI Icons
import DashboardIcon from "@mui/icons-material/Dashboard";
import DescriptionIcon from "@mui/icons-material/Description";
import WorkIcon from "@mui/icons-material/Work";
import QuestionAnswerIcon from "@mui/icons-material/QuestionAnswer";
import BarChartIcon from "@mui/icons-material/BarChart";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";

// Sidebar width
const drawerWidth = 240;

function Sidebar() {

  // Used for page navigation
  const navigate = useNavigate();

  // Gives the current URL path
  // Example:
  // /dashboard
  // /resume
  const location = useLocation();

  // ======================================================
  // Sidebar Menu Items
  // ======================================================

  const menuItems = [
    {
      text: "Dashboard",
      icon: <DashboardIcon />,
      path: "/dashboard",
    },
    {
      text: "Resume",
      icon: <DescriptionIcon />,
      path: "/resume",
    },
    {
      text: "Jobs",
      icon: <WorkIcon />,
      path: "/jobs",
    },
    {
      text: "Interview",
      icon: <QuestionAnswerIcon />,
      path: "/interview",
    },
    {
      text: "Analytics",
      icon: <BarChartIcon />,
      path: "/analytics",
    },
    {
      text: "Profile",
      icon: <PersonIcon />,
      path: "/profile",
    },
  ];

  // ======================================================
  // Logout Function
  // ======================================================

  const handleLogout = () => {

    // Remove JWT token
    localStorage.removeItem("access_token");

    // Redirect user to Login page
    navigate("/");
  };

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,

        "& .MuiDrawer-paper": {
          width: drawerWidth,
          boxSizing: "border-box",
        },
      }}
    >

      {/* Space for Topbar */}
      <Toolbar>

        <Typography
          variant="h6"
          fontWeight="bold"
        >
          CareerPilot AI
        </Typography>

      </Toolbar>

      <Divider />

      {/* ======================================================
          Navigation Menu
          ====================================================== */}

      <List>

        {menuItems.map((item) => (

          <ListItemButton
            key={item.text}

            // Navigate to selected page
            onClick={() => navigate(item.path)}

            // Highlight active page
            selected={location.pathname === item.path}
          >

            <ListItemIcon>
              {item.icon}
            </ListItemIcon>

            <ListItemText
              primary={item.text}
            />

          </ListItemButton>

        ))}

      </List>

      <Divider />

      {/* ======================================================
          Logout
          ====================================================== */}

      <List>

        <ListItemButton
          onClick={handleLogout}
        >

          <ListItemIcon>
            <LogoutIcon />
          </ListItemIcon>

          <ListItemText
            primary="Logout"
          />

        </ListItemButton>

      </List>

    </Drawer>
  );
}

export default Sidebar;