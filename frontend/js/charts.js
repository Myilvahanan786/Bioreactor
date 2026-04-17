/* =============================================
   InSilico BioAssist — Charts Module
   All Chart.js visualizations
   ============================================= */

const BioCharts = (() => {
    // Chart.js defaults for dark theme
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.borderColor = 'rgba(99, 102, 241, 0.08)';
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.font.size = 12;
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.pointStyle = 'circle';
    Chart.defaults.plugins.legend.labels.padding = 16;
    Chart.defaults.elements.point.radius = 3;
    Chart.defaults.elements.point.hoverRadius = 6;
    Chart.defaults.animation.duration = 800;
    Chart.defaults.animation.easing = 'easeOutQuart';

    const chartInstances = {};

    // Color palette
    const colors = {
        primary: '#6366f1',
        primaryLight: '#818cf8',
        secondary: '#06b6d4',
        tertiary: '#8b5cf6',
        success: '#10b981',
        successLight: '#34d399',
        warning: '#f59e0b',
        warningLight: '#fbbf24',
        error: '#ef4444',
        info: '#3b82f6',
        pink: '#ec4899',
        bg: 'rgba(17, 24, 39, 0.8)'
    };

    function createGradient(ctx, c1, c2, vertical = true) {
        const gradient = vertical
            ? ctx.createLinearGradient(0, 0, 0, ctx.canvas.height)
            : ctx.createLinearGradient(0, 0, ctx.canvas.width, 0);
        gradient.addColorStop(0, c1);
        gradient.addColorStop(1, c2);
        return gradient;
    }

    // ---- KINETICS CHART (Dashboard) ----
    function renderKineticsChart(canvasId, timeCourse, mode = 'growth') {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        const labels = timeCourse.map(d => d.time);

        const datasets = [];

        if (mode === 'growth' || mode === 'all') {
            datasets.push({
                label: 'Biomass (g/L)',
                data: timeCourse.map(d => d.biomass),
                borderColor: colors.success,
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                fill: true,
                tension: 0.4,
                borderWidth: 2.5,
                pointRadius: 0,
                pointHoverRadius: 5
            });
        }

        if (mode === 'substrate' || mode === 'all') {
            datasets.push({
                label: 'Substrate (g/L)',
                data: timeCourse.map(d => d.substrate),
                borderColor: colors.warning,
                backgroundColor: 'rgba(245, 158, 11, 0.1)',
                fill: true,
                tension: 0.4,
                borderWidth: 2.5,
                pointRadius: 0,
                pointHoverRadius: 5
            });
        }

        if (mode === 'product' || mode === 'all') {
            datasets.push({
                label: 'Product (g/L)',
                data: timeCourse.map(d => d.product),
                borderColor: colors.primary,
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                fill: true,
                tension: 0.4,
                borderWidth: 2.5,
                pointRadius: 0,
                pointHoverRadius: 5
            });
        }

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'line',
            data: { labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                plugins: {
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        titleFont: { weight: '600' },
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            title: (items) => `Time: ${items[0].label} hours`
                        }
                    },
                    legend: {
                        position: 'top',
                        align: 'end'
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'Time (hours)', font: { size: 11 } },
                        grid: { color: 'rgba(99, 102, 241, 0.05)' }
                    },
                    y: {
                        title: { display: true, text: 'Concentration (g/L)', font: { size: 11 } },
                        grid: { color: 'rgba(99, 102, 241, 0.05)' },
                        beginAtZero: true
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // ---- PARAMETER DISTRIBUTION CHART ----
    function renderParamDistChart(canvasId, data, paramKey) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        const values = data.map(d => d[paramKey]);
        const min = Math.min(...values);
        const max = Math.max(...values);
        const binCount = 20;
        const binWidth = (max - min) / binCount;
        const bins = Array(binCount).fill(0);
        const binLabels = [];

        for (const v of values) {
            const idx = Math.min(Math.floor((v - min) / binWidth), binCount - 1);
            bins[idx]++;
        }

        for (let i = 0; i < binCount; i++) {
            const start = (min + i * binWidth).toFixed(1);
            binLabels.push(start);
        }

        const ctxCanvas = ctx.getContext('2d');
        const gradient = createGradient(ctxCanvas, 'rgba(99, 102, 241, 0.6)', 'rgba(6, 182, 212, 0.3)');

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: binLabels,
                datasets: [{
                    label: 'Frequency',
                    data: bins,
                    backgroundColor: gradient,
                    borderColor: colors.primary,
                    borderWidth: 1,
                    borderRadius: 4,
                    barPercentage: 0.9,
                    categoryPercentage: 0.95
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { maxTicksLimit: 8, font: { size: 10 } }
                    },
                    y: {
                        grid: { color: 'rgba(99, 102, 241, 0.05)' },
                        beginAtZero: true,
                        title: { display: true, text: 'Count', font: { size: 11 } }
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // ---- FEATURE IMPORTANCE CHART ----
    function renderFeatureImportanceChart(canvasId, features) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        const sorted = [...features].sort((a, b) => a.importance - b.importance);

        const barColors = sorted.map((_, i) => {
            const t = i / (sorted.length - 1);
            const r = Math.round(99 + (16 - 99) * t);
            const g = Math.round(102 + (185 - 102) * t);
            const b2 = Math.round(241 + (129 - 241) * t);
            return `rgba(${r}, ${g}, ${b2}, 0.7)`;
        });

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: sorted.map(f => f.name),
                datasets: [{
                    label: 'Importance',
                    data: sorted.map(f => f.importance),
                    backgroundColor: barColors,
                    borderColor: barColors.map(c => c.replace('0.7', '1')),
                    borderWidth: 1,
                    borderRadius: 4
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (item) => `Importance: ${(item.raw * 100).toFixed(1)}%`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { color: 'rgba(99, 102, 241, 0.05)' },
                        beginAtZero: true,
                        max: 0.3,
                        ticks: {
                            callback: v => `${(v * 100).toFixed(0)}%`
                        }
                    },
                    y: {
                        grid: { display: false },
                        ticks: { font: { size: 11, weight: '500' } }
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // ---- SCATTER PLOT (Explorer) ----
    function renderScatterChart(canvasId, data, xKey, yKey) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        const points = data.map(d => ({ x: d[xKey], y: d[yKey] }));

        const labelMap = {
            temperature: 'Temperature (°C)',
            ph: 'pH',
            dissolved_oxygen: 'DO₂ (%)',
            agitation_speed: 'Agitation (RPM)',
            feed_rate: 'Feed Rate (g/L/h)',
            substrate_conc: 'Substrate (g/L)',
            inoculum_size: 'Inoculum (%)',
            incubation_time: 'Time (h)',
            biomass_yield: 'Biomass (g/L)',
            product_titer: 'Product (g/L)',
            growth_rate: 'Growth Rate (h⁻¹)',
            productivity: 'Productivity (g/L/h)'
        };

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: `${labelMap[yKey]} vs ${labelMap[xKey]}`,
                    data: points,
                    backgroundColor: 'rgba(99, 102, 241, 0.4)',
                    borderColor: 'rgba(99, 102, 241, 0.6)',
                    borderWidth: 1,
                    pointRadius: 3.5,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: colors.primaryLight,
                    pointHoverBorderColor: 'white',
                    pointHoverBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (item) => `${labelMap[xKey]}: ${item.parsed.x}, ${labelMap[yKey]}: ${item.parsed.y}`
                        }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: labelMap[xKey], font: { size: 11 } },
                        grid: { color: 'rgba(99, 102, 241, 0.05)' }
                    },
                    y: {
                        title: { display: true, text: labelMap[yKey], font: { size: 11 } },
                        grid: { color: 'rgba(99, 102, 241, 0.05)' }
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // ---- CORRELATION HEATMAP (as colored table + canvas) ----
    function renderCorrelationChart(canvasId, matrix, labels) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        // Build bubble-style correlation display
        const dataPoints = [];
        for (let i = 0; i < labels.length; i++) {
            for (let j = 0; j < labels.length; j++) {
                dataPoints.push({
                    x: j,
                    y: i,
                    v: matrix[i][j]
                });
            }
        }

        const shortLabels = labels.map(l => {
            const map = {
                temperature: 'Temp', ph: 'pH', dissolved_oxygen: 'DO₂',
                agitation_speed: 'Agit.', feed_rate: 'Feed', substrate_conc: 'Substr.',
                inoculum_size: 'Inoc.', incubation_time: 'Time',
                biomass_yield: 'Biomass', product_titer: 'Product',
                growth_rate: 'µ', productivity: 'Prod.'
            };
            return map[l] || l;
        });

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'bubble',
            data: {
                datasets: [{
                    data: dataPoints.map(d => ({
                        x: d.x,
                        y: d.y,
                        r: Math.abs(d.v) * 14 + 2
                    })),
                    backgroundColor: dataPoints.map(d => {
                        const v = d.v;
                        if (v > 0) return `rgba(16, 185, 129, ${Math.abs(v) * 0.7 + 0.1})`;
                        return `rgba(239, 68, 68, ${Math.abs(v) * 0.7 + 0.1})`;
                    }),
                    borderColor: 'transparent'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (item) => {
                                const idx = item.dataIndex;
                                const d = dataPoints[idx];
                                return `${shortLabels[d.y]} × ${shortLabels[d.x]}: r = ${d.v.toFixed(3)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        min: -0.5,
                        max: labels.length - 0.5,
                        ticks: {
                            stepSize: 1,
                            callback: (v) => shortLabels[v] || '',
                            font: { size: 9 }
                        },
                        grid: { color: 'rgba(99, 102, 241, 0.05)' }
                    },
                    y: {
                        type: 'linear',
                        min: -0.5,
                        max: labels.length - 0.5,
                        reverse: true,
                        ticks: {
                            stepSize: 1,
                            callback: (v) => shortLabels[v] || '',
                            font: { size: 9 }
                        },
                        grid: { color: 'rgba(99, 102, 241, 0.05)' }
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // ---- SENSITIVITY RADAR (Optimizer) ----
    function renderSensitivityChart(canvasId, sensitivity) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        const labelMap = {
            temperature: 'Temperature',
            ph: 'pH',
            dissolved_oxygen: 'DO₂',
            agitation_speed: 'Agitation',
            feed_rate: 'Feed Rate',
            substrate_conc: 'Substrate',
            inoculum_size: 'Inoculum',
            incubation_time: 'Time'
        };

        const labels = Object.keys(sensitivity).map(k => labelMap[k] || k);
        const values = Object.values(sensitivity);

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'radar',
            data: {
                labels,
                datasets: [{
                    label: 'Sensitivity',
                    data: values,
                    backgroundColor: 'rgba(99, 102, 241, 0.15)',
                    borderColor: colors.primary,
                    borderWidth: 2,
                    pointBackgroundColor: colors.primaryLight,
                    pointBorderColor: 'white',
                    pointBorderWidth: 1,
                    pointRadius: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (item) => `Sensitivity: ${(item.raw * 100).toFixed(0)}%`
                        }
                    }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 1,
                        ticks: {
                            stepSize: 0.2,
                            font: { size: 9 },
                            backdropColor: 'transparent'
                        },
                        grid: { color: 'rgba(99, 102, 241, 0.1)' },
                        pointLabels: { font: { size: 10, weight: '500' } },
                        angleLines: { color: 'rgba(99, 102, 241, 0.1)' }
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // ---- MODEL COMPARISON CHART ----
    function renderModelComparisonChart(canvasId, metrics) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['R² Score', 'RMSE', 'MAE'],
                datasets: [
                    {
                        label: 'Random Forest',
                        data: [metrics.rf.r2, metrics.rf.rmse, metrics.rf.mae],
                        backgroundColor: 'rgba(16, 185, 129, 0.6)',
                        borderColor: colors.success,
                        borderWidth: 1,
                        borderRadius: 6
                    },
                    {
                        label: 'XGBoost',
                        data: [metrics.xgb.r2, metrics.xgb.rmse, metrics.xgb.mae],
                        backgroundColor: 'rgba(245, 158, 11, 0.6)',
                        borderColor: colors.warning,
                        borderWidth: 1,
                        borderRadius: 6
                    },
                    {
                        label: 'Neural Network',
                        data: [metrics.nn.r2, metrics.nn.rmse, metrics.nn.mae],
                        backgroundColor: 'rgba(139, 92, 246, 0.6)',
                        borderColor: colors.tertiary,
                        borderWidth: 1,
                        borderRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top', align: 'end' },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: { grid: { display: false } },
                    y: {
                        grid: { color: 'rgba(99, 102, 241, 0.05)' },
                        beginAtZero: true
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // ---- CROSS-VALIDATION CHART ----
    function renderCVChart(canvasId, metrics) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        const folds = ['Fold 1', 'Fold 2', 'Fold 3', 'Fold 4', 'Fold 5'];

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'line',
            data: {
                labels: folds,
                datasets: [
                    {
                        label: 'Random Forest',
                        data: metrics.rf.cv_scores,
                        borderColor: colors.success,
                        backgroundColor: 'rgba(16, 185, 129, 0.1)',
                        fill: false,
                        tension: 0.3,
                        borderWidth: 2.5,
                        pointRadius: 5,
                        pointBackgroundColor: colors.success,
                        pointBorderColor: 'white',
                        pointBorderWidth: 2
                    },
                    {
                        label: 'XGBoost',
                        data: metrics.xgb.cv_scores,
                        borderColor: colors.warning,
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        fill: false,
                        tension: 0.3,
                        borderWidth: 2.5,
                        pointRadius: 5,
                        pointBackgroundColor: colors.warning,
                        pointBorderColor: 'white',
                        pointBorderWidth: 2
                    },
                    {
                        label: 'Neural Network',
                        data: metrics.nn.cv_scores,
                        borderColor: colors.tertiary,
                        backgroundColor: 'rgba(139, 92, 246, 0.1)',
                        fill: false,
                        tension: 0.3,
                        borderWidth: 2.5,
                        pointRadius: 5,
                        pointBackgroundColor: colors.tertiary,
                        pointBorderColor: 'white',
                        pointBorderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top', align: 'end' },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8,
                        callbacks: {
                            label: (item) => `${item.dataset.label}: R² = ${item.raw.toFixed(3)}`
                        }
                    }
                },
                scales: {
                    x: { grid: { color: 'rgba(99, 102, 241, 0.05)' } },
                    y: {
                        grid: { color: 'rgba(99, 102, 241, 0.05)' },
                        title: { display: true, text: 'R² Score', font: { size: 11 } },
                        suggestedMin: 0.88,
                        suggestedMax: 0.96
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // ---- RESIDUALS CHART ----
    function renderResidualsChart(canvasId, data, organism) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        // Generate simulated residuals
        const sampleSize = Math.min(100, data.length);
        const sampled = data.slice(0, sampleSize);
        const points = sampled.map(d => {
            const predicted = d.biomass_yield + (Math.random() - 0.5) * 2;
            return {
                x: predicted,
                y: d.biomass_yield - predicted
            };
        });

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: 'Residuals',
                    data: points,
                    backgroundColor: 'rgba(99, 102, 241, 0.4)',
                    borderColor: 'rgba(99, 102, 241, 0.6)',
                    borderWidth: 1,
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
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8
                    },
                    annotation: {
                        annotations: {
                            line1: {
                                type: 'line',
                                yMin: 0,
                                yMax: 0,
                                borderColor: 'rgba(239, 68, 68, 0.5)',
                                borderWidth: 1.5,
                                borderDash: [5, 5]
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'Predicted', font: { size: 11 } },
                        grid: { color: 'rgba(99, 102, 241, 0.05)' }
                    },
                    y: {
                        title: { display: true, text: 'Residual', font: { size: 11 } },
                        grid: { color: 'rgba(99, 102, 241, 0.05)' }
                    }
                }
            }
        });

        // Draw zero line manually
        const chart = chartInstances[canvasId];
        const origDraw = chart.draw.bind(chart);
        chart.draw = function() {
            origDraw();
            const yScale = chart.scales.y;
            const xScale = chart.scales.x;
            const ctxDraw = chart.ctx;
            const yZero = yScale.getPixelForValue(0);
            ctxDraw.save();
            ctxDraw.beginPath();
            ctxDraw.moveTo(xScale.left, yZero);
            ctxDraw.lineTo(xScale.right, yZero);
            ctxDraw.strokeStyle = 'rgba(239, 68, 68, 0.4)';
            ctxDraw.lineWidth = 1.5;
            ctxDraw.setLineDash([5, 5]);
            ctxDraw.stroke();
            ctxDraw.restore();
        };

        return chart;
    }

    // ---- EXPERIMENT COMPARISON CHART ----
    function renderExpComparisonChart(canvasId, experiments) {
        const ctx = document.getElementById(canvasId);
        if (!ctx) return;

        if (chartInstances[canvasId]) {
            chartInstances[canvasId].destroy();
        }

        const labels = experiments.map(e => e.name.length > 18 ? e.name.substring(0, 18) + '...' : e.name);

        chartInstances[canvasId] = new Chart(ctx, {
            type: 'bar',
            data: {
                labels,
                datasets: [
                    {
                        label: 'Biomass (g/L)',
                        data: experiments.map(e => e.results.biomass_yield),
                        backgroundColor: 'rgba(16, 185, 129, 0.6)',
                        borderColor: colors.success,
                        borderWidth: 1,
                        borderRadius: 4
                    },
                    {
                        label: 'Product (g/L)',
                        data: experiments.map(e => e.results.product_titer),
                        backgroundColor: 'rgba(99, 102, 241, 0.6)',
                        borderColor: colors.primary,
                        borderWidth: 1,
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top', align: 'end' },
                    tooltip: {
                        backgroundColor: 'rgba(17, 24, 39, 0.95)',
                        borderColor: 'rgba(99, 102, 241, 0.2)',
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 8
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { font: { size: 10 } }
                    },
                    y: {
                        grid: { color: 'rgba(99, 102, 241, 0.05)' },
                        beginAtZero: true,
                        title: { display: true, text: 'Concentration (g/L)', font: { size: 11 } }
                    }
                }
            }
        });

        return chartInstances[canvasId];
    }

    // Destroy all charts
    function destroyAll() {
        for (const key of Object.keys(chartInstances)) {
            if (chartInstances[key]) {
                chartInstances[key].destroy();
                delete chartInstances[key];
            }
        }
    }

    return {
        renderKineticsChart,
        renderParamDistChart,
        renderFeatureImportanceChart,
        renderScatterChart,
        renderCorrelationChart,
        renderSensitivityChart,
        renderModelComparisonChart,
        renderCVChart,
        renderResidualsChart,
        renderExpComparisonChart,
        destroyAll,
        colors
    };
})();
