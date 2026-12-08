import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import AutoGraphIcon from "@mui/icons-material/AutoGraph";
import WorkIcon from "@mui/icons-material/Work";
import QuestionAnswerIcon from "@mui/icons-material/QuestionAnswer";
import PsychologyIcon from "@mui/icons-material/Psychology";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import DashboardLayout from "../components/DashboardLayout";
import api from "../api/api";

function Analytics() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [matchingNow, setMatchingNow] = useState(false);
  const [error, setError] = useState("");

  const [summary, setSummary] = useState({
    resume_score: 0,
    jobs: 0,
    interviews: 0,
    resume_versions: 0,
  });

  const [resumeHistory, setResumeHistory] = useState([]);
  const [latestResumeAnalysis, setLatestResumeAnalysis] = useState(null);
  const [latestJob, setLatestJob] = useState(null);
  const [matchData, setMatchData] = useState(null);

  const fetchAllAnalyticsData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      try {
        const sumRes = await api.get("/dashboard/summary");
        setSummary(sumRes.data);
      } catch {
        // ignore
      }

      try {
        const resHistoryRes = await api.get("/resume/history");
        setResumeHistory(resHistoryRes.data.data || []);
      } catch {
        setResumeHistory([]);
      }

      try {
        const latestRes = await api.get("/resume/latest");
        setLatestResumeAnalysis(latestRes.data.data?.analysis || null);
      } catch {
        setLatestResumeAnalysis(null);
      }

      try {
        const jobRes = await api.get("/jobs/latest");
        const job = jobRes.data.data || null;
        setLatestJob(job);
        if (job?.latest_match) {
          setMatchData(job.latest_match);
        } else {
          const matchRes = await api.get("/jobs/match/latest");
          setMatchData(matchRes.data.data || null);
        }
      } catch {
        setLatestJob(null);
        setMatchData(null);
      }
    } catch {
      setError("Failed to compile analytics data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllAnalyticsData();
  }, [fetchAllAnalyticsData]);

  const handleRunMatch = async () => {
    try {
      setMatchingNow(true);
      setError("");
      const matchRes = await api.post("/jobs/match");
      setMatchData(matchRes.data.data || null);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to run job match.");
    } finally {
      setMatchingNow(false);
    }
  };

  const chartData = resumeHistory
    .filter((r) => r.resume_score !== null && r.resume_score !== undefined)
    .slice()
    .reverse()
    .map((r) => ({
      version: `V${r.version}`,
      score: r.resume_score,
      filename: r.filename,
    }));

  const resumeScore = summary.resume_score || 0;
  const matchScore = matchData?.match_score || 0;
  const interviewMastery = Math.min(summary.interviews * 25, 100);
  const readinessScore = Math.min(
    Math.round(resumeScore * 0.45 + matchScore * 0.35 + interviewMastery * 0.2),
    100
  );

  const demonstratedSkills =
    matchData?.matching_skills?.length > 0
      ? matchData.matching_skills
      : latestResumeAnalysis?.technical_skills || [];

  const recommendedSkills =
    matchData?.missing_skills?.length > 0
      ? matchData.missing_skills
      : latestResumeAnalysis?.missing_skills || [];

  const actionItems = [
    ...(matchData?.recommendations || []),
    ...(latestResumeAnalysis?.resume_improvements || []),
    ...(latestResumeAnalysis?.career_recommendations || []),
  ].slice(0, 4);

  const getScoreColor = (score) => {
    if (score >= 80) return "success.main";
    if (score >= 60) return "warning.main";
    return "error.main";
  };

  if (loading) {
    return (
      <DashboardLayout>
        <Box
          sx={{
            minHeight: "60vh",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <CircularProgress />
        </Box>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="bold">
          Career & Placement Analytics
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Track your placement readiness score, ATS resume evolution, skill alignment, and interview milestones.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {/* Top KPI Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary" fontWeight="500">
                  Readiness Score
                </Typography>
                <TrendingUpIcon color="primary" />
              </Stack>
              <Typography
                variant="h3"
                fontWeight="bold"
                sx={{ color: getScoreColor(readinessScore), my: 1 }}
              >
                {readinessScore}%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={readinessScore}
                color={readinessScore >= 75 ? "success" : "primary"}
                sx={{ height: 6, borderRadius: 3, mb: 1 }}
              />
              <Typography variant="caption" color="text.secondary">
                {readinessScore >= 80
                  ? "Interview Ready"
                  : readinessScore > 0
                  ? "Optimization in progress"
                  : "Upload resume & match a job"}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary" fontWeight="500">
                  ATS Resume Score
                </Typography>
                <AutoGraphIcon color="success" />
              </Stack>
              <Typography variant="h3" fontWeight="bold" color="success.main" sx={{ my: 1 }}>
                {resumeScore}/100
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Across {summary.resume_versions} version{summary.resume_versions === 1 ? "" : "s"}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary" fontWeight="500">
                  Job Match Score
                </Typography>
                <WorkIcon color="warning" />
              </Stack>
              <Typography variant="h3" fontWeight="bold" color="warning.main" sx={{ my: 1 }}>
                {matchData?.match_score !== undefined ? `${matchData.match_score}%` : "N/A"}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {latestJob ? latestJob.job_title : "No job analyzed yet"}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Typography variant="body2" color="text.secondary" fontWeight="500">
                  Interviews Practiced
                </Typography>
                <QuestionAnswerIcon color="secondary" />
              </Stack>
              <Typography variant="h3" fontWeight="bold" color="secondary.main" sx={{ my: 1 }}>
                {summary.interviews}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Sessions logged
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Charts & Breakdown Section */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                  <Typography variant="h6" fontWeight="bold">
                    Resume Score Progression
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    How your ATS score has evolved across analyzed versions
                  </Typography>
                </Box>
                <Chip label="Live Data" color="primary" size="small" variant="outlined" />
              </Stack>

              {chartData.length === 0 ? (
                <Box
                  sx={{
                    height: 320,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    alignItems: "center",
                    textAlign: "center",
                    px: 2,
                  }}
                >
                  <Typography color="text.secondary" sx={{ mb: 2 }}>
                    No analyzed resumes yet. Upload and analyze a resume to populate this chart.
                  </Typography>
                  <Button variant="outlined" onClick={() => navigate("/resume")}>
                    Analyze Resume
                  </Button>
                </Box>
              ) : (
                <Box sx={{ width: "100%", height: 320, mt: 2 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="scoreColor" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1976d2" stopOpacity={0.8} />
                          <stop offset="95%" stopColor="#1976d2" stopOpacity={0} />
                        </linearGradient>
                      </defs>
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
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#1976d2"
                        strokeWidth={3}
                        fillOpacity={1}
                        fill="url(#scoreColor)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight="bold" gutterBottom>
                Competency Readiness
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Multi-dimensional breakdown based on your portfolio and preparation:
              </Typography>

              <Stack spacing={3}>
                <Box>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                    <Typography variant="body2" fontWeight="600">
                      ATS Resume Optimization
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {resumeScore}%
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={resumeScore}
                    color="primary"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                    <Typography variant="body2" fontWeight="600">
                      Technical Stack Alignment
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {matchScore}%
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={matchScore}
                    color="success"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                    <Typography variant="body2" fontWeight="600">
                      Interview Question Mastery
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {interviewMastery}%
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={interviewMastery}
                    color="warning"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                {latestJob && !matchData && summary.resume_versions > 0 && (
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={handleRunMatch}
                    disabled={matchingNow}
                  >
                    {matchingNow ? "Running Job Match..." : "Run Job Match Analysis"}
                  </Button>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Skills Match & Gap Analysis */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <CheckCircleIcon color="success" />
                <Typography variant="h6" fontWeight="bold">
                  Demonstrated Strengths
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Skills and keywords successfully detected in your profile:
              </Typography>

              {demonstratedSkills.length > 0 ? (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {demonstratedSkills.map((skill, i) => (
                    <Chip key={i} label={skill} color="success" variant="outlined" sx={{ fontWeight: "500" }} />
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                  Analyze your resume or match it with a job description to populate demonstrated strengths.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <Card elevation={2} sx={{ borderRadius: 3, height: "100%" }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <WarningAmberIcon color="warning" />
                <Typography variant="h6" fontWeight="bold">
                  Recommended Skill Additions
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Key skills identified as gaps that could boost your score:
              </Typography>

              {recommendedSkills.length > 0 ? (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {recommendedSkills.map((skill, i) => (
                    <Chip key={i} label={skill} color="warning" variant="outlined" sx={{ fontWeight: "500" }} />
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                  No missing skills recorded yet. Analyze your resume or match a job description to discover gaps.
                </Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* AI Action Plan Checklist */}
      <Card elevation={2} sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
            <PsychologyIcon color="secondary" fontSize="large" />
            <Box>
              <Typography variant="h6" fontWeight="bold">
                Personalized Placement Action Plan
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Curated recommendations to reach a 90%+ readiness score:
              </Typography>
            </Box>
          </Stack>

          <Divider sx={{ my: 2 }} />

          <Stack spacing={2}>
            {actionItems.length > 0 ? (
              actionItems.map((item, idx) => (
                <Paper key={idx} elevation={0} sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold" color="primary">
                    Recommendation #{idx + 1}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {item}
                  </Typography>
                </Paper>
              ))
            ) : (
              <>
                <Paper elevation={0} sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold" color="primary">
                    1. Quantify Project Outcomes in Resume
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Add metrics, percentage improvements, and scale to your project bullet points to maximize your ATS score.
                  </Typography>
                </Paper>

                <Paper elevation={0} sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold" color="primary">
                    2. Target Missing Technical Keywords
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Upload a target job description and run AI matching to uncover high-impact keywords.
                  </Typography>
                </Paper>

                <Paper elevation={0} sx={{ p: 2, bgcolor: "#f8fafc", borderRadius: 2 }}>
                  <Typography variant="subtitle2" fontWeight="bold" color="primary">
                    3. Practice Coding & Behavioral Questions in Mock Interview
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Complete AI interview practice sets and review the provided model answers.
                  </Typography>
                </Paper>
              </>
            )}
          </Stack>

          <Box sx={{ mt: 3, textAlign: "right" }}>
            <Button
              variant="contained"
              endIcon={<ArrowForwardIcon />}
              onClick={() => navigate("/interview")}
            >
              Go to Interview Practice
            </Button>
          </Box>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

export default Analytics;
