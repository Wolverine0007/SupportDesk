require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const { getJwtSecret } = require('./utils/generateToken');

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  try {
    getJwtSecret();
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`SupportDesk API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
    });
  } catch (err) {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
};

startServer();
