import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

export const protect = async (req, res, next) => {
    // extract token from Authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not logged in" });
  }

  try {
    const token = authHeader.split(" ")[1];

    // throws error if fake or expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET); // { id: userID, iat: timestamp, exp: timestamp }

    const user = await User.findById(decoded.id)

    if (!user) return res.status(401).json({message: "User not found"});

    req.user = user; // Attach user to request object

    next(); // Proceed to the route handler
    
  } catch (error) {
    const message =
      error.name === "TokenExpiredError"
        ? "Session expired. Please sign in again."
        : "Not authorized";
    return res.status(401).json({ message });
  }
};

    // Middleware to restrict access to admin users only
export const adminOnly = (req, res, next) => {
    if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Access denied. Admins only." });
    }
    next();
}
