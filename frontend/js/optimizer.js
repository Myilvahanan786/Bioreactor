/* =============================================
   InSilico BioAssist — Optimizer Module
   Handles parameter optimization logic
   ============================================= */

const Optimizer = (() => {
    let currentResults = null;
    let isOptimizing = false;

    function init() {
        bindSliders();
        bindButtons();
    }

    function bindSliders() {
        const sliders = document.querySelectorAll('.param-slider');
        sliders.forEach(slider => {
            const valInput = document.getElementById(slider.id + 'Val');
            if (valInput) {
                slider.addEventListener('input', () => {
                    valInput.value = slider.value;
                    updateSliderTrack(slider);
                });
                valInput.addEventListener('input', () => {
                    slider.value = valInput.value;
                    updateSliderTrack(slider);
                });
                // Initialize track
                updateSliderTrack(slider);
            }
        });
    }

    function updateSliderTrack(slider) {
        const min = parseFloat(slider.min);
        const max = parseFloat(slider.max);
        const val = parseFloat(slider.value);
        const pct = ((val - min) / (max - min)) * 100;
        slider.style.background = `linear-gradient(to right, #6366f1 0%, #06b6d4 ${pct}%, #1a2035 ${pct}%, #1a2035 100%)`;
    }

    function bindButtons() {
        const btnOptimize = document.getElementById('btnOptimize');
        const btnReset = document.getElementById('btnReset');
        const btnSave = document.getElementById('btnSaveExperiment');

        if (btnOptimize) {
            btnOptimize.addEventListener('click', runOptimization);
        }

        if (btnReset) {
            btnReset.addEventListener('click', resetParameters);
        }

        if (btnSave) {
            btnSave.addEventListener('click', saveExperiment);
        }
    }

    function getCurrentParams() {
        return {
            temperature: parseFloat(document.getElementById('paramTemp').value),
            ph: parseFloat(document.getElementById('paramPH').value),
            dissolved_oxygen: parseFloat(document.getElementById('paramDO').value),
            agitation_speed: parseFloat(document.getElementById('paramAgitation').value),
            feed_rate: parseFloat(document.getElementById('paramFeed').value),
            substrate_conc: parseFloat(document.getElementById('paramSubstrate').value),
            inoculum_size: parseFloat(document.getElementById('paramInoculum').value),
            incubation_time: parseFloat(document.getElementById('paramTime').value)
        };
    }

    async function runOptimization() {
        if (isOptimizing) return;
        isOptimizing = true;

        const btn = document.getElementById('btnOptimize');
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<div class="loading-spinner" style="width:20px;height:20px;margin:0;border-width:2px;"></div> Optimizing...';
        btn.style.pointerEvents = 'none';

        const params = getCurrentParams();
        const organism = document.getElementById('organismSelect').value;

        // Simulate processing delay
        await new Promise(resolve => setTimeout(resolve, 1500));

        currentResults = BioData.optimizeParameters(params, organism);

        displayResults(currentResults);

        btn.innerHTML = originalHTML;
        btn.style.pointerEvents = '';
        isOptimizing = false;

        // Show toast
        App.showToast('Optimization complete! Review recommendations below.', 'success');
    }

    function displayResults(results) {
        const placeholder = document.getElementById('resultsPlaceholder');
        const content = document.getElementById('resultsContent');

        placeholder.style.display = 'none';
        content.classList.remove('hidden');

        // Animate values
        animateValue('resultBiomass', results.predicted.biomass_yield);
        animateValue('resultProduct', results.predicted.product_titer);
        animateValue('resultGrowth', results.predicted.growth_rate);
        animateValue('resultProductivity', results.predicted.productivity);

        // Adjustments
        const adjList = document.getElementById('adjustmentsList');
        adjList.innerHTML = '';
        results.adjustments.forEach(adj => {
            const item = document.createElement('div');
            item.className = 'adjustment-item';
            item.innerHTML = `
                <span class="adj-name">${adj.name}</span>
                <span class="adj-change ${adj.change}">${adj.changeText}</span>
            `;
            adjList.appendChild(item);
        });

        // Confidence
        const fill = document.querySelector('#confidenceBar .confidence-fill');
        const valueEl = document.getElementById('confidenceValue');
        setTimeout(() => {
            fill.style.width = `${results.confidence}%`;
            valueEl.textContent = `${results.confidence}%`;
        }, 100);

        // Sensitivity radar
        BioCharts.renderSensitivityChart('sensitivityChart', results.sensitivity);

        // Scroll to results
        content.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function animateValue(elementId, targetVal) {
        const el = document.getElementById(elementId);
        if (!el) return;

        const duration = 800;
        const start = 0;
        const startTime = performance.now();

        function step(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            const current = start + (targetVal - start) * eased;
            el.textContent = current.toFixed(targetVal < 1 ? 4 : 2);

            if (progress < 1) {
                requestAnimationFrame(step);
            }
        }

        requestAnimationFrame(step);
    }

    function resetParameters() {
        const defaults = {
            paramTemp: 30, paramPH: 6.5, paramDO: 30,
            paramAgitation: 250, paramFeed: 2.0, paramSubstrate: 50,
            paramInoculum: 5, paramTime: 24
        };

        for (const [id, val] of Object.entries(defaults)) {
            const slider = document.getElementById(id);
            const numInput = document.getElementById(id + 'Val');
            if (slider) {
                slider.value = val;
                updateSliderTrack(slider);
            }
            if (numInput) numInput.value = val;
        }

        // Hide results
        const placeholder = document.getElementById('resultsPlaceholder');
        const content = document.getElementById('resultsContent');
        placeholder.style.display = '';
        content.classList.add('hidden');

        currentResults = null;
        App.showToast('Parameters reset to defaults.', 'info');
    }

    function saveExperiment() {
        if (!currentResults) return;

        const params = getCurrentParams();
        const organism = document.getElementById('organismSelect').value;
        const orgName = organism === 'yeast' ? 'S. cerevisiae' : 'E. coli';

        const experiment = {
            id: 'EXP-' + String(Date.now()).slice(-3),
            name: `${orgName} Optimization`,
            organism: organism,
            date: new Date().toISOString().split('T')[0],
            params: params,
            results: currentResults.predicted
        };

        // Add to experiments list
        const experiments = JSON.parse(localStorage.getItem('bioassist_experiments') || '[]');
        experiments.unshift(experiment);
        localStorage.setItem('bioassist_experiments', JSON.stringify(experiments));

        App.showToast(`Experiment ${experiment.id} saved successfully!`, 'success');
        
        // Refresh experiments page if needed
        if (typeof App.renderExperiments === 'function') {
            App.renderExperiments();
        }
    }

    return {
        init,
        getCurrentParams,
        runOptimization,
        resetParameters,
        currentResults: () => currentResults
    };
})();
