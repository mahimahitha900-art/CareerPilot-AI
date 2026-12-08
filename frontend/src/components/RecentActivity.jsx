import { useEffect, useState } from "react";
import {
  Box,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
} from "@mui/material";

import HistoryIcon from "@mui/icons-material/History";
import DescriptionIcon from "@mui/icons-material/Description";
import WorkIcon from "@mui/icons-material/Work";
import QuestionAnswerIcon from "@mui/icons-material/QuestionAnswer";
import api from "../api/api";

function RecentActivity() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const events = [];

        try {
          const resRes = await api.get("/resume/history");
          const resumes = resRes.data.data || [];
          resumes.slice(0, 2).forEach((r) => {
            events.push({
              title: `Uploaded Resume Version ${r.version} (${r.filename})`,
              subtitle: r.resume_score !== null && r.resume_score !== undefined
                ? `ATS Score: ${r.resume_score}/100`
                : "Ready for AI analysis",
              icon: <DescriptionIcon color="primary" />,
              date: r.uploaded_at ? new Date(r.uploaded_at) : new Date(0),
            });
          });
        } catch {
          // ignore
        }

        try {
          const jobsRes = await api.get("/jobs/");
          const jobs = jobsRes.data.data || [];
          jobs.slice(0, 2).forEach((j) => {
            events.push({
              title: `Saved Target Job: ${j.job_title}`,
              subtitle: j.company ? `At ${j.company}` : "Saved to profile",
              icon: <WorkIcon color="success" />,
              date: j.uploaded_at ? new Date(j.uploaded_at) : new Date(0),
            });
          });
        } catch {
          // ignore
        }

        try {
          const ivRes = await api.get("/interview/history");
          const sessions = ivRes.data.data || [];
          if (sessions.length > 0) {
            const latest = sessions[0];
            events.push({
              title: latest.job_title
                ? `Generated AI Interview Prep (${latest.job_title})`
                : "Generated AI Interview Practice Set",
              subtitle: "Technical, Behavioral, HR & Coding questions",
              icon: <QuestionAnswerIcon color="secondary" />,
              date: latest.created_at ? new Date(latest.created_at) : new Date(0),
            });
          }
        } catch {
          // ignore
        }

        events.sort((a, b) => b.date - a.date);

        if (events.length === 0) {
          setActivities([
            {
              title: "Account Created",
              subtitle: "Welcome to CareerPilot AI! Start by uploading your resume.",
              icon: <HistoryIcon color="primary" />,
            },
          ]);
        } else {
          setActivities(events.slice(0, 5));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchActivities();
  }, []);

  return (
    <Card elevation={2} sx={{ borderRadius: 3 }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          Recent Activity
        </Typography>

        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
            <CircularProgress size={24} />
          </Box>
        ) : (
          <List disablePadding>
            {activities.map((activity, index) => (
              <Box key={index}>
                <ListItem disableGutters sx={{ py: 1.5 }}>
                  <ListItemIcon sx={{ minWidth: 42 }}>
                    {activity.icon}
                  </ListItemIcon>
                  <ListItemText
                    primary={activity.title}
                    secondary={activity.subtitle}
                    slotProps={{
                      primary: { fontWeight: "600", variant: "body2" },
                      secondary: { variant: "caption", color: "text.secondary" },
                    }}
                  />
                </ListItem>
                {index < activities.length - 1 && <Divider />}
              </Box>
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  );
}

export default RecentActivity;
