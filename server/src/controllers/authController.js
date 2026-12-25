import User from "../models/user.model.js";
import generateToken from "../utils/generateToken.js";

// Build the auth response payload with a fresh JWT and safe user fields (no password).
const formatUserResponse = (user) => ({
  token: generateToken(user._id),
  user: {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  },
});

// registerUser
export const registerUser = async (req, res) => {
  try {
    // get user detail from client
    const { name, email, password } = req.body || {};

    // Validate that all required fields exist and are strings
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res
        .status(400)
        .json({ message: "Please provide all required fields" });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // check if email is already taken
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "Email already registered" });
    }

    // create the user
    const user = await User.create({ name, email: normalizedEmail, password });

    res.status(201).json(formatUserResponse(user));
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Email already registered" });
    }
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    console.error("Error registering user:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// loginUser
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    // Validate that both fields exist and are strings
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({ message: "Please provide both email and password" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");

    // Check if user exists and password is correct
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.status(200).json(formatUserResponse(user));

  } catch (error) {
    console.error("Error logging in:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// getCurrentUser (requires `protect` middleware to set `req.user`)
export const getCurrentUser = (req, res) => {
  res.status(200).json({
    user: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
};

