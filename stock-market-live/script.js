// API Configuration - Get your free API key from https://www.alphavantage.co/support/#api-key
const API_KEY = 'demo'; // Replace with your API key
const API_BASE = 'https://www.alphavantage.co/query';

// State
let currentStock = 'IBM';
let watchlist = [];
let priceChart = null;
let volumeChart = null;
let autoRefreshInterval = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadWatchlist();
    setupEventListeners();
    updateClock();
    setInterval(updateClock, 1000);
    fetchStockData(currentStock);
    
    // Auto-refresh every 60 seconds
    autoRefreshInterval = setInterval(() => {
        if (document.querySelector('#dashboardPage').classList.contains('active')) {
            fetchStockData(currentStock);
        }
    }, 60000);
});

// Event Listeners
function setupEventListeners() {
    // Search
    document.getElementById('searchBtn').addEventListener('click', handleSearch);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    // Navigation
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = e.currentTarget.dataset.page;
            switchPage(page);
        });
    });
    
    // Theme Toggle
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    
    // Watchlist
    document.getElementById('addToWatchlist').addEventListener('click', addToWatchlist);
    
    // Mobile Menu
    document.getElementById('menuToggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });
}

// Fetch Stock Data
async function fetchStockData(symbol) {
    showLoader();
    
    try {
        // Fetch quote data
        const quoteUrl = `${API_BASE}?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${API_KEY}`;
        const quoteResponse = await fetch(quoteUrl);
        const quoteData = await quoteResponse.json();
        
        if (quoteData['Global Quote']) {
            displayStockData(quoteData['Global Quote'], symbol);
            
            // Fetch time series data for chart
            const timeSeriesUrl = `${API_BASE}?function=TIME_SERIES_DAILY&symbol=${symbol}&apikey=${API_KEY}`;
            const timeSeriesResponse = await fetch(timeSeriesUrl);
            const timeSeriesData = await timeSeriesResponse.json();
            
            if (timeSeriesData['Time Series (Daily)']) {
                updateCharts(timeSeriesData['Time Series (Daily)']);
            }
        } else {
            showToast('Stock not found. Try symbols like IBM, AAPL, MSFT, GOOGL');
        }
    } catch (error) {
        console.error('Error fetching stock data:', error);
        showToast('Error fetching data. Please try again.');
    } finally {
        hideLoader();
    }
}

// Display Stock Data
function displayStockData(data, symbol) {
    currentStock = symbol;
    
    const price = parseFloat(data['05. price']);
    const change = parseFloat(data['09. change']);
    const changePercent = parseFloat(data['10. change percent'].replace('%', ''));
    const open = parseFloat(data['02. open']);
    const high = parseFloat(data['03. high']);
    const low = parseFloat(data['04. low']);
    const prevClose = parseFloat(data['08. previous close']);
    
    document.getElementById('stockSymbol').textContent = symbol;
    document.getElementById('companyName').textContent = getCompanyName(symbol);
    document.getElementById('currentPrice').textContent = `$${price.toFixed(2)}`;
    
    const changeEl = document.getElementById('priceChange');
    changeEl.textContent = `$${change.toFixed(2)} (${changePercent.toFixed(2)}%)`;
    changeEl.className = `value ${change >= 0 ? 'positive' : 'negative'}`;
    
    document.getElementById('openPrice').textContent = `$${open.toFixed(2)}`;
    document.getElementById('highPrice').textContent = `$${high.toFixed(2)}`;
    document.getElementById('lowPrice').textContent = `$${low.toFixed(2)}`;
    document.getElementById('prevClose').textContent = `$${prevClose.toFixed(2)}`;
}

// Update Charts
function updateCharts(timeSeriesData) {
    const dates = Object.keys(timeSeriesData).slice(0, 7).reverse();
    const prices = dates.map(date => parseFloat(timeSeriesData[date]['4. close']));
    const volumes = dates.map(date => parseInt(timeSeriesData[date]['5. volume']));
    
    // Price Chart
    const priceCtx = document.getElementById('priceChart').getContext('2d');
    
    if (priceChart) {
        priceChart.destroy();
    }
    
    priceChart = new Chart(priceCtx, {
        type: 'line',
        data: {
            labels: dates.map(d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
            datasets: [{
                label: 'Price',
                data: prices,
                borderColor: '#667eea',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    titleColor: '#fff',
                    bodyColor: '#fff'
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: 'rgba(255, 255, 255, 0.7)' }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: 'rgba(255, 255, 255, 0.7)' }
                }
            }
        }
    });
    
    // Volume Chart
    const volumeCtx = document.getElementById('volumeChart').getContext('2d');
    
    if (volumeChart) {
        volumeChart.destroy();
    }
    
    volumeChart = new Chart(volumeCtx, {
        type: 'bar',
        data: {
            labels: dates.map(d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
            datasets: [{
                label: 'Volume',
                data: volumes,
                backgroundColor: 'rgba(102, 126, 234, 0.6)',
                borderColor: '#667eea',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    callbacks: {
                        label: (context) => `Volume: ${context.parsed.y.toLocaleString()}`
                    }
                }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: 'rgba(255, 255, 255, 0.7)' }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: 'rgba(255, 255, 255, 0.7)' }
                }
            }
        }
    });
}

// Search Handler
function handleSearch() {
    const symbol = document.getElementById('searchInput').value.trim().toUpperCase();
    
    if (!symbol) {
        showToast('Please enter a stock symbol');
        return;
    }
    
    fetchStockData(symbol);
}

// Watchlist Functions
function addToWatchlist() {
    if (watchlist.includes(currentStock)) {
        showToast('Already in watchlist');
        return;
    }
    
    watchlist.push(currentStock);
    saveWatchlist();
    showToast(`${currentStock} added to watchlist`);
}

function removeFromWatchlist(symbol) {
    watchlist = watchlist.filter(s => s !== symbol);
    saveWatchlist();
    renderWatchlist();
    showToast(`${symbol} removed from watchlist`);
}

function renderWatchlist() {
    const container = document.getElementById('watchlistContainer');
    
    if (watchlist.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 40px;">No stocks in watchlist. Add stocks from the dashboard.</p>';
        return;
    }
    
    container.innerHTML = watchlist.map(symbol => `
        <div class="watchlist-item glass">
            <h3>${symbol}</h3>
            <p>${getCompanyName(symbol)}</p>
            <div class="price">Loading...</div>
            <button class="btn-remove" onclick="removeFromWatchlist('${symbol}')">Remove</button>
        </div>
    `).join('');
}

function saveWatchlist() {
    localStorage.setItem('watchlist', JSON.stringify(watchlist));
    renderWatchlist();
}

function loadWatchlist() {
    watchlist = JSON.parse(localStorage.getItem('watchlist') || '[]');
    renderWatchlist();
}

// Page Navigation
function switchPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    
    document.getElementById(`${page}Page`).classList.add('active');
    document.querySelector(`[data-page="${page}"]`).classList.add('active');
    
    if (page === 'watchlist') {
        renderWatchlist();
    }
}

// Theme Toggle
function toggleTheme() {
    document.body.classList.toggle('light');
    const icon = document.getElementById('themeIcon');
    const isDark = !document.body.classList.contains('light');
    icon.textContent = isDark ? '🌙' : '☀️';
}

// Clock
function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour12: false });
    document.getElementById('clock').textContent = time;
}

// Utility Functions
function getCompanyName(symbol) {
    const companies = {
        'AAPL': 'Apple Inc.',
        'MSFT': 'Microsoft Corporation',
        'GOOGL': 'Alphabet Inc.',
        'AMZN': 'Amazon.com Inc.',
        'TSLA': 'Tesla Inc.',
        'META': 'Meta Platforms Inc.',
        'NVDA': 'NVIDIA Corporation',
        'IBM': 'International Business Machines',
        'INFY': 'Infosys Limited',
        'TCS': 'Tata Consultancy Services'
    };
    return companies[symbol] || symbol;
}

function showLoader() {
    document.getElementById('loader').classList.add('show');
}

function hideLoader() {
    document.getElementById('loader').classList.remove('show');
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 3000);
}
