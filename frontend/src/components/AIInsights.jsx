// ======================================================
// AIInsights.jsx
// Displays AI-generated career suggestions.
//
// Purpose:
// - Show resume improvement tips
// - Show interview preparation advice
// - Display career recommendations
//
// Currently uses static suggestions.
// Later these will come from the Gemini AI backend.
// ======================================================

import {
  Card,
  CardContent,
  Typography,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from "@mui/material";

import LightbulbIcon from "@mui/icons-material/Lightbulb";

function AIInsights() {

  // ======================================================
  // Temporary AI Suggestions
  // Later fetched from Gemini AI backend.
  // ======================================================

  const suggestions = [
    "Add more measurable achievements to your resume.",
    "Improve SQL and Python project descriptions.",
    "Practice Data Structures for interviews.",
    "Tailor your resume for each job application.",
  ];

  return (

    <Card
      elevation={3}
      sx={{
        borderRadius: 3,
        height: "100%",
      }}
    >

      <CardContent>

        <Typography
          variant="h6"
          fontWeight="bold"
          gutterBottom
        >
          AI Insights
        </Typography>

        <List>

          {suggestions.map((tip, index) => (

            <ListItem key={index}>

              <ListItemIcon>
                <LightbulbIcon color="warning" />
              </ListItemIcon>

              <ListItemText primary={tip} />

            </ListItem>

          ))}

        </List>

      </CardContent>

    </Card>

  );

}

export default AIInsights;