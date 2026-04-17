/* =============================================
   InSilico BioAssist — Synthetic Data Module
   Generates realistic bioprocess datasets
   for yeast and E. coli models
   ============================================= */

const BioData = (() => {
    // Seeded random for reproducibility
    let seed = 42;
    function seededRandom() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    }

    function gaussian(mean, std) {
        const u1 = seededRandom();
        const u2 = seededRandom();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        return mean + std * z;
    }

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    // Monod kinetics: μ = μ_max * S / (K_s + S)
    function monod(S, muMax, Ks) {
        return muMax * S / (Ks + S);
    }

    // Temperature factor: Gaussian around optimal
    function tempFactor(T, Topt, sigma) {
        return Math.exp(-0.5 * Math.pow((T - Topt) / sigma, 2));
    }

    // pH factor: Gaussian around optimal
    function phFactor(pH, pHopt, sigma) {
        return Math.exp(-0.5 * Math.pow((pH - pHopt) / sigma, 2));
    }

    // --- Yeast (S. cerevisiae) Model ---
    function generateYeastData(n = 500) {
        seed = 42;
        const data = [];
        const columns = [
            'temperature', 'ph', 'dissolved_oxygen', 'agitation_speed',
            'feed_rate', 'substrate_conc', 'inoculum_size', 'incubation_time',
            'biomass_yield', 'product_titer', 'growth_rate', 'productivity'
        ];

        for (let i = 0; i < n; i++) {
            // Input parameters with realistic distributions
            const temp = clamp(gaussian(30, 4), 20, 42);
            const ph = clamp(gaussian(5.5, 0.8), 4.0, 8.0);
            const DO = clamp(gaussian(30, 15), 10, 100);
            const agitation = clamp(gaussian(300, 150), 100, 1000);
            const feedRate = clamp(gaussian(2.5, 1.5), 0.1, 10);
            const substrate = clamp(gaussian(80, 40), 5, 200);
            const inoculum = clamp(gaussian(8, 4), 1, 20);
            const time = clamp(gaussian(36, 12), 2, 72);

            // Yeast optimal conditions
            const tFac = tempFactor(temp, 30, 5);
            const pFac = phFactor(ph, 5.0, 1.2);
            const doFac = 1 - Math.exp(-DO / 25);
            const agFac = Math.min(1, agitation / 350);

            // Growth rate
            const muMax = 0.45 * tFac * pFac * doFac;
            const mu = monod(substrate, muMax, 15) * (0.9 + 0.1 * seededRandom());
            const growthRate = clamp(mu + gaussian(0, 0.02), 0.05, 0.55);

            // Biomass yield (g/L)
            const biomassBase = substrate * 0.12 * tFac * pFac * doFac * agFac;
            const timeFac = 1 - Math.exp(-time / 20);
            const biomassYield = clamp(
                biomassBase * timeFac * (inoculum / 10 + 0.5) + gaussian(0, 0.8),
                0.5, 35
            );

            // Product titer (ethanol for yeast, g/L)
            const productBase = substrate * 0.42 * tFac * pFac;
            const productTiter = clamp(
                productBase * timeFac * (feedRate / 3 + 0.3) + gaussian(0, 2),
                0.1, 90
            );

            // Volumetric productivity
            const productivity = clamp(productTiter / Math.max(time, 1) + gaussian(0, 0.05), 0.01, 3);

            data.push({
                temperature: +temp.toFixed(1),
                ph: +ph.toFixed(2),
                dissolved_oxygen: +DO.toFixed(1),
                agitation_speed: Math.round(agitation),
                feed_rate: +feedRate.toFixed(2),
                substrate_conc: +substrate.toFixed(1),
                inoculum_size: +inoculum.toFixed(1),
                incubation_time: +time.toFixed(1),
                biomass_yield: +biomassYield.toFixed(2),
                product_titer: +productTiter.toFixed(2),
                growth_rate: +growthRate.toFixed(4),
                productivity: +productivity.toFixed(3)
            });
        }

        return { data, columns };
    }

    // --- E. coli Model ---
    function generateEcoliData(n = 500) {
        seed = 123;
        const data = [];
        const columns = [
            'temperature', 'ph', 'dissolved_oxygen', 'agitation_speed',
            'feed_rate', 'substrate_conc', 'inoculum_size', 'incubation_time',
            'biomass_yield', 'product_titer', 'growth_rate', 'productivity'
        ];

        for (let i = 0; i < n; i++) {
            const temp = clamp(gaussian(37, 3), 20, 42);
            const ph = clamp(gaussian(7.0, 0.5), 4.0, 8.0);
            const DO = clamp(gaussian(40, 18), 10, 100);
            const agitation = clamp(gaussian(400, 150), 100, 1000);
            const feedRate = clamp(gaussian(3.0, 1.8), 0.1, 10);
            const substrate = clamp(gaussian(60, 30), 5, 200);
            const inoculum = clamp(gaussian(5, 3), 1, 20);
            const time = clamp(gaussian(24, 10), 2, 72);

            // E. coli optimal conditions
            const tFac = tempFactor(temp, 37, 4);
            const pFac = phFactor(ph, 7.0, 0.8);
            const doFac = 1 - Math.exp(-DO / 30);
            const agFac = Math.min(1, agitation / 400);

            const muMax = 0.65 * tFac * pFac * doFac;
            const mu = monod(substrate, muMax, 10) * (0.9 + 0.1 * seededRandom());
            const growthRate = clamp(mu + gaussian(0, 0.03), 0.05, 0.75);

            const biomassBase = substrate * 0.15 * tFac * pFac * doFac * agFac;
            const timeFac = 1 - Math.exp(-time / 15);
            const biomassYield = clamp(
                biomassBase * timeFac * (inoculum / 8 + 0.4) + gaussian(0, 1),
                0.5, 40
            );

            // Recombinant protein (g/L)
            const productBase = substrate * 0.08 * tFac * pFac;
            const inductionFac = feedRate > 1.5 ? 1.2 : 0.7;
            const productTiter = clamp(
                productBase * timeFac * inductionFac + gaussian(0, 0.5),
                0.01, 15
            );

            const productivity = clamp(productTiter / Math.max(time, 1) + gaussian(0, 0.02), 0.001, 1);

            data.push({
                temperature: +temp.toFixed(1),
                ph: +ph.toFixed(2),
                dissolved_oxygen: +DO.toFixed(1),
                agitation_speed: Math.round(agitation),
                feed_rate: +feedRate.toFixed(2),
                substrate_conc: +substrate.toFixed(1),
                inoculum_size: +inoculum.toFixed(1),
                incubation_time: +time.toFixed(1),
                biomass_yield: +biomassYield.toFixed(2),
                product_titer: +productTiter.toFixed(2),
                growth_rate: +growthRate.toFixed(4),
                productivity: +productivity.toFixed(3)
            });
        }

        return { data, columns };
    }

    // Generate fermentation time course data
    function generateTimeCourse(params, organism = 'yeast') {
        const hours = 48;
        const dt = 0.5;
        const timePoints = [];

        const optTemp = organism === 'yeast' ? 30 : 37;
        const optPH = organism === 'yeast' ? 5.0 : 7.0;
        const muMax = organism === 'yeast' ? 0.45 : 0.65;
        const Ks = organism === 'yeast' ? 15 : 10;
        const Yxs = organism === 'yeast' ? 0.12 : 0.15;
        const Yps = organism === 'yeast' ? 0.42 : 0.08;

        const tFac = tempFactor(params.temperature || optTemp, optTemp, 5);
        const pFac = phFactor(params.ph || optPH, optPH, 1);

        let S = params.substrate_conc || 80;
        let X = params.inoculum_size || 5;
        let P = 0;

        for (let t = 0; t <= hours; t += dt) {
            const mu = muMax * tFac * pFac * S / (Ks + S);
            const dX = mu * X * dt;
            const dS = -dX / Yxs;
            const dP = dX * Yps / Yxs;

            X = Math.max(0, X + dX);
            S = Math.max(0, S + dS);
            P = Math.max(0, P + dP);

            if (t % 2 === 0) {
                timePoints.push({
                    time: t,
                    biomass: +X.toFixed(2),
                    substrate: +S.toFixed(2),
                    product: +P.toFixed(2)
                });
            }
        }

        return timePoints;
    }

    // Calculate feature importance (simulated)
    function getFeatureImportance(organism = 'yeast') {
        if (organism === 'yeast') {
            return [
                { name: 'Substrate Conc.', importance: 0.24 },
                { name: 'Temperature', importance: 0.19 },
                { name: 'pH', importance: 0.16 },
                { name: 'Incubation Time', importance: 0.14 },
                { name: 'Dissolved O₂', importance: 0.10 },
                { name: 'Feed Rate', importance: 0.08 },
                { name: 'Agitation', importance: 0.05 },
                { name: 'Inoculum Size', importance: 0.04 }
            ];
        } else {
            return [
                { name: 'Temperature', importance: 0.22 },
                { name: 'Substrate Conc.', importance: 0.20 },
                { name: 'pH', importance: 0.18 },
                { name: 'Feed Rate', importance: 0.13 },
                { name: 'Dissolved O₂', importance: 0.10 },
                { name: 'Incubation Time', importance: 0.08 },
                { name: 'Agitation', importance: 0.05 },
                { name: 'Inoculum Size', importance: 0.04 }
            ];
        }
    }

    // Get model performance metrics
    function getModelMetrics(organism = 'yeast') {
        const base = organism === 'yeast' ? 0 : 0.01;
        return {
            rf: {
                r2: +(0.912 + base).toFixed(3),
                rmse: +(1.24 - base * 5).toFixed(2),
                mae: +(0.89 - base * 3).toFixed(2),
                cv_scores: [0.905, 0.918, 0.908, 0.921, 0.910]
            },
            xgb: {
                r2: +(0.938 + base).toFixed(3),
                rmse: +(1.08 - base * 5).toFixed(2),
                mae: +(0.76 - base * 3).toFixed(2),
                cv_scores: [0.932, 0.941, 0.935, 0.944, 0.938]
            },
            nn: {
                r2: +(0.923 + base).toFixed(3),
                rmse: +(1.15 - base * 5).toFixed(2),
                mae: +(0.82 - base * 3).toFixed(2),
                cv_scores: [0.918, 0.927, 0.920, 0.929, 0.921]
            }
        };
    }

    // Simulate optimization
    function optimizeParameters(currentParams, organism = 'yeast') {
        const optimalYeast = {
            temperature: 30, ph: 5.0, dissolved_oxygen: 35,
            agitation_speed: 350, feed_rate: 2.5, substrate_conc: 100,
            inoculum_size: 8, incubation_time: 36
        };

        const optimalEcoli = {
            temperature: 37, ph: 7.0, dissolved_oxygen: 45,
            agitation_speed: 400, feed_rate: 3.0, substrate_conc: 60,
            inoculum_size: 5, incubation_time: 24
        };

        const optimal = organism === 'yeast' ? optimalYeast : optimalEcoli;

        // Calculate adjustments
        const adjustments = [];
        const paramNames = {
            temperature: 'Temperature',
            ph: 'pH',
            dissolved_oxygen: 'Dissolved O₂',
            agitation_speed: 'Agitation',
            feed_rate: 'Feed Rate',
            substrate_conc: 'Substrate',
            inoculum_size: 'Inoculum',
            incubation_time: 'Incubation Time'
        };

        const paramUnits = {
            temperature: '°C', ph: '', dissolved_oxygen: '%',
            agitation_speed: 'RPM', feed_rate: 'g/L/h', substrate_conc: 'g/L',
            inoculum_size: '% v/v', incubation_time: 'h'
        };

        for (const [key, optVal] of Object.entries(optimal)) {
            const current = currentParams[key] || 0;
            const diff = optVal - current;
            const pctDiff = ((diff / current) * 100).toFixed(1);

            if (Math.abs(diff) > 0.5) {
                adjustments.push({
                    name: paramNames[key],
                    current: current,
                    recommended: optVal,
                    unit: paramUnits[key],
                    change: diff > 0 ? 'increase' : 'decrease',
                    changeText: `${diff > 0 ? '+' : ''}${diff.toFixed(1)} ${paramUnits[key]} (${diff > 0 ? '+' : ''}${pctDiff}%)`
                });
            } else {
                adjustments.push({
                    name: paramNames[key],
                    current: current,
                    recommended: optVal,
                    unit: paramUnits[key],
                    change: 'optimal',
                    changeText: '✓ Optimal'
                });
            }
        }

        // Calculate predicted outputs using the model
        const tc = generateTimeCourse(optimal, organism);
        const finalPoint = tc[tc.length - 1];

        const biomassYield = finalPoint.biomass;
        const productTiter = finalPoint.product;
        const growthRate = organism === 'yeast' ? 0.42 : 0.58;
        const productivity = productTiter / optimal.incubation_time;

        // Confidence based on how close current is to optimal
        let totalDist = 0;
        let maxDist = 0;
        for (const [key, optVal] of Object.entries(optimal)) {
            const current = currentParams[key] || 0;
            const range = key === 'temperature' ? 22 : key === 'ph' ? 4 : key === 'dissolved_oxygen' ? 90 : 
                          key === 'agitation_speed' ? 900 : key === 'feed_rate' ? 9.9 : key === 'substrate_conc' ? 195 :
                          key === 'inoculum_size' ? 19 : 70;
            totalDist += Math.pow((current - optVal) / range, 2);
            maxDist += 1;
        }
        const confidence = clamp(0.95 - (totalDist / maxDist) * 0.5, 0.6, 0.98);

        // Sensitivity analysis
        const sensitivity = {
            temperature: 0.85,
            ph: 0.78,
            dissolved_oxygen: 0.55,
            agitation_speed: 0.42,
            feed_rate: 0.65,
            substrate_conc: 0.88,
            inoculum_size: 0.35,
            incubation_time: 0.72
        };

        if (organism === 'ecoli') {
            sensitivity.temperature = 0.92;
            sensitivity.ph = 0.82;
            sensitivity.feed_rate = 0.75;
        }

        return {
            predicted: {
                biomass_yield: +biomassYield.toFixed(2),
                product_titer: +productTiter.toFixed(2),
                growth_rate: +growthRate.toFixed(4),
                productivity: +productivity.toFixed(3)
            },
            adjustments,
            confidence: +(confidence * 100).toFixed(1),
            sensitivity
        };
    }

    // Sample experiments
    function getSampleExperiments() {
        return [
            {
                id: 'EXP-001',
                name: 'Yeast Ethanol Optimization',
                organism: 'yeast',
                date: '2026-04-15',
                params: { temperature: 30, ph: 5.2, dissolved_oxygen: 30, substrate_conc: 80, incubation_time: 36 },
                results: { biomass_yield: 12.4, product_titer: 28.6, growth_rate: 0.41, productivity: 0.79 }
            },
            {
                id: 'EXP-002',
                name: 'E. coli Protein Express.',
                organism: 'ecoli',
                date: '2026-04-14',
                params: { temperature: 37, ph: 7.0, dissolved_oxygen: 45, substrate_conc: 55, incubation_time: 20 },
                results: { biomass_yield: 8.2, product_titer: 3.4, growth_rate: 0.55, productivity: 0.17 }
            },
            {
                id: 'EXP-003',
                name: 'Low Temp Yeast Ferment.',
                organism: 'yeast',
                date: '2026-04-13',
                params: { temperature: 25, ph: 5.0, dissolved_oxygen: 25, substrate_conc: 100, incubation_time: 48 },
                results: { biomass_yield: 10.8, product_titer: 35.2, growth_rate: 0.35, productivity: 0.73 }
            },
            {
                id: 'EXP-004',
                name: 'High DO E. coli Run',
                organism: 'ecoli',
                date: '2026-04-12',
                params: { temperature: 37, ph: 7.2, dissolved_oxygen: 80, substrate_conc: 40, incubation_time: 18 },
                results: { biomass_yield: 7.5, product_titer: 2.8, growth_rate: 0.52, productivity: 0.16 }
            },
            {
                id: 'EXP-005',
                name: 'Yeast High Substrate',
                organism: 'yeast',
                date: '2026-04-11',
                params: { temperature: 31, ph: 5.5, dissolved_oxygen: 35, substrate_conc: 150, incubation_time: 42 },
                results: { biomass_yield: 15.6, product_titer: 48.3, growth_rate: 0.39, productivity: 1.15 }
            },
            {
                id: 'EXP-006',
                name: 'E. coli Fed-Batch',
                organism: 'ecoli',
                date: '2026-04-10',
                params: { temperature: 36, ph: 6.8, dissolved_oxygen: 50, substrate_conc: 70, incubation_time: 28 },
                results: { biomass_yield: 11.3, product_titer: 4.5, growth_rate: 0.48, productivity: 0.16 }
            }
        ];
    }

    // Compute statistics for a column
    function columnStats(data, col) {
        const values = data.map(d => d[col]).filter(v => !isNaN(v));
        const n = values.length;
        const mean = values.reduce((a, b) => a + b, 0) / n;
        const sorted = [...values].sort((a, b) => a - b);
        const median = n % 2 === 0 ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : sorted[Math.floor(n / 2)];
        const std = Math.sqrt(values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (n - 1));
        const min = sorted[0];
        const max = sorted[n - 1];
        return { mean: +mean.toFixed(3), median: +median.toFixed(3), std: +std.toFixed(3), min, max, count: n };
    }

    // Compute correlation between two columns
    function correlation(data, col1, col2) {
        const n = data.length;
        const x = data.map(d => d[col1]);
        const y = data.map(d => d[col2]);
        const meanX = x.reduce((a, b) => a + b, 0) / n;
        const meanY = y.reduce((a, b) => a + b, 0) / n;
        let num = 0, denX = 0, denY = 0;
        for (let i = 0; i < n; i++) {
            const dx = x[i] - meanX;
            const dy = y[i] - meanY;
            num += dx * dy;
            denX += dx * dx;
            denY += dy * dy;
        }
        return num / Math.sqrt(denX * denY);
    }

    // Compute full correlation matrix
    function correlationMatrix(data, columns) {
        const matrix = [];
        for (const col1 of columns) {
            const row = [];
            for (const col2 of columns) {
                row.push(+correlation(data, col1, col2).toFixed(3));
            }
            matrix.push(row);
        }
        return matrix;
    }

    return {
        generateYeastData,
        generateEcoliData,
        generateTimeCourse,
        getFeatureImportance,
        getModelMetrics,
        optimizeParameters,
        getSampleExperiments,
        columnStats,
        correlation,
        correlationMatrix
    };
})();
