// Set safe dummy environment variables before any server module is imported.
// Tests never read or depend on real .env secrets.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-jwt-secret-key-for-kadak-suite";
process.env.JWT_EXPIRES_IN = "7d";
process.env.CORS_ORIGIN = "http://localhost:5173";
process.env.RAZORPAY_KEY_ID = "rzp_test_kadak_unit";
process.env.RAZORPAY_KEY_SECRET = "rzp_secret_kadak_unit";
process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_kadak_unit";
process.env.CLOUDINARY_CLOUD_NAME = "kadak-test-cloud";
process.env.CLOUDINARY_API_KEY = "1234567890";
process.env.CLOUDINARY_API_SECRET = "test-cloudinary-secret";
