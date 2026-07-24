// ======================================================
// StatCard.jsx
// Reusable Dashboard Card Component
//
// Purpose:
// - Displays a dashboard statistic
// - Used for Resume Score, Jobs,
//   Interviews, Resume Versions, etc.
//
// This component is reusable.
// We simply pass different values using props.
// ======================================================

// Material UI Components
import {
  Card,
  CardContent,
  Typography,
  Box,
} from "@mui/material";

function StatCard({

  // Title shown at the top of the card
  title,

  // Main value displayed
  value,

  // Icon displayed on the right
  icon,

  // Color used for the value text
  color = "primary.main",

}) {

  return (

    <Card
      elevation={3}
      sx={{
        borderRadius: 3,
        height: "100%",
      }}
    >

      <CardContent>

        {/* ======================================================
            Card Header
            ====================================================== */}

        <Box
          display="flex"
          justifyContent="space-between"
          alignItems="center"
        >

          <Typography
            variant="subtitle1"
            color="text.secondary"
          >
            {title}
          </Typography>

          {icon}

        </Box>

        {/* ======================================================
            Card Value
            ====================================================== */}

        <Typography
          variant="h4"
          fontWeight="bold"
          sx={{
            mt: 3,
            color: color,
          }}
        >
          {value}
        </Typography>

      </CardContent>

    </Card>

  );
}

export default StatCard;