// ======================================================
// ResumeScoreChart.jsx
// Displays resume score trend over time.
//
// Purpose:
// - Visualize resume improvement
// - Help users track progress
//
// Currently uses sample data.
// Later it will fetch real data from FastAPI.
// ======================================================

import {
  Card,
  CardContent,
  Typography,
} from "@mui/material";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

function ResumeScoreChart() {

  // ======================================================
  // Temporary Data
  // Later fetched from backend.
  // ======================================================

  const data = [
    { version: "V1", score: 58 },
    { version: "V2", score: 66 },
    { version: "V3", score: 74 },
    { version: "V4", score: 82 },
    { version: "V5", score: 85 },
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
          Resume Score Progress
        </Typography>

        <ResponsiveContainer
          width="100%"
          height={300}
        >

          <LineChart
            data={data}
          >

            <CartesianGrid strokeDasharray="3 3" />

            <XAxis dataKey="version" />

            <YAxis />

            <Tooltip />

            <Line
              type="monotone"
              dataKey="score"
              stroke="#1976d2"
              strokeWidth={3}
            />

          </LineChart>

        </ResponsiveContainer>

      </CardContent>

    </Card>

  );
}

export default ResumeScoreChart;