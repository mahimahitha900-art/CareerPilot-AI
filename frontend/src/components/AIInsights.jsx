import { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import api from "../api/api";

function AIInsights() {
  const [tips, setTips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const collected = [];

        try {
          const res = await api.get("/resume/latest");
          const current = res.data.data;
          if (current?.analysis?.resume_improvements?.length) {
            collected.push(current.analysis.resume_improvements[0]);
          }
          if (current?.analysis?.career_recommendations?.length) {
            collected.push(current.analysis.career_recommendations[0]);
          }
        } catch {
          // ignore if no resume uploaded yet
        }

        try {
          const matchRes = await api.get("/jobs/match/latest");
          const match = matchRes.data.data;
          if (match?.recommendations?.length) {
            collected.push(match.recommendations[0]);
          }
        } catch {
          // ignore if no match exists yet
        }

        if (collected.length < 3) {
          collected.push(
            "Practice technical, behavioral (STAR), and coding questions in AI Interview Prep."
          );
          collected.push(
            "Include measurable impact (metrics, latency gains, user scale) in project bullets."
          );
          collected.push(
            "Compare your updated resume against target job descriptions to close skill gaps."
          );
        }

        setTips(collected.slice(0, 4));
      } finally {
        setLoading(false);
      }
    };

    fetchInsights();
  }, []);

  return (
    <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          AI Career Insights
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <List disablePadding>
            {tips.map((tip, index) => (
              <ListItem
                key={index}
                disableGutters
                sx={{ py: 1, alignItems: "flex-start" }}
              >
                <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                  <LightbulbIcon color="warning" fontSize="small" />
                </ListItemIcon>
                <ListItemText
                  primary={tip}
                  slotProps={{
                    primary: {
                      variant: "body2",
                      color: "text.secondary",
                      lineHeight: 1.5,
                    },
                  }}
                />
              </ListItem>
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  );
}

export default AIInsights;
