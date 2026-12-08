import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import PersonIcon from "@mui/icons-material/Person";
import LockIcon from "@mui/icons-material/Lock";
import DescriptionIcon from "@mui/icons-material/Description";
import WorkIcon from "@mui/icons-material/Work";
import QuestionAnswerIcon from "@mui/icons-material/QuestionAnswer";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import SecurityIcon from "@mui/icons-material/Security";
import LogoutIcon from "@mui/icons-material/Logout";
import SaveIcon from "@mui/icons-material/Save";

import DashboardLayout from "../components/DashboardLayout";
import api from "../api/api";

function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [stats, setStats] = useState({
    resume_versions: 0,
    jobs: 0,
    interviews: 0,
    resume_score: 0,
  });

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
    }

    const fetchSummary = async () => {
      try {
        const res = await api.get("/dashboard/summary");
        setStats(res.data);
      } catch {
        // ignore
      }
    };

    fetchSummary();
  }, [user]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!name.trim() || !email.trim()) {
      setError("Name and email cannot be blank.");
      return;
    }

    try {
      setSavingProfile(true);
      const res = await api.put("/students/me", {
        name: name.trim(),
        email: email.trim(),
      });

      updateUser(res.data);
      setSuccessMessage("Profile updated successfully!");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!password) {
      setError("Please enter a new password.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setSavingPassword(true);
      await api.put("/students/me", { password });

      setPassword("");
      setConfirmPassword("");
      setSuccessMessage("Password updated successfully!");
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to update password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const userInitial = name ? name.charAt(0).toUpperCase() : "S";

  return (
    <DashboardLayout>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" fontWeight="bold">
          Student Profile & Settings
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Manage your personal information, credentials, and track your platform activity.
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

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card elevation={2} sx={{ borderRadius: 3, mb: 3, textAlign: "center" }}>
            <CardContent sx={{ p: 4 }}>
              <Avatar
                sx={{
                  width: 90,
                  height: 90,
                  bgcolor: "primary.main",
                  fontSize: "2.5rem",
                  fontWeight: "bold",
                  mx: "auto",
                  mb: 2,
                  boxShadow: 3,
                }}
              >
                {userInitial}
              </Avatar>

              <Typography variant="h5" fontWeight="bold">
                {user?.name || "Student"}
              </Typography>

              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {user?.email}
              </Typography>

              <Stack direction="row" spacing={1} justifyContent="center" sx={{ mb: 2 }}>
                <Chip label={`Student ID: #${user?.id || 1}`} size="small" variant="outlined" />
                <Chip label="Active Track" size="small" color="success" />
              </Stack>

              <Divider sx={{ my: 2 }} />

              <Button
                variant="outlined"
                color="error"
                fullWidth
                startIcon={<LogoutIcon />}
                onClick={handleLogout}
              >
                Logout
              </Button>
            </CardContent>
          </Card>

          <Card elevation={2} sx={{ borderRadius: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight="bold" sx={{ mb: 2 }}>
                Platform Activity
              </Typography>

              <Stack spacing={2}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    bgcolor: "#f8fafc",
                    borderRadius: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <DescriptionIcon color="primary" />
                    <Typography variant="body2" fontWeight="500">
                      Resumes Uploaded
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight="bold">
                    {stats.resume_versions}
                  </Typography>
                </Paper>

                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    bgcolor: "#f8fafc",
                    borderRadius: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <WorkIcon color="success" />
                    <Typography variant="body2" fontWeight="500">
                      Jobs Analyzed
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight="bold">
                    {stats.jobs}
                  </Typography>
                </Paper>

                <Paper
                  elevation={0}
                  sx={{
                    p: 2,
                    bgcolor: "#f8fafc",
                    borderRadius: 2,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <QuestionAnswerIcon color="secondary" />
                    <Typography variant="body2" fontWeight="500">
                      Interviews Practiced
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight="bold">
                    {stats.interviews}
                  </Typography>
                </Paper>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Card elevation={2} sx={{ borderRadius: 3, mb: 3 }}>
            <CardContent sx={{ p: 4 }}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
                <PersonIcon color="primary" fontSize="large" />
                <Box>
                  <Typography variant="h6" fontWeight="bold">
                    Profile Information
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Update your full name and registered email address
                  </Typography>
                </Box>
              </Stack>

              <form onSubmit={handleUpdateProfile}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="Email Address"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </Grid>
                </Grid>

                <Box sx={{ mt: 3, textAlign: "right" }}>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={
                      savingProfile ? (
                        <CircularProgress size={20} color="inherit" />
                      ) : (
                        <SaveIcon />
                      )
                    }
                    disabled={savingProfile}
                  >
                    {savingProfile ? "Saving Changes..." : "Save Profile"}
                  </Button>
                </Box>
              </form>
            </CardContent>
          </Card>

          <Card elevation={2} sx={{ borderRadius: 3 }}>
            <CardContent sx={{ p: 4 }}>
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 3 }}>
                <SecurityIcon color="warning" fontSize="large" />
                <Box>
                  <Typography variant="h6" fontWeight="bold">
                    Security & Password
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Ensure your account stays secure by using a strong password
                  </Typography>
                </Box>
              </Stack>

              <form onSubmit={handleUpdatePassword}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="New Password"
                      type="password"
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      label="Confirm New Password"
                      type="password"
                      placeholder="Repeat new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </Grid>
                </Grid>

                <Box sx={{ mt: 3, textAlign: "right" }}>
                  <Button
                    type="submit"
                    variant="outlined"
                    color="warning"
                    startIcon={
                      savingPassword ? (
                        <CircularProgress size={20} color="inherit" />
                      ) : (
                        <LockIcon />
                      )
                    }
                    disabled={savingPassword || !password}
                  >
                    {savingPassword ? "Updating..." : "Update Password"}
                  </Button>
                </Box>
              </form>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </DashboardLayout>
  );
}

export default Profile;
