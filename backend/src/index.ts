import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { sequelize } from './models';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import storeRoutes from './routes/stores';
import ownerRoutes from './routes/owner';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middlewares
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/owner', ownerRoutes);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'StoreRate API is active.' });
});

// Database sync and server start
async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully.');

    // We do not run force/alter in production index, but for development we sync tables
    await sequelize.sync();
    console.log('Database schema synchronized.');

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Unable to start server:', error);
    process.exit(1);
  }
}

startServer();
