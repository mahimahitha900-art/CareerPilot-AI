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
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import UploadFileIcon from "@mui/icons-material/UploadFile";
import PsychologyIcon from "@mui/icons-material/Psychology";
import HistoryIcon from "@mui/icons-material/History";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import VisibilityIcon from "@mui/icons-material/Visibility";

import DashboardLayout from "../components/DashboardLayout";
import api from "../api/api";

function Resume() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const [uploadMessage, setUploadMessage] = useState("");
  const [error, setError] = useState("");

  const [analysis, setAnalysis] = useState(null);
  const [history, setHistory] = useState([]);

  const loadResumeData = useCallback(async () => {
    try {
      setLoadingHistory(true);
      setError("");

      const historyRes = await api.get("/resume/history");
      const list = historyRes.data.data || [];
      setHistory(list);

      if (list.length > 0) {
        try {
          const latestRes = await api.get("/resume/latest");
          const latest = latestRes.data.data;
          if (latest?.analysis) {
            setAnalysis({
              version: latest.version,
              resume_filename: latest.filename,
              resume_score: latest.resume_score,
              ...latest.analysis,
            });
          } else {
            setAnalysis(null);
          }
        } catch {
          setAnalysis(null);
        }
      } else {
        setAnalysis(null);
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load resume history.");
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    loadResumeData();
  }, [loadResumeData]);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    setError("");
    setUploadMessage("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setSelectedFile(null);
      setError("Please select a PDF file.");
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a PDF resume first.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setUploadMessage("");
      setAnalysis(null);

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await api.post("/resume/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setUploadMessage(
        response.data.message || "Resume uploaded successfully."
      );
      setSelectedFile(null);
      await loadResumeData();
    } catch (err) {
      setError(err.response?.data?.detail || "Resume upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (version = null) => {
    try {
      setAnalyzing(true);
      setError("");
      setUploadMessage("");

      const url =
        version !== null ? `/resume/analyze?version=${version}` : "/resume/analyze";
      const response = await api.post(url);

      setAnalysis(response.data.data);
      setUploadMessage("Resume analyzed successfully.");
      await loadResumeData();
    } catch (err) {
      setError(err.response?.data?.detail || "Resume analysis failed.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleViewVersion = async (version) => {
    try {
      setError("");
      const res = await api.get(`/resume/version/${version}`);
      const item = res.data.data;
      if (item?.analysis) {
        setAnalysis({
          version: item.version,
          resume_filename: item.filename,
          resume_score: item.resume_score,
          ...item.analysis,
        });
      } else {
        setAnalysis(null);
        setUploadMessage(
          `Version ${version} has not been analyzed yet. Click "Analyze" to generate AI feedback.`
        );
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load resume version.");
    }
  };

  const handleActivateVersion = async (version) => {
    try {
      setError("");
      await api.put(`/resume/version/${version}/activate`);
      setUploadMessage(`Version ${version} is now your active resume.`);
      await loadResumeData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to activate resume version.");
    }
  };

  const handleDeleteVersion = async (version) => {
    try {
      setError("");
      await api.delete(`/resume/version/${version}`);
      setUploadMessage(`Version ${version} deleted.`);
      await loadResumeData();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to delete resume version.");
    }
  };

  const renderSkillChips = (skills, color) => {
    if (!Array.isArray(skills) || skills.length === 0) {
      return (
        <Typography variant="body2" color="text.secondary">
          None identified.
        </Typography>
      );
    }

    return (
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
        {skills.map((skill, idx) => (
          <Chip
            key={idx}
            label={skill}
            color={color}
            variant="outlined"
            size="small"
          />
        ))}
      </Box>
    );
  };

  const renderBulletList = (items) => {
    if (!Array.isArray(items) || items.length === 0) {
      return (
        <Typography variant="body2" color="text.secondary">
          None provided.
        </Typography>
      );
    }

    return (
      <Stack spacing={1}>
        {items.map((item, idx) => (
          <Box key={idx} sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
            <Typography color="primary.main" fontWeight="bold">
              •
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {typeof item === "object" ? JSON.stringify(item) : item}
            </Typography>
          </Box>
        ))}
      </Stack>
    );
  };

  return (
    <DashboardLayout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="bold">
          Resume
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Upload your resume and let CareerPilot AI analyze your skills, experience,
          and ATS readiness.
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      {uploadMessage && (
        <Alert
          severity="success"
          icon={<CheckCircleIcon />}
          sx={{ mb: 3 }}
          onClose={() => setUploadMessage("")}
        >
          {uploadMessage}
        </Alert>
      )}

      {/* Upload Resume Card */}
      <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
            <UploadFileIcon color="primary" fontSize="large" />
            <Box>
              <Typography variant="h6" fontWeight="bold">
                Upload Resume
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Upload your latest resume in PDF format (max 10 MB).
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            alignItems={{ xs: "stretch", sm: "center" }}
          >
            <Button
              component="label"
              variant="outlined"
              startIcon={<UploadFileIcon />}
            >
              Choose PDF
              <input
                type="file"
                hidden
                accept=".pdf,application/pdf"
                onChange={handleFileChange}
              />
            </Button>

            {selectedFile && (
              <Typography variant="body2" sx={{ wordBreak: "break-word" }}>
                {selectedFile.name}
              </Typography>
            )}

            <Button
              variant="contained"
              startIcon={
                uploading ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <UploadFileIcon />
                )
              }
              onClick={handleUpload}
              disabled={!selectedFile || uploading}
            >
              {uploading ? "Uploading..." : "Upload Resume"}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* AI Analysis Card */}
      <Card elevation={2} sx={{ borderRadius: 3, mb: 4 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
            <PsychologyIcon color="secondary" fontSize="large" />
            <Box>
              <Typography variant="h6" fontWeight="bold">
                AI Resume Analysis
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Get ATS scoring and actionable improvements powered by Gemini AI.
              </Typography>
            </Box>
          </Stack>

          <Button
            variant="contained"
            color="secondary"
            startIcon={
              analyzing ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                <PsychologyIcon />
              )
            }
            onClick={() => handleAnalyze()}
            disabled={analyzing || history.length === 0}
          >
            {analyzing ? "Analyzing..." : "Analyze Active Resume"}
          </Button>

          {analysis && (
            <Paper
              elevation={0}
              sx={{
                mt: 4,
                p: 3,
                bgcolor: "#f8fafc",
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", sm: "center" }}
                sx={{ mb: 2 }}
              >
                <Typography variant="h6" fontWeight="bold">
                  Analysis Result
                </Typography>

                <Stack direction="row" spacing={1} flexWrap="wrap">
                  <Chip label={`Version ${analysis.version}`} color="primary" size="small" />
                  <Chip
                    label={`ATS Score: ${analysis.resume_score ?? "N/A"}/100`}
                    color={
                      (analysis.resume_score ?? 0) >= 80
                        ? "success"
                        : (analysis.resume_score ?? 0) >= 60
                        ? "warning"
                        : "error"
                    }
                    size="small"
                  />
                  <Chip label={analysis.resume_filename} variant="outlined" size="small" />
                </Stack>
              </Stack>

              {typeof analysis.resume_score === "number" && (
                <LinearProgress
                  variant="determinate"
                  value={analysis.resume_score}
                  color={
                    analysis.resume_score >= 80
                      ? "success"
                      : analysis.resume_score >= 60
                      ? "warning"
                      : "error"
                  }
                  sx={{ height: 8, borderRadius: 4, mb: 3 }}
                />
              )}

              <Stack spacing={3}>
                <Box>
                  <Typography fontWeight="bold" sx={{ mb: 1 }}>
                    Detected Technical Skills
                  </Typography>
                  {renderSkillChips(analysis.technical_skills, "primary")}
                </Box>

                <Box>
                  <Typography fontWeight="bold" sx={{ mb: 1 }}>
                    Missing / Recommended Skills
                  </Typography>
                  {renderSkillChips(analysis.missing_skills, "warning")}
                </Box>

                <Box>
                  <Typography fontWeight="bold" sx={{ mb: 1 }}>
                    Resume Improvements
                  </Typography>
                  {renderBulletList(analysis.resume_improvements)}
                </Box>

                <Box>
                  <Typography fontWeight="bold" sx={{ mb: 1 }}>
                    Career Recommendations
                  </Typography>
                  {renderBulletList(analysis.career_recommendations)}
                </Box>
              </Stack>
            </Paper>
          )}
        </CardContent>
      </Card>

      {/* Resume History */}
      <Card elevation={2} sx={{ borderRadius: 3 }}>
        <CardContent sx={{ p: 4 }}>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
            <HistoryIcon color="primary" fontSize="large" />
            <Box>
              <Typography variant="h6" fontWeight="bold">
                Resume History
              </Typography>
              <Typography variant="body2" color="text.secondary">
                View, switch active version, or analyze past uploaded resumes.
              </Typography>
            </Box>
          </Stack>

          <Divider />

          {loadingHistory ? (
            <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
              <CircularProgress />
            </Box>
          ) : history.length === 0 ? (
            <Typography color="text.secondary" sx={{ py: 4 }}>
              No resumes uploaded yet.
            </Typography>
          ) : (
            <List>
              {history.map((resume, index) => (
                <Box key={resume.version}>
                  <ListItem
                    sx={{ px: 0, py: 2, flexWrap: "wrap", gap: 1 }}
                    secondaryAction={
                      <Stack direction="row" spacing={1} alignItems="center">
                        {resume.has_analysis ? (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<VisibilityIcon />}
                            onClick={() => handleViewVersion(resume.version)}
                          >
                            View Analysis
                          </Button>
                        ) : (
                          <Button
                            size="small"
                            variant="outlined"
                            color="secondary"
                            onClick={() => handleAnalyze(resume.version)}
                            disabled={analyzing}
                          >
                            Analyze
                          </Button>
                        )}
                        {resume.is_current !== 1 && (
                          <Button
                            size="small"
                            variant="text"
                            onClick={() => handleActivateVersion(resume.version)}
                          >
                            Set Active
                          </Button>
                        )}
                        <IconButton
                          size="small"
                          color="error"
                          aria-label={`Delete version ${resume.version}`}
                          onClick={() => handleDeleteVersion(resume.version)}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    }
                  >
                    <ListItemText
                      primary={
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography fontWeight="bold">
                            Version {resume.version}
                          </Typography>
                          {resume.is_current === 1 && (
                            <Chip label="Active" size="small" color="success" />
                          )}
                        </Stack>
                      }
                      secondary={
                        <>
                          <Typography component="span" variant="body2">
                            {resume.filename}
                          </Typography>
                          {" • "}
                          <Typography component="span" variant="body2">
                            Score:{" "}
                            {resume.resume_score !== null &&
                            resume.resume_score !== undefined
                              ? `${resume.resume_score}/100`
                              : "Not analyzed"}
                          </Typography>
                        </>
                      }
                    />
                  </ListItem>
                  {index < history.length - 1 && <Divider />}
                </Box>
              ))}
            </List>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}

export default Resume;
