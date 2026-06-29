const axios = require('axios');
const fs = require('fs');
const path = require('path');

//Πόσα τρεξίματα ανά αλγόριθμο
const NUM_RUNS = 30;

//Οι αλγόριθμοι για τους οποίους θα τρέξει
const ALGORITHMS = [
    // Heuristics
    'TCA', 'LRC', 'MDS', 'MR', 'MP', 'LP',
    // Metaheuristics
    'GA', 'PSO', 'SA', 'WOA', 'DE', 'FA',
    // Proposed (SNN-GA)
    'NCOGA',
    // Polar Fox Optimization Algorithm
    'PFA'
];

//Για τα scale που θα τρέξει
const SCALES = ['scale-1', 'scale-3'];

const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'configurations.json'), 'utf8'));
const SERVER_URL = `http://${config.address.ip}:${config.address.port}/json`;
const RESULTS_DIR = path.join(__dirname, 'results');

function readJSON(filePath) {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function ensureDir(dir) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function buildPayload(algo, scale) {
    const scaleDir = path.join(__dirname, scale);
    const infraConnections = readJSON(path.join(scaleDir, 'infraConnections.json'));

    const base = {
        computingNodes:      readJSON(path.join(scaleDir, 'nodes.json')),
        helperNodes:         readJSON(path.join(scaleDir, 'helpers.json')),
        usersNodes:          readJSON(path.join(scaleDir, 'users.json')),
        services:            readJSON(path.join(scaleDir, 'services.json')),
        componentConnections:readJSON(path.join(scaleDir, 'componentsConnections.json')),
        infraConnections,
        type: 'current',
        scale,
        algo
    };

    switch (algo) {
        case 'GA':
            return { ...base, configsGA: {
                iteration:      config.geneticAlgorithm.iterations,
                crossoverRate:  config.geneticAlgorithm.crossoverRate,
                mutationRate:   config.geneticAlgorithm.mutationRate,
                selectionSize:  config.geneticAlgorithm.selectionPressure,
                populationSize: config.geneticAlgorithm.populationSize
            }};
        case 'PSO':
            return { ...base, configsPSO: {
                populationSize: config.particleSwarmOptimization.populationSize,
                w:    config.particleSwarmOptimization.w,
                c1:   config.particleSwarmOptimization.c1,
                c2:   config.particleSwarmOptimization.c2,
                iteration: config.particleSwarmOptimization.iteration
            }};
        case 'SA':
            return { ...base, configsSA: {
                termination: config.simulatedAnnealing.terminationValue,
                temperature: config.simulatedAnnealing.temperature,
                alpha:       config.simulatedAnnealing.alpha,
                rate:        config.simulatedAnnealing.updatingRate
            }};
        case 'WOA':
            return { ...base, configsWOA: {
                populationSize: config.whaleOptimizationAlgorithm.populationSize,
                a:              config.whaleOptimizationAlgorithm.a,
                l:              config.whaleOptimizationAlgorithm.l,
                coefficient_A:  config.whaleOptimizationAlgorithm.coefficient_A,
                coefficient_C:  config.whaleOptimizationAlgorithm.coefficient_C,
                iteration:      config.whaleOptimizationAlgorithm.iteration
            }};
        case 'DE':
            return { ...base, configsDE: {
                populationSize: config.differentialEvolution.populationSize,
                crossoverRate:  config.differentialEvolution.crossoverRate,
                F:              config.differentialEvolution.F,
                iteration:      config.differentialEvolution.iteration
            }};
        case 'FA':
            return { ...base, configsFA: {
                populationSize: config.firefly.populationSize,
                beta:           config.firefly.beta,
                landa:          config.firefly.landa,
                alpha:          config.firefly.alpha,
                iteration:      config.firefly.iteration
            }};
        case 'PFA':
            return { ...base, configsPFA: {
                populationSize: config.polarFoxAlgorithm.populationSize,
                iteration:      config.polarFoxAlgorithm.iteration,
                resetFraction:  config.polarFoxAlgorithm.resetFraction
            }};
        default:
            return base;
    }
}

function extractResult(data, algo) {
    const r = data[`${algo}_result`];
    if (!r) return null;
    return {
        totalResponseTime:            Number((r.totalResponseTime   ?? 0).toFixed(4)),
        aveResponseTime:              Number((r.aveResponseTime      ?? 0).toFixed(4)),
        platformReliability:          Number((r.platformReliability  ?? 0).toFixed(4)),
        serviceReliability:           Number((r.serviceReliability   ?? 0).toFixed(4)),
        infrastructureMemoryEntropy:  Number((r.entropyAnalysis?.memory_entropy_infrastructure ?? 0).toFixed(4)),
        infrastructureCPUEntropy:     Number((r.entropyAnalysis?.cpu_entropy_infrastructure    ?? 0).toFixed(4)),
        algorithmRuntime:             Number((data[`${algo}_runtime`] ?? 0).toFixed(4)),
        loadTier1:                    Number((r.loadTier1     ?? 0).toFixed(4)),
        loadTier2:                    Number((r.loadTier2     ?? 0).toFixed(4)),
        loadTier3:                    Number((r.loadTier3     ?? 0).toFixed(4)),
        loadTierHelper:               Number((r.loadTierHelper ?? 0).toFixed(4)),
        loadTierUser:                 Number((r.loadTierUser   ?? 0).toFixed(4)),
    };
}

function existingRunCount(scale, algo) {
    const outDir = path.join(RESULTS_DIR, scale, algo);
    if (!fs.existsSync(outDir)) return 0;
    return fs.readdirSync(outDir).filter(f => /^run_\d+\.json$/.test(f)).length;
}

function loadExistingRun(scale, algo, run) {
    const filePath = path.join(RESULTS_DIR, scale, algo, `run_${run}.json`);
    if (!fs.existsSync(filePath)) return null;
    try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch { return null; }
}

async function runOnce(algo, scale, run) {
    const payload = buildPayload(algo, scale);
    const response = await axios.post(SERVER_URL, payload, { timeout: 0 });
    const result = extractResult(response.data, algo);
    if (!result) throw new Error(`No result key "${algo}_result" in response`);

    const outDir = path.join(RESULTS_DIR, scale, algo);
    ensureDir(outDir);
    fs.writeFileSync(
        path.join(outDir, `run_${run}.json`),
        JSON.stringify({ algo, scale, run, ...result }, null, 2)
    );
    return result;
}

function average(arr) {
    return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stddev(arr) {
    const avg = average(arr);
    return Math.sqrt(arr.reduce((s, v) => s + (v - avg) ** 2, 0) / arr.length);
}

//Δημιουργία Αναφοράς για τα αποτελέσματα
function writeSummaryCSV(summary) {
    const csvPath = path.join(RESULTS_DIR, 'summary.csv');
    const header = [
        'scale', 'algo',
        'avg_totalResponseTime', 'std_totalResponseTime',
        'avg_aveResponseTime',   'std_aveResponseTime',
        'avg_platformReliability','std_platformReliability',
        'avg_serviceReliability', 'std_serviceReliability',
        'avg_memoryEntropy',      'std_memoryEntropy',
        'avg_cpuEntropy',         'std_cpuEntropy',
        'avg_runtime',            'std_runtime',
        'avg_loadTier1', 'avg_loadTier2', 'avg_loadTier3',
        'avg_loadHelper', 'avg_loadUser',
        'num_runs'
    ].join(',');

    const rows = summary.map(s => [
        s.scale, s.algo,
        s.avg_totalResponseTime,  s.std_totalResponseTime,
        s.avg_aveResponseTime,    s.std_aveResponseTime,
        s.avg_platformReliability,s.std_platformReliability,
        s.avg_serviceReliability, s.std_serviceReliability,
        s.avg_memoryEntropy,      s.std_memoryEntropy,
        s.avg_cpuEntropy,         s.std_cpuEntropy,
        s.avg_runtime,            s.std_runtime,
        s.avg_loadTier1, s.avg_loadTier2, s.avg_loadTier3,
        s.avg_loadHelper, s.avg_loadUser,
        s.num_runs
    ].join(','));

    fs.writeFileSync(csvPath, [header, ...rows].join('\n'), 'utf8');
}

async function main() {
    ensureDir(RESULTS_DIR);
    const summary = [];
    const total = ALGORITHMS.length * SCALES.length;
    let current = 0;

    console.log(`\n Εκκίνηση`);

    for (const scale of SCALES) {
        for (const algo of ALGORITHMS) {
            current++;

            const runs = [];
            let failed = 0;
            const already = existingRunCount(scale, algo);

            //Έχουν τρέξει όλα τα αποτελέσματα μόνο τα φορτώνουμε
            if (already >= NUM_RUNS) {
                // έχουν τρέξει ήδη αποτελέσματα απλά τα φορτώνουμε
                for (let run = 1; run <= NUM_RUNS; run++) {
                    const r = loadExistingRun(scale, algo, run);
                    if (r) runs.push(r);
                }
            } else {
                // Αν έχουν τρέξει ήδη κάποια αποτελέσματα απλά τα φορτώνουμε
                for (let run = 1; run <= already; run++) {
                    const r = loadExistingRun(scale, algo, run);
                    if (r) runs.push(r);
                }

                for (let run = already + 1; run <= NUM_RUNS; run++) {
                    try {
                        const r = await runOnce(algo, scale, run);
                        runs.push(r);
                        process.stdout.write(`  τρέξιμο ${run}/${NUM_RUNS}  RT=${r.aveResponseTime}s\r`);
                    } catch (err) {
                        failed++;
                        console.error(`\n   τρέξιμο ${run} απέτυχε: ${err.message}`);
                    }
                }
            }

            if (runs.length === 0) {
                console.log(`   Απέτυχαν όλα για: ${algo}/${scale}`);
                continue;
            }

            const get = key => runs.map(r => r[key]);
            const row = {
                scale, algo,
                avg_totalResponseTime:   Number(average(get('totalResponseTime')).toFixed(4)),
                std_totalResponseTime:   Number(stddev(get('totalResponseTime')).toFixed(4)),
                avg_aveResponseTime:     Number(average(get('aveResponseTime')).toFixed(4)),
                std_aveResponseTime:     Number(stddev(get('aveResponseTime')).toFixed(4)),
                avg_platformReliability: Number(average(get('platformReliability')).toFixed(4)),
                std_platformReliability: Number(stddev(get('platformReliability')).toFixed(4)),
                avg_serviceReliability:  Number(average(get('serviceReliability')).toFixed(4)),
                std_serviceReliability:  Number(stddev(get('serviceReliability')).toFixed(4)),
                avg_memoryEntropy:       Number(average(get('infrastructureMemoryEntropy')).toFixed(4)),
                std_memoryEntropy:       Number(stddev(get('infrastructureMemoryEntropy')).toFixed(4)),
                avg_cpuEntropy:          Number(average(get('infrastructureCPUEntropy')).toFixed(4)),
                std_cpuEntropy:          Number(stddev(get('infrastructureCPUEntropy')).toFixed(4)),
                avg_runtime:             Number(average(get('algorithmRuntime')).toFixed(4)),
                std_runtime:             Number(stddev(get('algorithmRuntime')).toFixed(4)),
                avg_loadTier1:           Number(average(get('loadTier1')).toFixed(2)),
                avg_loadTier2:           Number(average(get('loadTier2')).toFixed(2)),
                avg_loadTier3:           Number(average(get('loadTier3')).toFixed(2)),
                avg_loadHelper:          Number(average(get('loadTierHelper')).toFixed(2)),
                avg_loadUser:            Number(average(get('loadTierUser')).toFixed(2)),
                num_runs: runs.length
            };

            summary.push(row);
            console.log(`\n   avg RT=${row.avg_aveResponseTime}s | avg runtime=${row.avg_runtime}ms | ${runs.length} έτρεξαν  OK${failed > 0 ? ` (${failed} Απέτυχαν)` : ''}`);

            // Το αποθηκεύουμε τμηματικά για να μην χάσουμε τα αποτελέσματα αν σταματήσει να τρέχει
            writeSummaryCSV(summary);
        }
    }

    console.log('\n Ολοκληρώθηκαν όλα!');
}

main().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
});
