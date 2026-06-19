#!/bin/bash
# Start both frontend and backend servers

echo "🚀 Parking Enforcement Intelligence Dashboard"
echo "================================================"
echo ""
echo "Starting frontend and backend..."
echo ""
echo "Frontend will be available at: http://localhost:5173"
echo "Backend API will be available at: http://localhost:5000"
echo ""

# Start React frontend in background
echo "Starting React frontend..."
npm run dev &
FRONTEND_PID=$!

# Wait a moment for frontend to start
sleep 3

# Start Flask backend
echo "Starting Flask API backend..."
python api.py

# Kill frontend if backend is stopped
kill $FRONTEND_PID 2>/dev/null
