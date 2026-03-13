// Section 1 — CONFIG
const API_BASE = "http://localhost:8080/api/stocks";
let SYMBOLS = ["AAPL", "GOOGL", "MSFT", "TSLA", "NVDA", "META", "AMZN"];
const UPDATE_INTERVAL = 2000;
const API_POLL_INTERVAL = 5000;

// Section 2 — STATE
const state = {};
SYMBOLS.forEach(sym => {
    const base = 100 + Math.random() * 400; // realistic base ~100-500
    state[sym] = {
        price: base,
        prevPrice: base,
        changePerc: 0,
        high: base,
        low: base,
        history: Array.from({ length: 20 }, () => base) // For sparkline/chart
    };
});
let backendConnected = false;
let updateCounter = 0;

// Section 3 — STAR FIELD
function initStarField(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let width = window.innerWidth;
    let height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;

    window.addEventListener('resize', () => {
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = width;
        canvas.height = height;
    });

    const stars = [];
    for (let i = 0; i < 200; i++) {
        stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() * 2,
            speed: Math.random() * 0.5 + 0.1,
            color: Math.random() > 0.8 ? '#b44fff' : '#ffffff'
        });
    }

    function animateStars() {
        ctx.clearRect(0, 0, width, height);
        stars.forEach(star => {
            ctx.fillStyle = star.color;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fill();

            star.y -= star.speed;
            if (star.y < 0) {
                star.y = height;
                star.x = Math.random() * width;
            }
        });
        requestAnimationFrame(animateStars);
    }
    animateStars();
}

// Section 4 — CLOCK
function updateClock() {
    const el = document.getElementById('clock');
    if (!el) return;
    setInterval(() => {
        const now = new Date();
        el.textContent = now.toLocaleTimeString('en-US', { hour12: false });
    }, 1000);
}

// Section 5 — PRICE SIMULATION
function simulatePriceUpdate() {
    if (backendConnected) return; // Don't simulate if backend is alive

    setInterval(() => {
        SYMBOLS.forEach(symbol => {
            const s = state[symbol];
            s.prevPrice = s.price;
            const delta = (Math.random() - 0.48) * s.price * 0.015;
            s.price = parseFloat((s.price + delta).toFixed(2));

            if (s.price > s.high) s.high = s.price;
            if (s.price < s.low) s.low = s.price;

            s.changePerc = (((s.price - s.prevPrice) / s.prevPrice) * 100).toFixed(2);
            s.history.push(s.price);
            if (s.history.length > 20) s.history.shift();

            updateTableRow(symbol, s.price, s.changePerc);
            updateTickerItem(symbol, s.price, s.changePerc);
        });

        updateStatCards();
        updateMovers();
        if (state['AAPL']) updateChartLine(state['AAPL'].history, 'AAPL');
    }, UPDATE_INTERVAL);
}

// Section 6 — API FETCH
async function fetchFromBackend() {
    setInterval(async () => {
        try {
            const controller = new AbortController();
            const id = setTimeout(() => controller.abort(), 3000);
            const res = await fetch(API_BASE + "/all", { signal: controller.signal });
            clearTimeout(id);

            if (res.ok) {
                const data = await res.json();
                data.forEach(item => {
                    if (!state[item.symbol]) state[item.symbol] = { history: [] };
                    const s = state[item.symbol];
                    s.prevPrice = s.price || item.price;
                    s.price = item.price;
                    s.changePerc = item.changePercent || 0;
                    s.history.push(s.price);
                    if (s.history.length > 20) s.history.shift();
                });
                updateAllUI();
                setBackendIndicator(true);
            } else {
                throw new Error("Backend not OK");
            }
        } catch (err) {
            console.log("Backend offline, using simulation");
            setBackendIndicator(false);
        }
    }, API_POLL_INTERVAL);
}

function setBackendIndicator(isLive) {
    backendConnected = isLive;
    const ind = document.getElementById('backend-indicator');
    const apiDot = document.getElementById('api-dot');
    const apiStatus = document.getElementById('api-status');
    if (!ind) return;

    if (isLive) {
        ind.innerHTML = `<div class="dot" style="background:var(--up)"></div> LIVE &middot; BACKEND`;
        ind.style.color = 'var(--up)';
        ind.style.borderColor = 'rgba(0,255,204,0.3)';
        if (apiDot) apiDot.className = 'status-dot green';
        if (apiStatus) apiStatus.textContent = 'FINNHUB LIVE';
    } else {
        ind.innerHTML = `<div class="dot" style="background:var(--warning)"></div> SIM &middot; OFFLINE`;
        ind.style.color = 'var(--warning)';
        ind.style.borderColor = 'rgba(255,107,53,0.3)';
        if (apiDot) apiDot.className = 'status-dot orange';
        if (apiStatus) apiStatus.textContent = 'SIMULATED';
    }
}

// Section 7 — UI UPDATERS
function initUIElements() {
    const tbody = document.getElementById('stock-tbody');
    const ticker = document.getElementById('ticker-content');
    if (tbody) tbody.innerHTML = '';
    if (ticker) {
        ticker.innerHTML = '';
        ticker.innerHTML += ticker.innerHTML; // duplicate for infinite scroll effect
    }

    SYMBOLS.forEach(sym => {
        // Ticker
        if (ticker) {
            const div = document.createElement('div');
            div.className = 'ticker-item';
            div.setAttribute('data-symbol', sym);
            div.innerHTML = `<span class="ticker-symbol">${sym}</span> <span class="ticker-price">$${state[sym].price.toFixed(2)}</span> <span class="ticker-change ticker-up">0.00%</span>`;
            ticker.appendChild(div);
        }

        // Table
        if (tbody) {
            const tr = document.createElement('tr');
            tr.setAttribute('data-symbol', sym);
            tr.innerHTML = `
        <td style="font-family: 'Orbitron', sans-serif; color: var(--glow)">${sym}</td>
        <td>
          <svg class="sparkline" viewBox="0 0 100 20" preserveAspectRatio="none">
            <path class="sparkline-path" d="M0 10 L100 10" fill="none" stroke="var(--up)" stroke-width="2"/>
          </svg>
        </td>
        <td class="price-cell">$${state[sym].price.toFixed(2)}</td>
        <td><span class="badge-up">0.00%</span></td>
        <td>$${state[sym].high.toFixed(2)}</td>
        <td>$${state[sym].low.toFixed(2)}</td>
        <td style="font-size: 10px; color: var(--muted)">SIM</td>
        <td style="font-size: 10px">Just now</td>
      `;
            tbody.appendChild(tr);
        }
    });

    if (ticker) ticker.innerHTML += ticker.innerHTML; // Double up for smooth scroll
}

function updateAllUI() {
    SYMBOLS.forEach(sym => {
        updateTableRow(sym, state[sym].price, state[sym].changePerc);
        updateTickerItem(sym, state[sym].price, state[sym].changePerc);
    });
    updateStatCards();
    updateMovers();
    if (state['AAPL']) updateChartLine(state['AAPL'].history, 'AAPL');
}

function updateTableRow(symbol, price, change) {
    const tr = document.querySelector(`tr[data-symbol="${symbol}"]`);
    if (!tr) return;

    const priceCell = tr.querySelector('.price-cell');
    const badge = tr.querySelector('.badge-up, .badge-down');
    const oldPrice = parseFloat(priceCell.textContent.replace('$', ''));

    priceCell.textContent = '$' + parseFloat(price).toFixed(2);

    if (price > oldPrice) {
        priceCell.classList.add('flash-up');
        badge.className = 'badge-up';
        badge.innerHTML = '▲ ' + Math.abs(change).toFixed(2) + '%';
    } else if (price < oldPrice) {
        priceCell.classList.add('flash-down');
        badge.className = 'badge-down';
        badge.innerHTML = '▼ ' + Math.abs(change).toFixed(2) + '%';
    }

    setTimeout(() => {
        priceCell.classList.remove('flash-up', 'flash-down');
    }, 400);

    // Sparkline
    const path = tr.querySelector('.sparkline-path');
    if (path) {
        const hist = state[symbol].history;
        const min = Math.min(...hist);
        const max = Math.max(...hist);
        const range = max - min || 1;
        const points = hist.map((p, i) => {
            const x = (i / (hist.length - 1)) * 100;
            const y = 20 - (((p - min) / range) * 20);
            return `${x} ${y}`;
        });
        path.setAttribute('d', `M${points.join(' L')}`);
        path.setAttribute('stroke', price >= oldPrice ? 'var(--up)' : 'var(--down)');
    }
}

function updateTickerItem(symbol, price, change) {
    const items = document.querySelectorAll(`.ticker-item[data-symbol="${symbol}"]`);
    items.forEach(item => {
        item.querySelector('.ticker-price').textContent = '$' + parseFloat(price).toFixed(2);
        const changeEl = item.querySelector('.ticker-change');
        changeEl.textContent = (change >= 0 ? '▲ ' : '▼ ') + Math.abs(change).toFixed(2) + '%';
        changeEl.className = 'ticker-change ' + (change >= 0 ? 'ticker-up' : 'ticker-down');
    });
}

function updateStatCards() {
    updateCounter++;
    const updatesEl = document.getElementById('stat-updates');
    if (updatesEl) updatesEl.textContent = updateCounter * SYMBOLS.length;

    const cacheEl = document.getElementById('stat-cache');
    if (cacheEl) cacheEl.textContent = (95 + Math.random() * 4).toFixed(1) + '%';

    const latEl = document.getElementById('stat-latency');
    if (latEl) latEl.textContent = (2 + Math.random() * 3).toFixed(1) + 'ms';
}

function updateChartLine(prices, symbol) {
    const path = document.getElementById('main-chart-path');
    const priceDisplay = document.getElementById('main-chart-price');
    if (!path || !priceDisplay) return;

    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;
    const points = prices.map((p, i) => {
        const x = (i / (prices.length - 1)) * 100;
        const y = 100 - (((p - min) / range) * 100);
        return `${x} ${y}`;
    });
    path.setAttribute('d', `M${points.join(' L')}`);
    priceDisplay.textContent = '$' + state[symbol].price.toFixed(2);
}

function updateMovers() {
    const list = document.getElementById('movers-list');
    if (!list) return;

    const sorted = [...SYMBOLS].sort((a, b) => state[b].changePerc - state[a].changePerc);
    const topGainers = sorted.slice(0, 3);
    const topLosers = sorted.slice(-3).reverse();

    list.innerHTML = '';
    // Top gainers
    topGainers.forEach(g => {
        list.innerHTML += `
      <div class="mover-item up">
        <span style="font-family:'Orbitron',sans-serif;color:var(--text)">${g}</span>
        <span style="color:var(--up)">+${state[g].changePerc}%</span>
      </div>
    `;
    });
    // Top losers
    topLosers.forEach(l => {
        list.innerHTML += `
      <div class="mover-item down">
        <span style="font-family:'Orbitron',sans-serif;color:var(--text)">${l}</span>
        <span style="color:var(--down)">${state[l].changePerc}%</span>
      </div>
    `;
    });
}

// Section 8 — SYSTEM HEALTH CHECK
async function checkSystemHealth() {
    setInterval(async () => {
        try {
            const res = await fetch(API_BASE + "/health");
            const rDot = document.getElementById('redis-dot');
            const mDot = document.getElementById('mysql-dot');
            const rStat = document.getElementById('redis-status');
            const mStat = document.getElementById('mysql-status');

            if (res.ok) {
                if (rDot) rDot.className = 'status-dot green';
                if (rStat) rStat.textContent = 'CONNECTED';
                if (mDot) mDot.className = 'status-dot green';
                if (mStat) mStat.textContent = 'CONNECTED';
            } else {
                throw new Error('Health check failed');
            }
        } catch {
            const rDot = document.getElementById('redis-dot');
            const mDot = document.getElementById('mysql-dot');
            const rStat = document.getElementById('redis-status');
            const mStat = document.getElementById('mysql-status');
            if (rDot) rDot.className = 'status-dot orange';
            if (rStat) rStat.textContent = 'OFFLINE';
            if (mDot) mDot.className = 'status-dot orange';
            if (mStat) mStat.textContent = 'OFFLINE';
        }
    }, 10000);
}

// F5 — Connect Frontend to Backend
async function initializeBackendConnection() {
    try {
        const symRes = await fetch(API_BASE + "/symbols");
        if (symRes.ok) {
            SYMBOLS = await symRes.json();
        }
    } catch (e) { }

    try {
        const allRes = await fetch(API_BASE + "/all");
        if (allRes.ok) {
            const data = await allRes.json();
            data.forEach(item => {
                if (!state[item.symbol]) state[item.symbol] = { history: [] };
                state[item.symbol].price = item.price;
                state[item.symbol].history.push(item.price);
            });
            setBackendIndicator(true);
        }
    } catch (e) {
        setBackendIndicator(false);
    }

    fetchFromBackend();
}


// Section 9 — PAGE LOAD ANIMATION
window.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('loading-overlay');

    initUIElements();

    setTimeout(() => {
        if (overlay) overlay.classList.add('hidden');

        // Stagger animation
        const cards = document.querySelectorAll('.fadeInUp');
        cards.forEach((card, index) => {
            card.style.animationDelay = (index * 0.1) + 's';
        });

        initStarField('space-canvas');
        updateClock();
        simulatePriceUpdate();
        checkSystemHealth();
        initializeBackendConnection();

    }, 1200);

    // History page specific init
    if (window.location.pathname.includes('history.html')) {
        initHistoryPage();
    }
});

// F4 History Page JS
async function initHistoryPage() {
    const tbody = document.getElementById('history-tbody');
    const symbolSelect = document.getElementById('history-symbol');
    const fetchBtn = document.getElementById('history-fetch');

    if (!tbody || !symbolSelect || !fetchBtn) return;

    SYMBOLS.forEach(sym => {
        const opt = document.createElement('option');
        opt.value = sym;
        opt.textContent = sym;
        symbolSelect.appendChild(opt);
    });

    async function fetchHistory(symbol) {
        // Generate some fake history if backend offline
        if (!backendConnected) {
            tbody.innerHTML = '';
            let prices = [];
            let base = state[symbol] ? state[symbol].price : 150;
            let min = base, max = base, sum = 0;
            for (let i = 0; i < 50; i++) {
                const p = base + (Math.random() - 0.5) * 10;
                prices.push(p);
                if (p < min) min = p;
                if (p > max) max = p;
                sum += p;

                const tr = document.createElement('tr');
                tr.innerHTML = `
          <td>${new Date(Date.now() - i * 60000).toISOString().replace('T', ' ').substring(0, 19)}</td>
          <td style="color:var(--glow)">${symbol}</td>
          <td>$${p.toFixed(2)}</td>
          <td>SIM</td>
        `;
                tbody.appendChild(tr);
            }
            document.getElementById('hist-high').textContent = '$' + max.toFixed(2);
            document.getElementById('hist-low').textContent = '$' + min.toFixed(2);
            document.getElementById('hist-avg').textContent = '$' + (sum / 50).toFixed(2);
            document.getElementById('hist-count').textContent = '50';
            drawHistoryChart(prices);
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/${symbol}/history`);
            if (res.ok) {
                const data = await res.json();
                tbody.innerHTML = '';
                let prices = [];
                let min = 99999, max = 0, sum = 0;
                data.forEach(item => {
                    prices.push(item.price);
                    if (item.price < min) min = item.price;
                    if (item.price > max) max = item.price;
                    sum += item.price;

                    const tr = document.createElement('tr');
                    tr.innerHTML = `
             <td>${item.timestamp}</td>
             <td style="color:var(--glow)">${item.symbol}</td>
             <td>$${item.price.toFixed(2)}</td>
             <td>BACKEND</td>
           `;
                    tbody.appendChild(tr);
                });
                document.getElementById('hist-high').textContent = '$' + max.toFixed(2);
                document.getElementById('hist-low').textContent = '$' + min.toFixed(2);
                document.getElementById('hist-avg').textContent = '$' + (sum / data.length).toFixed(2);
                document.getElementById('hist-count').textContent = data.length;
                drawHistoryChart(prices);
            }
        } catch (e) { }
    }

    fetchBtn.addEventListener('click', () => {
        fetchHistory(symbolSelect.value);
    });

    // Initial fetch
    fetchHistory('AAPL');
}

function drawHistoryChart(prices) {
    const path = document.getElementById('history-chart-path');
    if (!path || prices.length === 0) return;

    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;
    const points = prices.map((p, i) => {
        const x = (i / (prices.length - 1)) * 100;
        const y = 100 - (((p - min) / range) * 100);
        return `${x} ${y}`;
    });

    // Path for fill
    const d = `M0 100 L${points.map(p => p.split(' ').join(' ')).join(' L')} L100 100 Z`;
    path.setAttribute('d', d);
}
