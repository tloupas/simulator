//npm init --yes
//npm install express
//npm install ip
//npm install axios
//npm install csv-writer
//npm install csv-parser
//npm install perf_hooks

const algorithms = require('./solvers');
const express = require('express');
const ip = require('ip');
const fs = require('fs');

const app = express()
const ipAddress = ip.address()
const ipPort = 3003

app.use(express.json({
    inflate: true,
    limit: '200000kb',
    reviver: null,
    strict: true,
    type: 'application/json',
    verify: undefined
}))

// Flatten the nested JSON structure into a single level object
const path = require('path');
const flattenObject = (obj, prefix = '') =>
    Object.keys(obj).reduce((acc, k) => {
    const pre = prefix.length ? prefix + '_' : '';
    if (typeof obj[k] === 'object' && obj[k] !== null) {
        Object.assign(acc, flattenObject(obj[k], pre + k));
    } else {
        acc[pre + k] = obj[k];
    }
    return acc;
    }, {});



app.post('/json', (req, res) => {
    try {

    if (req.body['type'] == 'current' && req.body['algo'] == 'GA')
    {
        console.log('\ngeneticAlgorithm is running...');
        const gA = new algorithms.geneticAlgorithm({ans: req.body});
        let geneticAlgorithm

        for (let i = 0; i < 1; i++)
        {
            geneticAlgorithm = gA.run();

            const data = {GA_result: geneticAlgorithm['servicePlacementResults'], GA_runtime: geneticAlgorithm['runtime']}
            const flattenedData = flattenObject(data);

            // Create CSV data
            const titles = Object.keys(flattenedData).join(',');
            const values = Object.values(flattenedData).join(',');
            // Write CSV to file
            const csvContent = `${titles}\n${values}`;
            const filePath = path.join(__dirname, 'GA.csv');
            fs.appendFileSync(filePath, csvContent);
            console.log(`${i} Results saved`);
            //console.log({GA_result: geneticAlgorithm['servicePlacementResults'], GA_runtime: geneticAlgorithm['runtime']})
        }

        //const geneticAlgorithm = gA.run()//.catch(error => console.error("Failed to run the master:", error));
        res.json({GA_result: geneticAlgorithm['servicePlacementResults'], 
            GA_runtime: geneticAlgorithm['runtime'], 
            GA_perService_result: geneticAlgorithm['perServiceAnalysis'],
            GA_finalSolution: geneticAlgorithm['solution']
        }) 
        //res.json({GA_result: "The results have been saved in the file..."}) 

    }
    else if (req.body['type'] == 'current' && (req.body['algo'] == 'NCOtest' || req.body['algo'] == 'NCOGA'))
    {
        console.log('\nNCOtest is running...');
        const startTime = performance.now();
        const nco = new algorithms.NCO(req.body);
        const NCO = nco.run_test()
        const endTime = performance.now();
        const exeTime = endTime - startTime;

        if (req.body['algo'] == 'NCOGA')
        {
            res.json({NCOGA_result: NCO['servicePlacementResults'], 
                NCOGA_runtime: exeTime,
                NCOGA_perService_result: NCO['perServiceAnalysis'],
                NCOGA_finalSolution: NCO['solution']
            }) 
        }
    }
    else if (req.body['type'] == 'current' && (req.body['algo'] == 'FLUDL' || req.body['algo'] == 'FLRAS' || req.body['algo'] == 'FLGAPSO' || req.body['algo'] == 'FLPSOGA' || req.body['algo'] == 'FLSA' || req.body['algo'] == 'FLWOA' || req.body['algo'] == 'FLDE' || req.body['algo'] == 'FLPSO' || req.body['algo'] == 'FLGA' || req.body['algo'] == 'FLTCA' || req.body['algo'] == 'FLRecTime' || req.body['algo'] == 'FLRelScore' || req.body['algo'] == 'FLExeTime'  || req.body['algo'] == 'FLResTime'))
    {
        console.log(`\n${req.body['algo']} is running...`);
        const startTime = performance.now();
        const fl = new algorithms.faultTolerance(req.body);
        const FL = fl.run()
        const endTime = performance.now();
        const exeTime = endTime - startTime;
        //console.log({FL_result: FL, Runtime: exeTime})
        res.json({[`${req.body['algo']}_result`]: FL, Runtime: exeTime})
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'SA')
    {
        console.log('\nsimulatedAnnealing is running...');
        const sA = new algorithms.simulatedAnnealing({ans: req.body});
        let simulatedAnnealing;
        
        for (let i = 0; i < 30; i++)
            {
                simulatedAnnealing = sA.run();
    
                const data = {SA_result: simulatedAnnealing['servicePlacementResults'], SA_runtime: simulatedAnnealing['runtime']}
                const flattenedData = flattenObject(data);
                const titles = Object.keys(flattenedData).join(',');
                const values = Object.values(flattenedData).join(',');
                const csvContent = `${titles}\n${values}`;
                const filePath = path.join(__dirname, 'SA.csv');
                fs.appendFileSync(filePath, csvContent);
                console.log(`${i} Resutls saved`);
            }

            res.json(  {SA_result: simulatedAnnealing['servicePlacementResults'], 
            SA_runtime: simulatedAnnealing['runtime'], 
            SA_perService_result: simulatedAnnealing['perServiceAnalysis'],
            SA_finalSolution: simulatedAnnealing['solution']
        })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'popSA')
    {
        console.log('\npopSimulatedAnnealing is running...');
        const sA = new algorithms.popSimulatedAnnealing({ans: req.body});
        let simulatedAnnealing

        for (let i = 0; i < 1; i++)
            {
                simulatedAnnealing = sA.run();
    
                const data = {SA_result: simulatedAnnealing['servicePlacementResults'], SA_runtime: simulatedAnnealing['runtime']}
                const flattenedData = flattenObject(data);
                const titles = Object.keys(flattenedData).join(',');
                const values = Object.values(flattenedData).join(',');
                const csvContent = `${titles}\n${values}`;
                const filePath = path.join(__dirname, 'SA.csv');
                fs.appendFileSync(filePath, csvContent);
                console.log(`${i} Resutls saved`);
            }

            res.json(  {SA_result: simulatedAnnealing['servicePlacementResults'], 
                SA_runtime: simulatedAnnealing['runtime'], 
                SA_perService_result: simulatedAnnealing['perServiceAnalysis'],
                SA_finalSolution: simulatedAnnealing['solution']
                })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'PSO')
    {
        console.log('\nparticleSwarmOptimization is running...');
        const pSO = new algorithms.particleSwarmOptimization({ans: req.body});
        let particleSwarmOptimization

        for (let i = 0; i < 1; i++)
        {
            particleSwarmOptimization = pSO.run();

            const data = {PSO_result: particleSwarmOptimization['servicePlacementResults'], PSO_runtime: particleSwarmOptimization['runtime']}
            const flattenedData = flattenObject(data);
            const titles = Object.keys(flattenedData).join(',');
            const values = Object.values(flattenedData).join(',');
            const csvContent = `${titles}\n${values}`;
            const filePath = path.join(__dirname, 'PSO.csv');
            fs.appendFileSync(filePath, csvContent);
            console.log(`${i} Resutls saved`);
        }
        res.json({PSO_result: particleSwarmOptimization['servicePlacementResults'], 
            PSO_runtime: particleSwarmOptimization['runtime'], 
            PSO_perService_result: particleSwarmOptimization['perServiceAnalysis'],
            PSO_finalSolution: particleSwarmOptimization['solution']
        }) 
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'SCA')
    {
        console.log('\nsineCosineAlgorithm is running...');
        const sCA = new algorithms.sineCosineAlgorithm({ans: req.body});
        let sineCosineAlgorithm;

        for (let i = 0; i < 1; i++)
        {
            sineCosineAlgorithm = sCA.run();

            const data = {SCA_result: sineCosineAlgorithm['servicePlacementResults'], SCA_runtime: sineCosineAlgorithm['runtime']}
            const flattenedData = flattenObject(data);
            const titles = Object.keys(flattenedData).join(',');
            const values = Object.values(flattenedData).join(',');
            const csvContent = `${titles}\n${values}`;
            const filePath = path.join(__dirname, 'SCA.csv');
            fs.appendFileSync(filePath, csvContent);
            console.log(`${i} Resutls saved`);
        }

        res.json({SCA_result: sineCosineAlgorithm['servicePlacementResults'], 
            SCA_runtime: sineCosineAlgorithm['runtime'], 
            SCA_perService_result: sineCosineAlgorithm['perServiceAnalysis'],
            SCA_finalSolution: sineCosineAlgorithm['solution']
        })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'GWO')
    {
        console.log('\ngreyWolfOptimizer is running...');
        const gWO = new algorithms.greyWolfOptimizer({ans: req.body});
        const  greyWolfOptimizer = gWO.run();

        res.json({GWO_result: greyWolfOptimizer['servicePlacementResults'], 
                GWO_runtime: greyWolfOptimizer['runtime'], 
                GWO_perService_result: greyWolfOptimizer['perServiceAnalysis'],
                GWO_finalSolution: greyWolfOptimizer['solution']
            })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'WOA')
    {
        console.log('\nwhaleOptimizationAlgorithm is running...');
        const wOA = new algorithms.whaleOptimizationAlgorithm({ans: req.body});
        let whaleOptimizationAlgorithm

        for (let i = 0; i < 1; i++)
            {
                whaleOptimizationAlgorithm = wOA.run();
    
                const data = {WOA_result: whaleOptimizationAlgorithm['servicePlacementResults'], WOA_runtime: whaleOptimizationAlgorithm['runtime']}
                const flattenedData = flattenObject(data);
                const titles = Object.keys(flattenedData).join(',');
                const values = Object.values(flattenedData).join(',');
                const csvContent = `${titles}\n${values}`;
                const filePath = path.join(__dirname, 'WOA.csv');
                fs.appendFileSync(filePath, csvContent);
                console.log(`${i} Resutls saved`);
            }

            res.json({WOA_result: whaleOptimizationAlgorithm['servicePlacementResults'], 
                WOA_runtime: whaleOptimizationAlgorithm['runtime'], 
                WOA_perService_result: whaleOptimizationAlgorithm['perServiceAnalysis'],
                WOA_finalSolution: whaleOptimizationAlgorithm['solution']
            })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'DE')
    {
        console.log('\ndifferentialEvolution is running...');
        const dE = new algorithms.differentialEvolution({ans: req.body});
        let differentialEvolution;

        for (let i = 0; i < 1; i++)
        {
            differentialEvolution = dE.run();

            const data = {DE_result: differentialEvolution['servicePlacementResults'], DE_runtime: differentialEvolution['runtime']}
            const flattenedData = flattenObject(data);
            const titles = Object.keys(flattenedData).join(',');
            const values = Object.values(flattenedData).join(',');
            const csvContent = `${titles}\n${values}`;
            const filePath = path.join(__dirname, 'DE.csv');
            fs.appendFileSync(filePath, csvContent);
            console.log(`${i} Resutls saved`);
        }

        res.json({DE_result: differentialEvolution['servicePlacementResults'], 
            DE_runtime: differentialEvolution['runtime'], 
            DE_perService_result: differentialEvolution['perServiceAnalysis'],
            DE_finalSolution: differentialEvolution['solution']
        })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'FA')
    {
        console.log('\nfireflyAlgorithm is running...');
        const fA = new algorithms.firefly({ans: req.body});
        const  firefly = fA.run();

        res.json({FA_result: firefly['servicePlacementResults'], 
                FA_runtime: firefly['runtime'], 
                FA_perService_result: firefly['perServiceAnalysis'],
                FA_finalSolution: firefly['solution']
            })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'PFA')
    {
        console.log('\npolarFoxAlgorithm is running...');
        const pFA = new algorithms.polarFoxAlgorithm({ans: req.body});
        const polarFox = pFA.run();

        res.json({PFA_result: polarFox['servicePlacementResults'],
                PFA_runtime: polarFox['runtime'],
                PFA_perService_result: polarFox['perServiceAnalysis'],
                PFA_finalSolution: polarFox['solution']
            })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'PSOGA')
    {
        console.log('\nPSOGA is running...');
        const hybrid = new algorithms.hybrid({ans: req.body});
        let PSOGA

        for (let i = 0; i < 1; i++)
        {
            PSOGA = hybrid.PSOGA();

            const data = {PSOGA_result: PSOGA['servicePlacementResults'], PSOGA_runtime: PSOGA['runtime']}
            const flattenedData = flattenObject(data);
            const titles = Object.keys(flattenedData).join(',');
            const values = Object.values(flattenedData).join(',');
            const csvContent = `${titles}\n${values}`;
            const filePath = path.join(__dirname, 'PSOGA.csv');
            fs.appendFileSync(filePath, csvContent);
            console.log(`${i} Resutls saved`);
        }
        res.json({PSOGA_result: PSOGA['servicePlacementResults'], 
            PSOGA_runtime: PSOGA['runtime'], 
            PSOGA_perService_result: PSOGA['perServiceAnalysis'],
            PSOGA_finalSolution: PSOGA['solution']
        }) 
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'PSODE')
        {
            console.log('\nPSODE is running...');
            const hybrid = new algorithms.hybrid({ans: req.body});
            let PSODE
    
            for (let i = 0; i < 1; i++)
            {
                PSODE = hybrid.PSODE();
    
                const data = {PSODE_result: PSODE['servicePlacementResults'], PSODE_runtime: PSODE['runtime']}
                const flattenedData = flattenObject(data);
                const titles = Object.keys(flattenedData).join(',');
                const values = Object.values(flattenedData).join(',');
                const csvContent = `${titles}\n${values}`;
                const filePath = path.join(__dirname, 'PSODE.csv');
                fs.appendFileSync(filePath, csvContent);
                console.log(`${i} Resutls saved`);
            }            

            res.json({PSODE_result: PSODE['servicePlacementResults']['PSODE'], 
                PSODE_runtime: PSODE['runtime'], 
                PSODE_perService_result: PSODE['perServiceAnalysis'],
                PSODE_finalSolution: PSODE['solution']
            }) 
        }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'GAPSO')
    {
        console.log('\nGAPSO is running...');
        const hybrid = new algorithms.hybrid({ans: req.body});
        let GAPSO

        for (let i = 0; i < 1; i++)
        {
            GAPSO = hybrid.GAPSO();

            const data = {PSOGA_result: GAPSO['servicePlacementResults'], PSOGA_runtime: GAPSO['runtime']}
            const flattenedData = flattenObject(data);
            const titles = Object.keys(flattenedData).join(',');
            const values = Object.values(flattenedData).join(',');
            const csvContent = `${titles}\n${values}`;
            const filePath = path.join(__dirname, 'GAPSO.csv');
            fs.appendFileSync(filePath, csvContent);
            console.log(`${i} Results saved`);
        }
        res.json({GAPSO_result: GAPSO['servicePlacementResults'], 
            GAPSO_runtime: GAPSO['runtime'], 
            GAPSO_perService_result: GAPSO['perServiceAnalysis'],
            GAPSO_finalSolution: GAPSO['solution']
        }) 
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'TCA')
    {
        const sys = JSON.parse(JSON.stringify(req.body));
        const tCA = new algorithms.taskContinuationAffinity(sys);
        const solTCA = tCA.run();
        res.json({TCA_result: solTCA['servicePlacementResults'], 
            TCA_runtime: solTCA['runtime'], 
            TCA_perService_result: solTCA['perServiceAnalysis'],
            TCA_finalSolution: solTCA['solution']
        })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'LRC')
    {
        const sys = JSON.parse(JSON.stringify(req.body));
        const lRC = new algorithms.leastRequiredCPU(sys);
        const sollRC = lRC.run();
        res.json({LRC_result: sollRC['servicePlacementResults'], 
            LRC_runtime: sollRC['runtime'], 
            LRC_perService_result: sollRC['perServiceAnalysis'],
            LRC_finalSolution: sollRC['solution']
        })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'MDS')
    {
        const sys = JSON.parse(JSON.stringify(req.body));
        const MDS = new algorithms.mostDataSize(sys);
        const solMDS = MDS.run();
        res.json({MDS_result: solMDS['servicePlacementResults'], 
            MDS_runtime: solMDS['runtime'], 
            MDS_perService_result: solMDS['perServiceAnalysis'],
            MDS_finalSolution: solMDS['solution']
        })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'MR')
    {
        const sys = JSON.parse(JSON.stringify(req.body));
        const MR = new algorithms.mostReliablity(sys);
        const solMR = MR.run();
        res.json({MR_result: solMR['servicePlacementResults'], 
            MR_runtime: solMR['runtime'], 
            MR_perService_result: solMR['perServiceAnalysis'],
            MR_finalSolution: solMR['solution']
        })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'MP')
    {
        const sys = JSON.parse(JSON.stringify(req.body));
        const MP = new algorithms.mostPowerful(sys);
        const solMP = MP.run();
        res.json({MP_result: solMP['servicePlacementResults'], 
            MP_runtime: solMP['runtime'], 
            MP_perService_result: solMP['perServiceAnalysis'],
            MP_finalSolution: solMP['solution']
        })
    }
    else if (req.body['type'] == 'current' && req.body['algo'] == 'LP')
    {
        const sys = JSON.parse(JSON.stringify(req.body));
        const LP = new algorithms.leastPowerful(sys);
        const solLP = LP.run();
        
        res.json({LP_result: solLP['servicePlacementResults'], 
            LP_runtime: solLP['runtime'], 
            LP_perService_result: solLP['perServiceAnalysis'],
            LP_finalSolution: solLP['solution']
        })
    }
    else
    {
        console.log('Something went wrong...')
        res.json({Output: "Something went wrong..."})
    }
    } catch (err) {
        console.error('Unhandled error in route:', err.message);
        if (!res.headersSent) res.status(500).json({error: err.message});
    }
})

const server = app.listen(ipPort, () => {
    console.log(`Listening on ${ipAddress}:${ipPort} !!!`);
});
server.setTimeout(0);