import express from 'express';
import cors from "cors";
import connectDB from './src/config/db';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 3000;
const app = express();
const routes = require('./src/routes/routes');

app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true,
}));
app.use(routes);

app.get('/', (req, res) => {
    res.send('Metallica the GOAT');
})

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
})

connectDB();
