require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const { getJwtSecret } = require('./utils/generateToken');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    getJwtSecret();
    await connectDB();

    app.listen(PORT, () => {
      console.log(`SupportDesk API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
    });
  } catch (err) {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
};

startServer();
