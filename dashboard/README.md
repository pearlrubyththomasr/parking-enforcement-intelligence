# Parking Enforcement Intelligence Dashboard

A beautiful, AI-driven dashboard for detecting illegal parking hotspots and quantifying their impact on traffic flow to enable targeted enforcement.

## Features

✨ **Interactive Hotspot Map** - Visualize parking violation clusters with real-time impact scoring
📊 **Analytics Charts** - Analyze violations by hour and day of week patterns
🎯 **Impact Rankings** - Prioritize enforcement zones by congestion impact
📈 **KPI Cards** - Quick overview of total violations, active hotspots, and peak hours
🎨 **Beautiful UI** - Modern, responsive design with smooth animations

## Project Structure

```
dashboard/
├── src/
│   ├── components/
│   │   ├── Header.jsx            # Dashboard header
│   │   ├── KPICards.jsx          # Key performance indicator cards
│   │   ├── HotspotMap.jsx        # Interactive parking hotspot map
│   │   ├── ImpactTable.jsx       # Top enforcement zones ranking
│   │   └── AnalyticsCharts.jsx   # Hour/day violation charts
│   ├── App.jsx                   # Main app component
│   ├── main.jsx                  # React entry point
│   ├── App.css                   # App styles
│   └── index.css                 # Tailwind & global styles
├── api.py                        # Flask backend API
├── requirements.txt              # Python dependencies
├── package.json                  # Node dependencies
├── tailwind.config.js            # Tailwind CSS config
├── vite.config.js                # Vite config
└── README.md                     # This file
```

## Quick Start

### Prerequisites
- Node.js 16+ and npm
- Python 3.8+
- The parking violation dataset (`dataset.csv`)

### 1. Install Frontend Dependencies

```bash
cd dashboard
npm install
```

### 2. Install Backend Dependencies

```bash
# Create a Python virtual environment (recommended)
python -m venv venv
source venv/Scripts/activate  # On Windows

# Install Python dependencies
pip install -r requirements.txt
```

### 3. Run the Dashboard

**Terminal 1 - Start the React frontend:**
```bash
npm run dev
```
The dashboard will be available at `http://localhost:5173`

**Terminal 2 - Start the Flask API server:**
```bash
python api.py
```
The API will be available at `http://localhost:5000`

## Usage

1. Open `http://localhost:5173` in your browser
2. The dashboard will automatically fetch data from the API
3. If the API is unavailable, mock data will be displayed
4. Hover over hotspots on the map to see details
5. Click on chart elements for more information

## Dashboard Components

### Header
Displays the title and tagline of the dashboard with branding.

### KPI Cards
Shows four key metrics:
- **Total Violations** - Cumulative violation count
- **Active Hotspots** - Number of detected hotspot clusters
- **Peak Hours** - Time period with highest violations
- **Avg Impact Score** - Average congestion impact (0-10 scale)

### Hotspot Map
Interactive map visualization showing:
- Red markers = Critical impact (8+)
- Orange markers = High impact (6.5-8)
- Yellow markers = Medium impact (5-6.5)
- Green markers = Low impact (<5)

Marker size indicates violation density. Hover for details.

### Impact Rankings
Table showing top 10 enforcement zones prioritized by congestion impact score.

### Analytics Charts
- **Hourly Distribution** - Violations by hour of day (peak hour detection)
- **Weekly Pattern** - Violations by day of week (recurring patterns)

## API Endpoints

### GET `/api/health`
Health check endpoint.

### GET `/api/dashboard`
Returns complete dashboard data:
- Summary statistics
- Top hotspots (max 30)
- Hourly violation distribution
- Daily violation distribution

### GET `/api/hotspots`
Returns detailed hotspot data with coordinates and impact scores.

### GET `/api/summary`
Returns KPI summary statistics.

## Data Processing Pipeline

The dashboard integrates with your existing analysis scripts:

1. **clean_data.py** - Loads, validates, and cleans violation data
2. **cluster_hotspots.py** - Uses DBSCAN to detect spatial-temporal violation clusters
3. **impact_score.py** - Scores hotspots based on violation pressure, road criticality, recurrence, and peak alignment

## Customization

### Styling
- **Colors**: Edit `tailwind.config.js`
- **Fonts**: Update `src/index.css`
- **Components**: Modify individual component files in `src/components/`

### Data Source
Update the API endpoint in `src/App.jsx`:
```javascript
const response = await fetch('http://your-api-url/api/dashboard');
```

### Map Bounds
Edit Bengaluru coordinates in `src/components/HotspotMap.jsx`:
```javascript
const LAT_MIN = 12.75, LAT_MAX = 13.20;
const LON_MIN = 77.35, LON_MAX = 77.85;
```

## Performance Optimization

- API response is cached after first load
- Chart data uses ECharts for efficient rendering
- Responsive design works on mobile, tablet, and desktop
- Tailwind CSS provides minimal CSS output

## Troubleshooting

### Dashboard shows only mock data?
- Ensure `python api.py` is running on port 5000
- Check browser console for CORS errors
- Verify `dataset.csv` is in the parent directory

### No hotspots showing?
- Check that your dataset has valid lat/lon values
- Verify clusters are being detected (cluster != -1)
- Check API logs for data processing errors

### Charts not rendering?
- Verify ECharts library is installed: `npm install echarts echarts-for-react`
- Check browser console for JavaScript errors
- Clear browser cache and reload

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Mobile)

## Performance Notes

- Large datasets (>100k violations): Consider pagination or filtering
- Map performance: Limits to top 30 hotspots by default
- Chart updates: Data is loaded once on startup

## Future Enhancements

- Real-time data updates with WebSockets
- Date range filtering
- Enforcement zone comparison
- Historical trend analysis
- Export reports as PDF/CSV
- Gemini AI chat for natural language queries

## License

© 2024 Parking Enforcement Intelligence Project

## Support

For issues or questions, check the project documentation or create an issue in the repository.

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
