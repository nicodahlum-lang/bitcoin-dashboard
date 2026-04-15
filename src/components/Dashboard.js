import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  CircularProgress,
  Card,
  CardContent,
  IconButton,
  Tooltip as MuiTooltip,
  Fade,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';

const API_URL = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd';
const REFRESH_INTERVAL = 60000; // 60 seconds
const MAX_DATA_POINTS = 20; // Keep last 20 price points

function Dashboard() {
  const [data, setData] = useState([]);
  const [currentPrice, setCurrentPrice] = useState(null);
  const [previousPrice, setPreviousPrice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const intervalRef = useRef(null);

  const fetchPrice = useCallback(async (isAutoRefresh = false) => {
    try {
      if (!isAutoRefresh) setLoading(true);
      
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const json = await response.json();
      const bitcoinPrice = json.bitcoin?.usd;
      
      if (!bitcoinPrice) throw new Error('Invalid response format');

      const now = new Date();
      const timeString = now.toLocaleTimeString();
      
      setPreviousPrice(currentPrice);
      setCurrentPrice(bitcoinPrice);
      setLastUpdated(now);
      
      setData(prev => {
        const newPoint = {
          time: timeString,
          price: bitcoinPrice,
          timestamp: now.getTime(),
        };
        const updated = [...prev, newPoint];
        return updated.slice(-MAX_DATA_POINTS); // Keep only last N points
      });
      
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [currentPrice]);

  useEffect(() => {
    fetchPrice(); // Initial fetch
    
    intervalRef.current = setInterval(() => {
      fetchPrice(true);
    }, REFRESH_INTERVAL);
    
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchPrice]);

  const priceChange = previousPrice && currentPrice 
    ? ((currentPrice - previousPrice) / previousPrice) * 100 
    : 0;
  
  const isPriceUp = priceChange >= 0;
  const priceChangeColor = isPriceUp ? 'success' : 'error';

  const formattedPrice = currentPrice?.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
  }) || '$0.00';

  const formattedChange = `${isPriceUp ? '+' : ''}${priceChange.toFixed(2)}%`;

  const formatTimeAgo = (date) => {
    if (!date) return '';
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m ago`;
  };

  if (loading && data.length === 0) {
    return (
      <Container sx={{ mt: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  if (error && data.length === 0) {
    return (
      <Container sx={{ mt: 4 }}>
        <Paper sx={{ p: 2, bgcolor: 'error.light', color: 'error.contrastText' }}>
          <Typography>Error: {error}</Typography>
          <IconButton onClick={() => fetchPrice()} sx={{ mt: 1, color: 'inherit' }}>
            <RefreshIcon />
          </IconButton>
        </Paper>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Fade in>
        <Paper elevation={3} sx={{ p: 3 }}>
          <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
            <Box display="flex" alignItems="center" gap={1}>
              {isPriceUp ? (
                <TrendingUpIcon color="success" fontSize="large" />
              ) : (
                <TrendingDownIcon color="error" fontSize="large" />
              )}
              <Typography variant="h4" component="h1" color="primary">
                Bitcoin (BTC) Live Chart
              </Typography>
            </Box>
            <MuiTooltip title="Refresh now">
              <IconButton onClick={() => fetchPrice()} disabled={loading}>
                {loading ? <CircularProgress size={24} /> : <RefreshIcon />}
              </IconButton>
            </MuiTooltip>
          </Box>
          
          {currentPrice && (
            <Card sx={{ mb: 3, bgcolor: `${priceChangeColor}.light` }}>
              <CardContent>
                <Box display="flex" alignItems="center" gap={2} flexWrap="wrap">
                  <Typography variant="h5" color={`${priceChangeColor}.contrastText`}>
                    {formattedPrice}
                  </Typography>
                  {previousPrice && (
                    <Typography 
                      variant="body1" 
                      color={`${priceChangeColor}.contrastText`}
                      sx={{ fontWeight: 'bold' }}
                    >
                      {isPriceUp ? '↑' : '↓'} {formattedChange}
                    </Typography>
                  )}
                </Box>
                <Typography variant="caption" color={`${priceChangeColor}.contrastText`}>
                  Last updated: {formatTimeAgo(lastUpdated)}
                </Typography>
              </CardContent>
            </Card>
          )}

          {error && (
            <Paper sx={{ p: 2, mb: 2, bgcolor: 'warning.light' }}>
              <Typography color="warning.contrastText">
                ⚠️ {error} (retrying in {REFRESH_INTERVAL / 1000}s)
              </Typography>
            </Paper>
          )}

          <Box sx={{ width: '100%', height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1976d2" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#1976d2" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis 
                  dataKey="time" 
                  tick={{ fontSize: 12 }}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  domain={['auto', 'auto']} 
                  tick={{ fontSize: 12 }}
                  tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip 
                  formatter={(value) => [
                    value.toLocaleString('en-US', { style: 'currency', currency: 'USD' }),
                    'Price (USD)'
                  ]}
                  labelStyle={{ color: '#666' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="price" 
                  stroke="#1976d2" 
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorPrice)"
                  animationDuration={500}
                />
                <Line 
                  type="monotone" 
                  dataKey="price" 
                  stroke="#1976d2" 
                  strokeWidth={2}
                  dot={{ fill: '#1976d2', strokeWidth: 2, r: 3 }}
                  activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                  animationDuration={500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Box>
        </Paper>
      </Fade>
    </Container>
  );
}

export default Dashboard;
