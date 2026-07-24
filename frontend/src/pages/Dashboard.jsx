// ======================================================
// Dashboard.jsx
// Dashboard page displayed after successful login.
//
// Purpose:
// - Displays live dashboard statistics
// - Shows resume score chart
// - Displays AI insights
// - Displays recent activity
// - Welcomes the user
// ======================================================

import { useEffect, useState } from "react";

// ======================================================
// Layout
// ======================================================

import DashboardLayout from "../components/DashboardLayout";

// ======================================================
// Dashboard Components
// ======================================================

import StatCard from "../components/StatCard";
import ResumeScoreChart from "../components/ResumeScoreChart";
import AIInsights from "../components/AIInsights";
import RecentActivity from "../components/RecentActivity";

// ======================================================
// Services
// ======================================================

import { getDashboardSummary } from "../services/dashboardService";

// ======================================================
// Material UI Components
// ======================================================

import {
  Box,
  Grid,
  Paper,
  Typography,
} from "@mui/material";

// ======================================================
// Material UI Icons
// ======================================================

import AutoGraphIcon from "@mui/icons-material/AutoGraph";
import WorkIcon from "@mui/icons-material/Work";
import QuestionAnswerIcon from "@mui/icons-material/QuestionAnswer";
import DescriptionIcon from "@mui/icons-material/Description";

function Dashboard() {

  // ======================================================
  // Dashboard Summary State
  // ======================================================

  const [summary, setSummary] = useState({
    resume_score: 0,
    jobs: 0,
    interviews: 0,
    resume_versions: 0,
  });

  // ======================================================
  // Fetch Dashboard Summary
  // ======================================================

  useEffect(() => {

    const fetchDashboard = async () => {

      try {

        const data = await getDashboardSummary();

        setSummary(data);

      } catch (error) {

        console.error("Dashboard Error:", error);

      }

    };

    fetchDashboard();

  }, []);

  // ======================================================
  // Dashboard Cards
  // ======================================================

  const dashboardStats = [
    {
      title: "Resume Score",
      value: summary.resume_score,
      icon: <AutoGraphIcon color="primary" />,
      color: "primary.main",
    },
    {
      title: "Jobs",
      value: summary.jobs,
      icon: <WorkIcon color="success" />,
      color: "success.main",
    },
    {
      title: "Interviews",
      value: summary.interviews,
      icon: <QuestionAnswerIcon color="warning" />,
      color: "warning.main",
    },
    {
      title: "Resume Versions",
      value: summary.resume_versions,
      icon: <DescriptionIcon color="secondary" />,
      color: "secondary.main",
    },
  ];

  return (

    <DashboardLayout>

      {/* ======================================================
          Statistics Cards
      ====================================================== */}

      <Grid container spacing={3}>

        {dashboardStats.map((card) => (

          <Grid
            key={card.title}
            size={{ xs: 12, sm: 6, md: 3 }}
          >

            <StatCard
              title={card.title}
              value={card.value}
              icon={card.icon}
              color={card.color}
            />

          </Grid>

        ))}

      </Grid>

      {/* ======================================================
          Resume Score Chart & AI Insights
      ====================================================== */}

      <Grid
        container
        spacing={3}
        sx={{ mt: 1 }}
      >

        <Grid size={{ xs: 12, md: 8 }}>

          <ResumeScoreChart />

        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>

          <AIInsights />

        </Grid>

      </Grid>

      {/* ======================================================
          Welcome Card
      ====================================================== */}

      <Paper
        elevation={2}
        sx={{
          mt: 4,
          p: 3,
          borderRadius: 3,
        }}
      >

        <Typography
          variant="h5"
          fontWeight="bold"
        >
          🎉 Welcome to CareerPilot AI
        </Typography>

        <Typography
          sx={{
            mt: 2,
            lineHeight: 1.8,
          }}
          color="text.secondary"
        >
          Your AI-powered career assistant is ready.
          Upload your resume, compare it with job
          descriptions, generate AI interview questions,
          and monitor your career progress from one
          dashboard.
        </Typography>

      </Paper>

      {/* ======================================================
          Recent Activity
      ====================================================== */}

      <Box sx={{ mt: 4 }}>

        <RecentActivity />

      </Box>

    </DashboardLayout>

  );

}

export default Dashboard;