/* =============================================
   InSilico BioAssist — Main Application
   Navigation, data loading, page orchestration
   ============================================= */

const App = (() => {
    // State
    let currentOrganism = 'yeast';
    let currentPage = 'dashboard';
    let datasets = { yeast: null, ecoli: null };
    let experiments = [];
    let tablePage = 1;
    const tablePageSize = 20;

    // ---- INIT ----
    function init() {
        loadDatasets();
        loadExperiments();
        bindNavigation();
        bindSettings();
        bindExplorer();
        bindOrganismSwitch();
        Optimizer.init();
        renderDashboard();
        checkBackendStatus();

        // Animate metric cards on load
        setTimeout(() => {
            document.querySelectorAll('.metric-card').forEach((card, i) => {
                card.style.opacity = '0';
                card.style.transform = 'translateY(20px)';
                setTimeout(() => {
                    card.style.transition = 'all 0.5s cubic-bezier(0.16, 1, 0.3, 1)';
                    card.style.opacity = '1';
                    card.style.transform = 'translateY(0)';
                }, i * 100);
            });
        }, 100);
    }

    // ---- DATA ----
    function loadDatasets() {
        datasets.yeast = BioData.generateYeastData(500);
        datasets.ecoli = BioData.generateEcoliData(500);
    }

    function loadExperiments() {
        const stored = localStorage.getItem('bioassist_experiments');
        if (stored) {
            experiments = JSON.parse(stored);
        }
        // Add sample experiments if empty
        if (experiments.length === 0) {
            experiments = BioData.getSampleExperiments();
            localStorage.setItem('bioassist_experiments', JSON.stringify(experiments));
        }
    }

    // ---- NAVIGATION ----
    function bindNavigation() {
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.dataset.page;
                navigateTo(page);
            });
        });

        // View all links
        document.querySelectorAll('.view-all').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                navigateTo(link.dataset.page);
            });
        });

        // Mobile menu toggle
        const menuToggle = document.getElementById('menuToggle');
        const sidebar = document.getElementById('sidebar');
        if (menuToggle) {
            menuToggle.addEventListener('click', () => {
                sidebar.classList.toggle('open');
            });
        }

        // Close sidebar on page click (mobile)
        document.getElementById('mainContent').addEventListener('click', () => {
            sidebar.classList.remove('open');
        });

        // New experiment button
        const btnNew = document.getElementById('btnNewExperiment');
        if (btnNew) {
            btnNew.addEventListener('click', () => navigateTo('optimizer'));
        }
    }

    function navigateTo(page) {
        currentPage = page;

        // Update nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.page === page);
        });

        // Update pages
        document.querySelectorAll('.page').forEach(p => {
            p.classList.remove('active');
        });
        const pageEl = document.getElementById(`page-${page}`);
        if (pageEl) {
            pageEl.classList.add('active');
        }

        // Update topbar
        const titles = {
            dashboard: ['Dashboard', 'Bioprocess performance overview'],
            optimizer: ['Parameter Optimizer', 'ML-powered process optimization'],
            explorer: ['Data Explorer', 'Explore bioprocess datasets'],
            models: ['Model Insights', 'Machine learning model performance'],
            experiments: ['Experiments', 'Track and compare experiments']
        };

        const [title, subtitle] = titles[page] || ['Dashboard', ''];
        document.getElementById('pageTitle').textContent = title;
        document.getElementById('pageSubtitle').textContent = subtitle;

        // Render page content
        switch (page) {
            case 'dashboard': renderDashboard(); break;
            case 'explorer': renderExplorer(); break;
            case 'models': renderModels(); break;
            case 'experiments': renderExperiments(); break;
        }
    }

    // ---- DASHBOARD ----
    function renderDashboard() {
        const organism = currentOrganism;
        const dataset = datasets[organism];
        if (!dataset) return;

        // Time course
        const defaultParams = organism === 'yeast'
            ? { temperature: 30, ph: 5.0, substrate_conc: 80, inoculum_size: 5 }
            : { temperature: 37, ph: 7.0, substrate_conc: 60, inoculum_size: 5 };

        const timeCourse = BioData.generateTimeCourse(defaultParams, organism);
        BioCharts.renderKineticsChart('kineticsChart', timeCourse, 'growth');

        // Kinetic chart mode toggles
        document.querySelectorAll('[data-kinetic]').forEach(chip => {
            chip.addEventListener('click', () => {
                document.querySelectorAll('[data-kinetic]').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                BioCharts.renderKineticsChart('kineticsChart', timeCourse, chip.dataset.kinetic);
            });
        });

        // Parameter distribution
        const paramSelect = document.getElementById('paramDistSelect');
        renderParamDist(dataset.data, paramSelect.value);
        paramSelect.addEventListener('change', () => {
            renderParamDist(dataset.data, paramSelect.value);
        });

        // Feature importance
        const features = BioData.getFeatureImportance(organism);
        BioCharts.renderFeatureImportanceChart('featureImportanceChart', features);

        // Recent experiments
        renderRecentExperiments();

        // Update metrics
        updateDashboardMetrics(dataset.data, organism);
    }

    function renderParamDist(data, param) {
        const paramMap = {
            temperature: 'temperature',
            ph: 'ph',
            do: 'dissolved_oxygen',
            agitation: 'agitation_speed'
        };
        BioCharts.renderParamDistChart('paramDistChart', data, paramMap[param] || param);
    }

    function updateDashboardMetrics(data, organism) {
        const stats = BioData.columnStats(data, 'biomass_yield');
        const growthStats = BioData.columnStats(data, 'growth_rate');
        const prodStats = BioData.columnStats(data, 'productivity');
        const metrics = BioData.getModelMetrics(organism);

        document.getElementById('metricYield').textContent = `${stats.mean.toFixed(1)} g/L`;
        document.getElementById('metricGrowth').textContent = `${growthStats.mean.toFixed(2)} h⁻¹`;
        document.getElementById('metricProductivity').textContent = `${prodStats.mean.toFixed(2)} g/L/h`;
        document.getElementById('metricAccuracy').textContent = metrics.xgb.r2.toFixed(3);
    }

    function renderRecentExperiments() {
        const container = document.getElementById('recentExperiments');
        if (!container) return;

        container.innerHTML = '';
        const recent = experiments.slice(0, 5);

        recent.forEach(exp => {
            const item = document.createElement('div');
            item.className = 'experiment-item';
            item.innerHTML = `
                <div class="exp-organism-icon ${exp.organism}">
                    <i class="fas ${exp.organism === 'yeast' ? 'fa-bread-slice' : 'fa-bacterium'}"></i>
                </div>
                <div class="exp-details">
                    <div class="exp-name">${exp.name}</div>
                    <div class="exp-date">${exp.date}</div>
                </div>
                <div class="exp-yield">${exp.results.biomass_yield} g/L</div>
            `;
            item.addEventListener('click', () => navigateTo('experiments'));
            container.appendChild(item);
        });
    }

    // ---- DATA EXPLORER ----
    function bindExplorer() {
        // Dataset tabs
        document.querySelectorAll('.dataset-tabs .tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.dataset-tabs .tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');

                const ds = tab.dataset.dataset;
                const uploadSection = document.getElementById('uploadSection');
                const explorerGrid = document.querySelector('.explorer-grid');

                if (ds === 'custom') {
                    uploadSection.classList.remove('hidden');
                    explorerGrid.style.display = 'none';
                } else {
                    uploadSection.classList.add('hidden');
                    explorerGrid.style.display = '';
                    currentOrganism = ds === 'ecoli' ? 'ecoli' : 'yeast';
                    renderExplorer();
                }
            });
        });

        // Scatter plot controls
        const scatterX = document.getElementById('scatterX');
        const scatterY = document.getElementById('scatterY');
        if (scatterX) scatterX.addEventListener('change', () => renderExplorerScatter());
        if (scatterY) scatterY.addEventListener('change', () => renderExplorerScatter());

        // Pagination
        const btnPrev = document.getElementById('btnPrevPage');
        const btnNext = document.getElementById('btnNextPage');
        if (btnPrev) btnPrev.addEventListener('click', () => { tablePage = Math.max(1, tablePage - 1); renderDataTable(); });
        if (btnNext) btnNext.addEventListener('click', () => { tablePage++; renderDataTable(); });

        // CSV Download
        const btnCSV = document.getElementById('btnDownloadCSV');
        if (btnCSV) btnCSV.addEventListener('click', downloadCSV);

        // File upload
        const uploadZone = document.getElementById('uploadZone');
        const fileInput = document.getElementById('fileInput');
        if (uploadZone) {
            uploadZone.addEventListener('click', () => fileInput.click());
            uploadZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                uploadZone.style.borderColor = '#6366f1';
            });
            uploadZone.addEventListener('dragleave', () => {
                uploadZone.style.borderColor = '';
            });
            uploadZone.addEventListener('drop', (e) => {
                e.preventDefault();
                uploadZone.style.borderColor = '';
                const file = e.dataTransfer.files[0];
                if (file) handleFileUpload(file);
            });
        }
        if (fileInput) {
            fileInput.addEventListener('change', () => {
                if (fileInput.files[0]) handleFileUpload(fileInput.files[0]);
            });
        }
    }

    function renderExplorer() {
        const dataset = datasets[currentOrganism];
        if (!dataset) return;

        // Stats
        document.getElementById('statRows').textContent = `${dataset.data.length} samples`;
        document.getElementById('statCols').textContent = '8 features';
        document.getElementById('statTargets').textContent = '4 targets';

        // Correlation
        const allCols = dataset.columns.slice(0, 8); // features only for cleaner display
        const corrMatrix = BioData.correlationMatrix(dataset.data, allCols);
        BioCharts.renderCorrelationChart('correlationChart', corrMatrix, allCols);

        // Scatter
        renderExplorerScatter();

        // Table
        tablePage = 1;
        renderDataTable();
    }

    function renderExplorerScatter() {
        const dataset = datasets[currentOrganism];
        if (!dataset) return;

        const xKey = document.getElementById('scatterX').value;
        const yKey = document.getElementById('scatterY').value;
        BioCharts.renderScatterChart('scatterChart', dataset.data, xKey, yKey);
    }

    function renderDataTable() {
        const dataset = datasets[currentOrganism];
        if (!dataset) return;

        const head = document.getElementById('dataTableHead');
        const body = document.getElementById('dataTableBody');

        // Headers
        const headerLabels = {
            temperature: 'Temp (°C)', ph: 'pH', dissolved_oxygen: 'DO₂ (%)',
            agitation_speed: 'Agit. (RPM)', feed_rate: 'Feed (g/L/h)',
            substrate_conc: 'Subst. (g/L)', inoculum_size: 'Inoc. (%)',
            incubation_time: 'Time (h)', biomass_yield: 'Biomass (g/L)',
            product_titer: 'Product (g/L)', growth_rate: 'μ (h⁻¹)',
            productivity: 'Prod. (g/L/h)'
        };

        head.innerHTML = '<tr>' + dataset.columns.map(c =>
            `<th>${headerLabels[c] || c}</th>`
        ).join('') + '</tr>';

        // Body
        const totalPages = Math.ceil(dataset.data.length / tablePageSize);
        tablePage = Math.min(tablePage, totalPages);
        const start = (tablePage - 1) * tablePageSize;
        const pageData = dataset.data.slice(start, start + tablePageSize);

        body.innerHTML = pageData.map(row =>
            '<tr>' + dataset.columns.map(c => `<td>${row[c]}</td>`).join('') + '</tr>'
        ).join('');

        document.getElementById('pageInfo').textContent = `Page ${tablePage} of ${totalPages}`;
    }

    function downloadCSV() {
        const dataset = datasets[currentOrganism];
        if (!dataset) return;

        const headers = dataset.columns.join(',');
        const rows = dataset.data.map(row =>
            dataset.columns.map(c => row[c]).join(',')
        ).join('\n');

        const csv = headers + '\n' + rows;
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `insilico_${currentOrganism}_dataset.csv`;
        a.click();
        URL.revokeObjectURL(url);

        showToast('Dataset exported as CSV.', 'success');
    }

    function handleFileUpload(file) {
        if (!file.name.endsWith('.csv')) {
            showToast('Please upload a CSV file.', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target.result;
                const lines = text.trim().split('\n');
                const headers = lines[0].split(',').map(h => h.trim());
                const data = lines.slice(1).map(line => {
                    const values = line.split(',');
                    const row = {};
                    headers.forEach((h, i) => {
                        row[h] = isNaN(values[i]) ? values[i] : parseFloat(values[i]);
                    });
                    return row;
                });

                datasets.custom = { data, columns: headers };
                showToast(`Loaded ${data.length} records from ${file.name}`, 'success');

                // Switch to explorer view
                document.getElementById('uploadSection').classList.add('hidden');
                document.querySelector('.explorer-grid').style.display = '';

                // Render with custom data
                currentOrganism = 'custom';
                renderExplorer();
            } catch (err) {
                showToast('Error parsing CSV file.', 'error');
            }
        };
        reader.readAsText(file);
    }

    // ---- MODEL INSIGHTS ----
    function renderModels() {
        const metrics = BioData.getModelMetrics(currentOrganism);
        const dataset = datasets[currentOrganism === 'custom' ? 'yeast' : currentOrganism];

        BioCharts.renderModelComparisonChart('modelComparisonChart', metrics);
        BioCharts.renderCVChart('cvChart', metrics);
        BioCharts.renderResidualsChart('residualsChart', dataset.data, currentOrganism);

        // Update model card values
        document.getElementById('rfR2').textContent = metrics.rf.r2;
        document.getElementById('rfRMSE').textContent = metrics.rf.rmse;
        document.getElementById('rfMAE').textContent = metrics.rf.mae;
        document.getElementById('xgbR2').textContent = metrics.xgb.r2;
        document.getElementById('xgbRMSE').textContent = metrics.xgb.rmse;
        document.getElementById('xgbMAE').textContent = metrics.xgb.mae;
        document.getElementById('nnR2').textContent = metrics.nn.r2;
        document.getElementById('nnRMSE').textContent = metrics.nn.rmse;
        document.getElementById('nnMAE').textContent = metrics.nn.mae;
    }

    // ---- EXPERIMENTS ----
    function renderExperiments() {
        const container = document.getElementById('experimentsList');
        if (!container) return;

        // Get filter values
        const filterOrg = document.getElementById('expFilterOrganism').value;
        const filterSort = document.getElementById('expFilterSort').value;

        let filtered = [...experiments];

        // Filter by organism
        if (filterOrg !== 'all') {
            filtered = filtered.filter(e => e.organism === filterOrg);
        }

        // Sort
        switch (filterSort) {
            case 'newest':
                filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
                break;
            case 'yield_desc':
                filtered.sort((a, b) => b.results.biomass_yield - a.results.biomass_yield);
                break;
            case 'yield_asc':
                filtered.sort((a, b) => a.results.biomass_yield - b.results.biomass_yield);
                break;
        }

        container.innerHTML = '';

        if (filtered.length === 0) {
            container.innerHTML = `
                <div class="results-placeholder" style="grid-column: 1 / -1; padding: 40px;">
                    <div class="placeholder-icon"><i class="fas fa-flask"></i></div>
                    <h4>No Experiments Found</h4>
                    <p>Run an optimization to create your first experiment.</p>
                </div>
            `;
            return;
        }

        filtered.forEach(exp => {
            const card = document.createElement('div');
            card.className = 'exp-card';
            card.innerHTML = `
                <div class="exp-card-header">
                    <div>
                        <div class="exp-card-title">${exp.name}</div>
                        <div class="exp-card-org">
                            <i class="fas ${exp.organism === 'yeast' ? 'fa-bread-slice' : 'fa-bacterium'}"></i>
                            ${exp.organism === 'yeast' ? 'S. cerevisiae' : 'E. coli'}
                        </div>
                    </div>
                    <div class="exp-card-date">${exp.date}</div>
                </div>
                <div class="exp-card-metrics">
                    <div class="exp-card-metric">
                        <div class="exp-card-metric-label">Biomass</div>
                        <div class="exp-card-metric-value">${exp.results.biomass_yield}</div>
                    </div>
                    <div class="exp-card-metric">
                        <div class="exp-card-metric-label">Product</div>
                        <div class="exp-card-metric-value">${exp.results.product_titer}</div>
                    </div>
                    <div class="exp-card-metric">
                        <div class="exp-card-metric-label">Growth Rate</div>
                        <div class="exp-card-metric-value">${exp.results.growth_rate}</div>
                    </div>
                    <div class="exp-card-metric">
                        <div class="exp-card-metric-label">Productivity</div>
                        <div class="exp-card-metric-value">${exp.results.productivity}</div>
                    </div>
                </div>
                ${exp.params ? `
                <div class="exp-card-params">
                    ${exp.params.temperature ? `<span class="param-tag">T: ${exp.params.temperature}°C</span>` : ''}
                    ${exp.params.ph ? `<span class="param-tag">pH: ${exp.params.ph}</span>` : ''}
                    ${exp.params.dissolved_oxygen ? `<span class="param-tag">DO₂: ${exp.params.dissolved_oxygen}%</span>` : ''}
                    ${exp.params.substrate_conc ? `<span class="param-tag">S: ${exp.params.substrate_conc} g/L</span>` : ''}
                </div>` : ''}
            `;
            container.appendChild(card);
        });

        // Comparison chart
        BioCharts.renderExpComparisonChart('expComparisonChart', filtered);

        // Bind filters
        document.getElementById('expFilterOrganism').onchange = renderExperiments;
        document.getElementById('expFilterSort').onchange = renderExperiments;
    }

    // ---- ORGANISM SWITCH ----
    function bindOrganismSwitch() {
        const select = document.getElementById('organismSelect');
        if (select) {
            select.addEventListener('change', () => {
                currentOrganism = select.value;
                showToast(`Switched to ${currentOrganism === 'yeast' ? 'S. cerevisiae' : 'E. coli'} model.`, 'info');
                // Re-render current page
                navigateTo(currentPage);
            });
        }
    }

    // ---- SETTINGS ----
    function bindSettings() {
        const settingsBtn = document.getElementById('settingsBtn');
        const modal = document.getElementById('settingsModal');
        const closeBtn = document.getElementById('closeSettings');

        if (settingsBtn) {
            settingsBtn.addEventListener('click', () => {
                modal.classList.remove('hidden');
            });
        }

        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                modal.classList.add('hidden');
            });
        }

        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.classList.add('hidden');
            });
        }

        // Theme toggle
        document.querySelectorAll('.theme-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                // Theme implementation placeholder
                showToast(`${btn.dataset.theme === 'dark' ? 'Dark' : 'Light'} theme selected.`, 'info');
            });
        });
    }

    // ---- BACKEND STATUS ----
    function checkBackendStatus() {
        const dot = document.getElementById('backendStatus');
        const text = document.getElementById('backendStatusText');

        // Simulate standalone mode (no backend required for frontend demo)
        setTimeout(() => {
            dot.classList.add('online');
            dot.classList.remove('offline');
            text.textContent = 'Local Mode';
        }, 1500);
    }

    // ---- TOAST ----
    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="fas ${icons[type]} toast-icon"></i>
            <span class="toast-message">${message}</span>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    return {
        init,
        showToast,
        navigateTo,
        renderExperiments
    };
})();

// Initialize the app when DOM is ready
document.addEventListener('DOMContentLoaded', App.init);
