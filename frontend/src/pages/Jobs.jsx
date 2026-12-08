import { useCallback, useEffect, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import WorkIcon from "@mui/icons-material/Work";
import PsychologyIcon from "@mui/icons-material/Psychology";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import WarningIcon from "@mui/icons-material/Warning";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import AddIcon from "@mui/icons-material/Add";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import HistoryIcon from "@mui/icons-material/History";

import DashboardLayout from "../components/DashboardLayout";
import api from "../api/api";

function Jobs() {
  const [jobTitle, setJobTitle] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");

  const [savedJobs, setSavedJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [matchResult, setMatchResult] = useState(null);

  const [loadingJobs, setLoadingJobs] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [matching, setMatching] = useState(false);

  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  const loadJobMatch = useCallback(async (jobId) => {
    if (!jobId) {
      setMatchResult(null);
      return;
    }
    try {
      const res = await api.get(`/jobs/match/latest?job_id=${jobId}`);
      setMatchResult(res.data.data || null);
    } catch {
      setMatchResult(null);
    }
  }, []);

  const loadJobs = useCallback(async (keepSelectedId = null) => {
    try {
      setLoadingJobs(true);
      setError("");

      const res = await api.get("/jobs/");
      const jobsList = res.data.data || [];
      setSavedJobs(jobsList);

      if (jobsList.length > 0) {
        const target =
          (keepSelectedId && jobsList.find((j) => j.job_id === keepSelectedId)) ||
          jobsList[0];
        setSelectedJob(target);
        setJobTitle(target.job_title || "");
        setCompany(target.company || "");
        setDescription(target.description || "");
        await loadJobMatch(target.job_id);
      } else {
        setSelectedJob(null);
        setMatchResult(null);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load saved jobs.");
    } finally {
      setLoadingJobs(false);
    }
  }, [loadJobMatch]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const handleClearForm = () => {
    setJobTitle("");
    setCompany("");
    setDescription("");
    setMatchResult(null);
    setSuccessMessage("");
    setError("");
  };

  const handleSelectJob = async (job) => {
    setSelectedJob(job);
    setJobTitle(job.job_title || "");
    setCompany(job.company || "");
    setDescription(job.description || "");
    setError("");
    setSuccessMessage("");
    await loadJobMatch(job.job_id);
  };

  const handleUploadJob = async () => {
    setError("");
    setSuccessMessage("");
    setMatchResult(null);

    if (!jobTitle.trim()) {
      setError("Please enter the job title.");
      return;
    }

    if (!description.trim()) {
      setError("Please enter the job description.");
      return;
    }

    try {
      setUploading(true);
      const response = await api.post("/jobs/upload", {
        job_title: jobTitle.trim(),
        company: company.trim(),
        description: description.trim(),
      });

      const job = response.data.data;
      setSuccessMessage(
        response.data.message || "Job description uploaded successfully."
      );
      await loadJobs(job.job_id);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save job description."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleMatchJob = async () => {
    if (!selectedJob) return;
    setError("");
    setSuccessMessage("");

    try {
      setMatching(true);
      const response = await api.post(
        `/jobs/match?job_id=${selectedJob.job_id}`
      );
      setMatchResult(response.data.data);
      setSuccessMessage(
        response.data.message || "Resume matched successfully."
      );
      const listRes = await api.get("/jobs/");
      setSavedJobs(listRes.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to match resume with job."
      );
    } finally {
      setMatching(false);
    }
  };

  const handleDeleteJob = async (jobId) => {
    try {
      setError("");
      await api.delete(`/jobs/${jobId}`);
      setSuccessMessage("Job description deleted.");
      if (selectedJob?.job_id === jobId) {
        setJobTitle("");
        setCompany("");
        setDescription("");
      }
      await loadJobs();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete job.");
    }
  };

  const renderSkillChips = (items, color) => {
    if (!Array.isArray(items) || items.length === 0) {
      return (
        <Typography color="text.secondary" variant="body2">
          None identified.
        </Typography>
      );
    }

    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {items.map((item, idx) => (
          <Chip
            key={idx}
            label={typeof item === "object" ? JSON.stringify(item) : item}
            color={color}
            variant="outlined"
          />
        ))}
      </Box>
    );
  };

  const renderList = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
      return <Typography color="text.secondary">None identified.</Typography>;
    }

    return (
      <Stack spacing={1}>
        {items.map((item, index) => (
          <Box
            key={index}
            sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}
          >
            <Typography color="primary.main" fontWeight="bold">
              •
            </Typography>
            <Typography color="text.secondary">
              {typeof item === "object" ? JSON.stringify(item) : item}
            </Typography>
          </Box>
        ))}
      </Stack>
    );
  };

  if (loadingJobs) {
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
          Jobs
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Add target job descriptions and discover how well your active resume matches
          each role using CareerPilot AI.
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

      {/* Job Description Form */}
      <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={2}
            sx={{ mb: 3 }}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <WorkIcon color="primary" fontSize="large" />
              <Box>
                <Typography variant="h6" fontWeight="bold">
                  Add Job Description
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Enter the details of a role to save and compare against your resume.
                </Typography>
              </Box>
            </Stack>

            <Button
              variant="outlined"
              size="small"
              startIcon={<AddIcon />}
              onClick={handleClearForm}
            >
              New Job
            </Button>
          </Stack>

          <TextField
            fullWidth
            label="Job Title"
            placeholder="e.g. Data Analyst"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            label="Company (optional)"
            placeholder="e.g. TCS"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            multiline
            minRows={6}
            label="Job Description"
            placeholder="Paste the complete job description here..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            sx={{ mb: 3 }}
          />

          <Button
            variant="contained"
            size="large"
            startIcon={
              uploading ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                <WorkIcon />
              )
            }
            onClick={handleUploadJob}
            disabled={uploading}
          >
            {uploading ? "Saving Job..." : "Save Job Description"}
          </Button>
        </CardContent>
      </Card>

      {/* Saved Jobs List */}
      {savedJobs.length > 0 && (
        <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
          <CardContent sx={{ p: 4 }}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
              <HistoryIcon color="primary" />
              <Typography variant="h6" fontWeight="bold">
                Saved Jobs ({savedJobs.length})
              </Typography>
            </Stack>

            <Stack spacing={1.5}>
              {savedJobs.map((job) => {
                const isSelected = selectedJob?.job_id === job.job_id;
                return (
                  <Paper
                    key={job.job_id}
                    elevation={isSelected ? 2 : 0}
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      border: "1px solid",
                      borderColor: isSelected ? "primary.main" : "divider",
                      bgcolor: isSelected ? "#eff6ff" : "#f8fafc",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 1,
                    }}
                  >
                    <Box
                      sx={{ cursor: "pointer", flexGrow: 1 }}
                      onClick={() => handleSelectJob(job)}
                    >
                      <Typography fontWeight={isSelected ? "bold" : "600"}>
                        {job.job_title}
                        {job.company ? ` • ${job.company}` : ""}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {job.latest_match_score !== null &&
                        job.latest_match_score !== undefined
                          ? `Last Match Score: ${job.latest_match_score}%`
                          : "Not matched yet"}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} alignItems="center">
                      <Button
                        size="small"
                        variant={isSelected ? "contained" : "outlined"}
                        onClick={() => handleSelectJob(job)}
                      >
                        {isSelected ? "Selected" : "Select"}
                      </Button>
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Delete ${job.job_title}`}
                        onClick={() => handleDeleteJob(job.job_id)}
                      >
                        <DeleteOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          </CardContent>
        </Card>
      )}

      {/* Selected Job Action Card */}
      {selectedJob && (
        <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
          <CardContent sx={{ p: 4 }}>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
              <WorkIcon color="primary" fontSize="large" />
              <Box>
                <Typography variant="h6" fontWeight="bold">
                  Active Target Job
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Run AI matching against your active resume.
                </Typography>
              </Box>
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3 }}>
              <Chip label={selectedJob.job_title} color="primary" />
              {selectedJob.company && (
                <Chip label={selectedJob.company} variant="outlined" />
              )}
              <Chip label={`Job ID: ${selectedJob.job_id}`} variant="outlined" />
            </Stack>

            <Divider sx={{ mb: 3 }} />

            <Button
              variant="contained"
              color="secondary"
              size="large"
              startIcon={
                matching ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <PsychologyIcon />
                )
              }
              onClick={handleMatchJob}
              disabled={matching}
            >
              {matching ? "Analyzing Match..." : "Match With My Resume"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* AI Match Result */}
      {matchResult && (
        <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
          <CardContent sx={{ p: 4 }}>
            <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
              <PsychologyIcon color="secondary" fontSize="large" />
              <Box>
                <Typography variant="h6" fontWeight="bold">
                  AI Job Match Result
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {matchResult.job_title}
                  {matchResult.company ? ` • ${matchResult.company}` : ""}
                </Typography>
              </Box>
            </Stack>

            <Paper
              elevation={0}
              sx={{
                p: 3,
                mb: 4,
                borderRadius: 3,
                bgcolor: "#f5f7fb",
                textAlign: "center",
              }}
            >
              <Typography variant="body1" color="text.secondary">
                Resume Match Score
              </Typography>
              <Typography
                variant="h2"
                fontWeight="bold"
                color="primary"
                sx={{ mt: 1 }}
              >
                {matchResult.match_score ?? "N/A"}%
              </Typography>
              <Typography color="text.secondary">out of 100</Typography>
            </Paper>

            <Box sx={{ mb: 4 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <CheckCircleIcon color="success" />
                <Typography variant="h6" fontWeight="bold">
                  Matching Skills
                </Typography>
              </Stack>
              {renderSkillChips(matchResult.matching_skills, "success")}
            </Box>

            <Divider sx={{ mb: 4 }} />

            <Box sx={{ mb: 4 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <WarningIcon color="warning" />
                <Typography variant="h6" fontWeight="bold">
                  Missing Skills
                </Typography>
              </Stack>
              {renderSkillChips(matchResult.missing_skills, "warning")}
            </Box>

            <Divider sx={{ mb: 4 }} />

            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <LightbulbIcon color="primary" />
                <Typography variant="h6" fontWeight="bold">
                  AI Recommendations
                </Typography>
              </Stack>
              {renderList(matchResult.recommendations)}
            </Box>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
}

export default Jobs;
