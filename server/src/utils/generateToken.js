import jwt from 'jsonwebtoken';

// Fail early on startup if JWT_SECRET is missing from .env
if (!process.env.JWT_SECRET) {
    throw new Error("Missing JWT_SECRET in environment variables");
}

const generateToken = (userID) => {
    return jwt.sign({id: userID}, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN?.trim() || "7d",
    });
}

export default generateToken;