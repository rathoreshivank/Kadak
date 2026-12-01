import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoute.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);

app.get("/", (_request, response) => {
  response.json({ message: "Kadak API is running" });
});

export default app;
