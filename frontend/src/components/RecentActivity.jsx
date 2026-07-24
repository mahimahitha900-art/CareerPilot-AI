// ======================================================
// RecentActivity.jsx
// Displays user's recent activities.
//
// Purpose:
// - Shows latest actions performed by the user
// - Makes dashboard informative
//
// Future:
// Activities will be fetched from FastAPI.
// ======================================================

import {
  Card,
  CardContent,
  Typography,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
} from "@mui/material";

import HistoryIcon from "@mui/icons-material/History";

function RecentActivity() {

  // ======================================================
  // Temporary Activities
  // Later fetched from backend.
  // ======================================================

  const activities = [
    "Resume Version 5 uploaded",
    "Job Description added",
    "Interview questions generated",
    "Resume score improved to 85",
  ];

  return (

    <Card
  elevation={3}
  sx={{
    borderRadius: 3,
  }}
>

      <CardContent>

        <Typography
          variant="h6"
          fontWeight="bold"
          gutterBottom
        >
          Recent Activity
        </Typography>

        <List>

          {activities.map((activity, index) => (

            <div key={index}>

              <ListItem>

                <ListItemIcon>
                  <HistoryIcon color="primary" />
                </ListItemIcon>

                <ListItemText primary={activity} />

              </ListItem>

              {index !== activities.length - 1 && (
                <Divider />
              )}

            </div>

          ))}

        </List>

      </CardContent>

    </Card>

  );

}

export default RecentActivity;