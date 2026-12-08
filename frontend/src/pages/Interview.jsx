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
  Collapse,
  Divider,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";

import QuestionAnswerIcon from "@mui/icons-material/QuestionAnswer";
import PsychologyIcon from "@mui/icons-material/Psychology";
import CodeIcon from "@mui/icons-material/Code";
import PeopleIcon from "@mui/icons-material/People";
import WorkIcon from "@mui/icons-material/Work";
import HistoryIcon from "@mui/icons-material/History";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";

import DashboardLayout from "../components/DashboardLayout";
import api from "../api/api";

function safeParseQuestions(raw) {
  if (!raw) return null;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function loadSavedPracticeState(sessionId) {
  if (!sessionId) return { notes: {}, ratings: {} };
  try {
    const saved = localStorage.getItem(`careerpilot_iv_${sessionId}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        notes: parsed.notes || {},
        ratings: parsed.ratings || {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return { notes: {}, ratings: {} };
}

function Interview() {
  const navigate = useNavigate();

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [latestResume, setLatestResume] = useState(null);
  const [jobsList, setJobsList] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [interviewData, setInterviewData] = useState(null);
  const [history, setHistory] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  const [activeTab, setActiveTab] = useState(0);
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const [userAnswers, setUserAnswers] = useState({});
  const [confidenceRatings, setConfidenceRatings] = useState({});

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const persistPracticeState = useCallback((sessionId, notes, ratings) => {
    if (!sessionId) return;
    try {
      localStorage.setItem(
        `careerpilot_iv_${sessionId}`,
        JSON.stringify({ notes, ratings })
      );
    } catch {
      // ignore storage errors
    }
  }, []);

  const loadPrerequisitesAndHistory = useCallback(async () => {
    try {
      setLoadingInitial(true);
      setError("");

      try {
        const resumeRes = await api.get("/resume/history");
        const resumes = resumeRes.data.data || [];
        const current = resumes.find((r) => r.is_current === 1) || resumes[0] || null;
        setLatestResume(current);
      } catch {
        setLatestResume(null);
      }

      try {
        const jobsRes = await api.get("/jobs/");
        const jobs = jobsRes.data.data || [];
        setJobsList(jobs);
        if (jobs.length > 0) {
          setSelectedJobId(jobs[0].job_id);
        }
      } catch {
        setJobsList([]);
      }

      try {
        const historyRes = await api.get("/interview/history");
        const list = historyRes.data.data || [];
        setHistory(list);

        if (list.length > 0) {
          const latestSession = list[0];
          setSelectedSessionId(latestSession.id);
          setInterviewData(safeParseQuestions(latestSession.questions));
          const saved = loadSavedPracticeState(latestSession.id);
          setUserAnswers(saved.notes);
          setConfidenceRatings(saved.ratings);
        }
      } catch {
        setHistory([]);
      }
    } catch {
      setError("Failed to load interview context.");
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    loadPrerequisitesAndHistory();
  }, [loadPrerequisitesAndHistory]);

  const handleGenerateInterview = async () => {
    setError("");
    setSuccessMessage("");
    setGenerating(true);

    try {
      const url = selectedJobId
        ? `/interview/generate?job_id=${selectedJobId}`
        : "/interview/generate";
      const response = await api.post(url);
      const generated = response.data.data || response.data;
      const newSessionId = response.data.interview_id || null;

      setInterviewData(generated);
      setSelectedSessionId(newSessionId);
      setRevealedAnswers({});
      setUserAnswers({});
      setConfidenceRatings({});
      setSuccessMessage("AI Interview questions generated successfully!");

      const historyRes = await api.get("/interview/history");
      setHistory(historyRes.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Failed to generate interview questions. Ensure both resume and job description are uploaded."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSelectSession = (session) => {
    setSelectedSessionId(session.id);
    setInterviewData(safeParseQuestions(session.questions));
    setRevealedAnswers({});
    const saved = loadSavedPracticeState(session.id);
    setUserAnswers(saved.notes);
    setConfidenceRatings(saved.ratings);
    const label = session.job_title
      ? `${session.job_title} (${new Date(session.created_at).toLocaleDateString()})`
      : new Date(session.created_at).toLocaleDateString();
    setSuccessMessage(`Loaded interview session: ${label}`);
  };

  const toggleAnswer = (key) => {
    setRevealedAnswers((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleNoteChange = (key, text) => {
    setUserAnswers((prev) => {
      const next = { ...prev, [key]: text };
      persistPracticeState(selectedSessionId, next, confidenceRatings);
      return next;
    });
  };

  const setConfidence = (key, level) => {
    setConfidenceRatings((prev) => {
      const next = { ...prev, [key]: level };
      persistPracticeState(selectedSessionId, userAnswers, next);
      return next;
    });
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case "easy":
        return "success";
      case "medium":
        return "warning";
      case "hard":
        return "error";
      default:
        return "default";
    }
  };

  const getTabCategoryKey = () => {
    switch (activeTab) {
      case 0:
        return "technical";
      case 1:
        return "behavioral";
      case 2:
        return "hr";
      case 3:
        return "coding";
      default:
        return "technical";
    }
  };

  const currentQuestions = interviewData
    ? interviewData[getTabCategoryKey()] || []
    : [];

  const activeJob = jobsList.find((j) => j.job_id === selectedJobId) || jobsList[0] || null;
  const canGenerate = Boolean(latestResume && activeJob);

  if (loadingInitial) {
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
          AI Interview Preparation
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Practice tailored interview questions generated specifically from your active resume and targeted job role.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {successMessage && (
        <Alert
          severity="success"
          icon={<CheckCircleIcon />}
          sx={{ mb: 3 }}
          onClose={() => setSuccessMessage("")}
        >
          {successMessage}
        </Alert>
      )}

      {/* Target Prerequisites Card */}
      <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
        <CardContent sx={{ p: 3 }}>
          <Grid container spacing={3} alignItems="center">
            <Grid size={{ xs: 12, md: 7 }}>
              <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 1.5 }}>
                Target Preparation Context
              </Typography>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                alignItems={{ xs: "flex-start", sm: "center" }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    Resume:
                  </Typography>
                  {latestResume ? (
                    <Chip
                      size="small"
                      color="primary"
                      label={`V${latestResume.version}: ${latestResume.filename}`}
                    />
                  ) : (
                    <Chip
                      size="small"
                      color="error"
                      variant="outlined"
                      label="No Resume Uploaded"
                    />
                  )}
                </Box>

                {jobsList.length > 0 ? (
                  <FormControl size="small" sx={{ minWidth: 230 }}>
                    <InputLabel id="interview-job-select-label">Target Job</InputLabel>
                    <Select
                      labelId="interview-job-select-label"
                      value={selectedJobId}
                      label="Target Job"
                      onChange={(e) => setSelectedJobId(e.target.value)}
                    >
                      {jobsList.map((job) => (
                        <MenuItem key={job.job_id} value={job.job_id}>
                          {job.job_title}
                          {job.company ? ` @ ${job.company}` : ""}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                ) : (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      Job:
                    </Typography>
                    <Chip
                      size="small"
                      color="error"
                      variant="outlined"
                      label="No Job Uploaded"
                    />
                  </Box>
                )}
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, md: 5 }} sx={{ textAlign: { xs: "left", md: "right" } }}>
              {!canGenerate ? (
                <Stack
                  direction="row"
                  spacing={1}
                  justifyContent={{ xs: "flex-start", md: "flex-end" }}
                >
                  {!latestResume && (
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => navigate("/resume")}
                      endIcon={<ArrowForwardIcon />}
                    >
                      Upload Resume
                    </Button>
                  )}
                  {!activeJob && (
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={() => navigate("/jobs")}
                      endIcon={<ArrowForwardIcon />}
                    >
                      Add Job
                    </Button>
                  )}
                </Stack>
              ) : (
                <Button
                  variant="contained"
                  size="large"
                  color="primary"
                  startIcon={
                    generating ? (
                      <CircularProgress size={20} color="inherit" />
                    ) : (
                      <PsychologyIcon />
                    )
                  }
                  onClick={handleGenerateInterview}
                  disabled={generating}
                  sx={{ px: 3, py: 1.2, fontWeight: "bold" }}
                >
                  {generating ? "Generating Questions..." : "Generate New Questions"}
                </Button>
              )}
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Main Interview Practice Area */}
      {interviewData ? (
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
              <Box sx={{ borderBottom: 1, borderColor: "divider", px: 2, pt: 1 }}>
                <Tabs
                  value={activeTab}
                  onChange={(e, val) => setActiveTab(val)}
                  variant="scrollable"
                  scrollButtons="auto"
                >
                  <Tab
                    icon={<QuestionAnswerIcon fontSize="small" />}
                    iconPosition="start"
                    label={`Technical (${interviewData.technical?.length || 0})`}
                  />
                  <Tab
                    icon={<PeopleIcon fontSize="small" />}
                    iconPosition="start"
                    label={`Behavioral (${interviewData.behavioral?.length || 0})`}
                  />
                  <Tab
                    icon={<WorkIcon fontSize="small" />}
                    iconPosition="start"
                    label={`HR (${interviewData.hr?.length || 0})`}
                  />
                  <Tab
                    icon={<CodeIcon fontSize="small" />}
                    iconPosition="start"
                    label={`Coding (${interviewData.coding?.length || 0})`}
                  />
                </Tabs>
              </Box>

              <CardContent sx={{ p: 3 }}>
                {currentQuestions.length === 0 ? (
                  <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
                    No questions available for this category.
                  </Typography>
                ) : (
                  <Stack spacing={3}>
                    {currentQuestions.map((q, idx) => {
                      const qKey = `${getTabCategoryKey()}-${idx}`;
                      const isRevealed = Boolean(revealedAnswers[qKey]);
                      const note = userAnswers[qKey] || "";
                      const confidence = confidenceRatings[qKey];

                      return (
                        <Paper
                          key={qKey}
                          elevation={1}
                          sx={{
                            p: 3,
                            borderRadius: 3,
                            border: "1px solid",
                            borderColor: "divider",
                            transition: "box-shadow 0.2s",
                            "&:hover": { boxShadow: 3 },
                          }}
                        >
                          <Box
                            sx={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              gap: 1,
                              mb: 1.5,
                            }}
                          >
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Chip
                                label={`Q${idx + 1}`}
                                size="small"
                                color="primary"
                                sx={{ fontWeight: "bold" }}
                              />
                              {q.difficulty && (
                                <Chip
                                  label={q.difficulty}
                                  size="small"
                                  color={getDifficultyColor(q.difficulty)}
                                  variant="outlined"
                                />
                              )}
                            </Stack>

                            {confidence && (
                              <Chip
                                size="small"
                                label={`Confidence: ${confidence}`}
                                color={
                                  confidence === "High"
                                    ? "success"
                                    : confidence === "Medium"
                                    ? "warning"
                                    : "default"
                                }
                              />
                            )}
                          </Box>

                          <Typography variant="h6" fontWeight="600" sx={{ mb: 2, fontSize: "1.05rem" }}>
                            {q.question}
                          </Typography>

                          <Box sx={{ mb: 2 }}>
                            <TextField
                              fullWidth
                              multiline
                              minRows={2}
                              placeholder="Draft your answer or notes here (auto-saved locally)..."
                              value={note}
                              onChange={(e) => handleNoteChange(qKey, e.target.value)}
                              size="small"
                              sx={{ bgcolor: "#fbfcfe" }}
                            />
                            <Stack
                              direction="row"
                              spacing={1}
                              alignItems="center"
                              justifyContent="space-between"
                              sx={{ mt: 1 }}
                            >
                              <Typography variant="caption" color="text.secondary">
                                Self Confidence:
                              </Typography>
                              <Stack direction="row" spacing={0.5}>
                                {["Needs Work", "Medium", "High"].map((level) => (
                                  <Button
                                    key={level}
                                    size="small"
                                    variant={confidence === level ? "contained" : "outlined"}
                                    color={
                                      level === "High"
                                        ? "success"
                                        : level === "Medium"
                                        ? "warning"
                                        : "error"
                                    }
                                    sx={{ textTransform: "none", fontSize: "0.75rem", py: 0.2 }}
                                    onClick={() => setConfidence(qKey, level)}
                                  >
                                    {level}
                                  </Button>
                                ))}
                              </Stack>
                            </Stack>
                          </Box>

                          <Button
                            variant="text"
                            size="small"
                            color="secondary"
                            startIcon={<LightbulbIcon />}
                            endIcon={isRevealed ? <ExpandLessIcon /> : <ExpandMoreIcon />}
                            onClick={() => toggleAnswer(qKey)}
                            sx={{ textTransform: "none", fontWeight: "bold" }}
                          >
                            {isRevealed ? "Hide Model Answer & Key Points" : "Reveal Model Answer & Key Points"}
                          </Button>

                          <Collapse in={isRevealed}>
                            <Paper
                              elevation={0}
                              sx={{
                                mt: 1.5,
                                p: 2.5,
                                bgcolor: "#f0fdf4",
                                border: "1px solid #bbf7d0",
                                borderRadius: 2,
                              }}
                            >
                              <Typography variant="subtitle2" fontWeight="bold" color="success.dark" sx={{ mb: 0.5 }}>
                                Suggested Answer & Best Practices:
                              </Typography>
                              <Typography variant="body2" sx={{ whiteSpace: "pre-line", color: "#166534" }}>
                                {q.answer}
                              </Typography>
                            </Paper>
                          </Collapse>
                        </Paper>
                      );
                    })}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>

          {/* Past Sessions Sidebar */}
          <Grid size={{ xs: 12, lg: 4 }}>
            <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                  <HistoryIcon color="primary" />
                  <Typography variant="h6" fontWeight="bold">
                    Past Practice Sets
                  </Typography>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                  Switch between previously generated interview sets.
                </Typography>
                <Divider sx={{ mb: 2 }} />

                {history.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                    No previous sessions found.
                  </Typography>
                ) : (
                  <Stack spacing={1.5}>
                    {history.map((session, index) => {
                      const isSelected = session.id === selectedSessionId;
                      const dateStr = session.created_at
                        ? new Date(session.created_at).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : `Session #${session.id}`;

                      return (
                        <Paper
                          key={session.id}
                          elevation={isSelected ? 3 : 0}
                          onClick={() => handleSelectSession(session)}
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            cursor: "pointer",
                            bgcolor: isSelected ? "#eff6ff" : "#f8fafc",
                            border: "1px solid",
                            borderColor: isSelected ? "primary.main" : "divider",
                            "&:hover": {
                              bgcolor: "#f1f5f9",
                            },
                          }}
                        >
                          <Stack direction="row" justifyContent="space-between" alignItems="center">
                            <Box>
                              <Typography variant="subtitle2" fontWeight={isSelected ? "bold" : "normal"}>
                                Set #{history.length - index}
                                {session.job_title ? ` • ${session.job_title}` : ""}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {dateStr}
                                {session.resume_version ? ` • Resume V${session.resume_version}` : ""}
                              </Typography>
                            </Box>
                            {isSelected && (
                              <Chip label="Active" size="small" color="primary" sx={{ height: 20, fontSize: "0.7rem" }} />
                            )}
                          </Stack>
                        </Paper>
                      );
                    })}
                  </Stack>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      ) : (
        <Card elevation={2} sx={{ borderRadius: 3, p: 4, textAlign: "center" }}>
          <Box sx={{ py: 6, maxWidth: 500, mx: "auto" }}>
            <PsychologyIcon sx={{ fontSize: 64, color: "primary.main", mb: 2 }} />
            <Typography variant="h5" fontWeight="bold" gutterBottom>
              Ready to Practice Interviews?
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              CareerPilot AI will examine your resume alongside the job requirements to generate custom Technical, Behavioral, HR, and Coding questions.
            </Typography>

            {canGenerate ? (
              <Button
                variant="contained"
                size="large"
                startIcon={<PlayArrowIcon />}
                onClick={handleGenerateInterview}
                disabled={generating}
              >
                {generating ? "Generating Questions..." : "Generate AI Interview Questions"}
              </Button>
            ) : (
              <Stack direction="row" spacing={2} justifyContent="center">
                {!latestResume && (
                  <Button variant="contained" onClick={() => navigate("/resume")}>
                    Upload Resume First
                  </Button>
                )}
                {!activeJob && (
                  <Button variant="outlined" onClick={() => navigate("/jobs")}>
                    Add Job Description
                  </Button>
                )}
              </Stack>
            )}
          </Box>
        </Card>
      )}
    </DashboardLayout>
  );
}

export default Interview;
