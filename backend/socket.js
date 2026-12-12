
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("./model/User");

let io;
const allowedOrigins = [
  process.env.CLIENT_URL,
  "http://localhost:5173",
  "http://localhost:5174"
].filter(Boolean);

const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"]
    }
  });

  // Authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
      );

      const user = await User.findById(decoded.id)
        .select("_id role verified");

      if (!user) {
        return next(new Error("User not found"));
      }

      socket.user = {
        id: user._id.toString(),
        role: user.role,
        verified: user.verified
      };

      next();

    } catch (error) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    const { id, role } = socket.user;

    // Private room for every user
    socket.join(`user:${id}`);

    // Verified NGOs join the NGO notification group
    if (role === "ngo" && socket.user.verified) {
      socket.join("verified-ngos");
    }

    console.log(`${role} connected: ${id}`);

    socket.on("disconnect", () => {
      console.log(`${role} disconnected: ${id}`);
    });
  });

  return io;
};

// Access Socket.IO instance from controllers
const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO is not initialized");
  }

  return io;
};

module.exports = {
  initializeSocket,
  getIO
};
