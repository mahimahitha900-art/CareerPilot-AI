import { useEffect, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Typography,
} from "@mui/material";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useNavigate } from "react-router-dom";

import api from "../api/api";

function ResumeScoreChart() {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.get("/resume/history");
        const resumes = res.data.data || [];

        const scoredResumes = resumes
          .filter((r) => r.resume_score !== null && r.resume_score !== undefined)
          .slice()
          .reverse()
          .map((r) => ({
            version: `V${r.version}`,
            score: r.resume_score,
          }));

        setData(scoredResumes);
      } catch {
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  return (
    <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6" fontWeight="bold" gutterBottom>
          Resume Score Progress
        </Typography>

        {loading ? (
          <Box
            sx={{
              height: 300,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <CircularProgress size={30} />
          </Box>
        ) : data.length === 0 ? (
          <Box
            sx={{
              height: 300,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              textAlign: "center",
              px: 2,
            }}
          >
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Upload and analyze a resume to track your ATS score progression over time.
            </Typography>
            <Button variant="outlined" onClick={() => navigate("/resume")}>
              Go to Resume Analyzer
            </Button>
          </Box>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="version" />
              <YAxis domain={[0, 100]} />
              <Tooltip
                formatter={(val) => [`${val} / 100`, "Score"]}
                contentStyle={{
                  borderRadius: 8,
                  border: "none",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                }}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#1976d2"
                strokeWidth={3}
                dot={{ r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

export default ResumeScoreChart;
