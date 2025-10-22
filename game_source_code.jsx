import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, Label } from 'recharts';

// --- SVG Icon Components for Controls ---
const PlayIcon = () => <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 448 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M424.4 214.7L72.4 6.6C43.8-10.3 0 6.1 0 47.9V464c0 37.5 40.7 60.1 72.4 41.3l352-208c31.4-18.5 31.5-64.1 0-82.6z"></path></svg>;
const PauseIcon = () => <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 448 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M144 479H48c-26.5 0-48-21.5-48-48V79c0-26.5 21.5-48 48-48h96c26.5 0 48 21.5 48 48v352c0 26.5-21.5 48-48 48zm304-48V79c0-26.5-21.5-48-48-48h-96c-26.5 0-48 21.5-48 48v352c0 26.5 21.5 48 48 48h96c26.5 0 48-21.5 48-48z"></path></svg>;
const StepBackwardIcon = () => <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 448 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M64 468V44c0-6.6 5.4-12 12-12h48c6.6 0 12 5.4 12 12v176.4l195.5-181C352.1-2.7 384 16.4 384 44v424c0 27.6-31.9 46.7-52.5 31.6L136 292.7V468c0 6.6-5.4 12-12 12H76c-6.6 0-12-5.4-12-12z"></path></svg>;
const StepForwardIcon = () => <svg stroke="currentColor" fill="currentColor" strokeWidth="0" viewBox="0 0 448 512" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M384 44v424c0 6.6-5.4 12-12 12h-48c-6.6 0-12-5.4-12-12V291.6l-195.5 181C95.9 494.7 64 475.6 64 448V44c0-27.6 31.9-46.7 52.5-31.6L312 218.7V44c0-6.6 5.4-12 12-12h48c6.6 0 12 5.4 12 12z"></path></svg>;


// --- Helper Components ---

const PreyIcon = ({ score }) => (
    <div className="relative w-8 h-8 md:w-10 md:h-10 bg-blue-500 border-2 border-blue-700 rounded-md flex items-center justify-center text-white font-bold text-sm shadow-lg">
        {score}
    </div>
);

const PredatorIcon = ({ score, birthRound }) => (
    <div className="relative w-8 h-8 md:w-10 md:h-10 bg-red-600 border-2 border-red-800 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg">
        {score}
        <span className="absolute -bottom-1 -right-1 bg-gray-800 text-white text-xs rounded-full px-1 py-0.5 leading-none">{birthRound}</span>
    </div>
);

const InstructionsModal = ({ onClose }) => (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-800 text-white rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 relative">
            <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white text-2xl">&times;</button>
            <h2 className="text-3xl font-bold mb-4 text-cyan-400">Predator-Prey Game Instructions</h2>
            
            <div className="space-y-4 prose prose-invert max-w-none">
                <p>This game simulates predator-prey interactions, natural selection, and genetic drift. Predators' success depends on their **visual acuity** (how well they see), while prey survival depends on their **camouflage**. Higher scores are better.</p>
                
                <h3 className="text-xl font-semibold text-cyan-300">Game Setup</h3>
                <ul>
                    <li>The game starts with 16 prey and 16 predators on a 5x5 grid.</li>
                    <li>Each animal has a score from 2 to 8, with a bell-curve distribution.</li>
                    <li>Predators also have a **birth round** to track starvation.</li>
                </ul>

                <h3 className="text-xl font-semibold text-cyan-300">Gameplay Loop (Each Round)</h3>
                <ol>
                    <li><strong>Dispersal:</strong> All animals are randomly placed on the board.</li>
                    <li><strong>Predation:</strong>
                        <ul>
                            <li>In each square, predators attempt to eat prey. A predator is successful if its score is <strong>greater than</strong> the prey's score.</li>
                            <li><strong>Ties:</strong> If scores are equal, a coin flip decides the outcome.</li>
                            <li><strong>Multiple Animals:</strong>
                                <ul>
                                    <li>If multiple predators are in a square, the one with the <strong>highest score</strong> gets to eat.</li>
                                    <li>If multiple prey are in a square, the predator eats the one with the <strong>lowest score</strong>.</li>
                                </ul>
                            </li>
                            <li>A predator can only eat one prey per round.</li>
                        </ul>
                    </li>
                    <li><strong>Predator Reproduction:</strong>
                        <ul>
                            <li>When a predator successfully eats, it is <strong>removed</strong> and replaced by <strong>two offspring</strong>.</li>
                            <li>One offspring has a score of `parent's score + 1`, and the other has `parent's score - 1`.</li>
                            <li>Scores cannot go below 0. New offspring are marked with the current round number.</li>
                        </ul>
                    </li>
                    <li><strong>Starvation:</strong> Any predator that has not eaten within <strong>two rounds</strong> of its birth round starves and is removed from the game. (e.g., in Round 3, any predator born in Round 1 that hasn't eaten will starve).</li>
                     <li><strong>Prey Reproduction:</strong>
                        <ul>
                            <li>Surviving prey reproduce if they are the <strong>only prey animal</strong> in their square (predators in the same square don't prevent reproduction).</li>
                            <li>The parent prey is removed and replaced by two offspring (+1 and -1 score), just like predators.</li>
                        </ul>
                    </li>
                    <li><strong>Record Results:</strong> The total number of animals and their average scores are calculated and recorded for the graphs.</li>
                </ol>
                 <h3 className="text-xl font-semibold text-cyan-300">Game Modes & Playback</h3>
                <ul>
                    <li><strong>Auto Play:</strong> The simulation runs automatically, stepping through each phase, for 10 rounds or until a population goes extinct.</li>
                    <li><strong>Manual Play:</strong> You control the flow. Click "Next Step" to proceed through each phase of a round.</li>
                    <li><strong>History Playback:</strong> After the game ends, playback controls will appear. You can step backward and forward through each round to see how the board and graphs looked, or press play to watch the entire history unfold.</li>
                </ul>
            </div>
             <button onClick={onClose} className="mt-6 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded w-full">
                Got it, let's play!
            </button>
        </div>
    </div>
);


// --- Main App Component ---

export default function App() {
    const [round, setRound] = useState(0);
    const [prey, setPrey] = useState([]);
    const [predators, setPredators] = useState([]);
    const [statsHistory, setStatsHistory] = useState([]);
    const [fullGameHistory, setFullGameHistory] = useState([]);
    const [isSimulating, setIsSimulating] = useState(false);
    const [gameMode, setGameMode] = useState('auto'); // 'auto' or 'manual'
    const [simulationStep, setSimulationStep] = useState(0); // 0:Idle, 1:Dispersal, 2:Predation, 3:Starvation, 4:PreyRepro
    const [log, setLog] = useState([]);
    const [showInstructions, setShowInstructions] = useState(true);
    const [playbackRound, setPlaybackRound] = useState(null);
    const [isPlaybackPlaying, setIsPlaybackPlaying] = useState(false);


    const GRID_SIZE = 5;

    const initialDistribution = [
        { score: 2, count: 1 }, { score: 3, count: 2 }, { score: 4, count: 3 },
        { score: 5, count: 4 }, { score: 6, count: 3 }, { score: 7, count: 2 },
        { score: 8, count: 1 }
    ];

    const calculateStats = useCallback((currentRound, currentPrey, currentPredators) => {
        const preyTotal = currentPrey.length;
        const predTotal = currentPredators.length;

        const preyAvgScore = preyTotal > 0 ? currentPrey.reduce((sum, p) => sum + p.score, 0) / preyTotal : 0;
        const predAvgScore = predTotal > 0 ? currentPredators.reduce((sum, p) => sum + p.score, 0) / predTotal : 0;

        const preyScores = preyTotal > 0 ? currentPrey.map(p => p.score).sort((a, b) => a - b).join(', ') : 'N/A';
        const predScores = predTotal > 0 ? currentPredators.map(p => p.score).sort((a, b) => a - b).join(', ') : 'N/A';

        return {
            round: currentRound,
            preyCount: preyTotal,
            predCount: predTotal,
            preyAvgScore: parseFloat(preyAvgScore.toFixed(2)),
            predAvgScore: parseFloat(predAvgScore.toFixed(2)),
            preyScores: preyScores,
            predScores: predScores,
        };
    }, []);

    const addToLog = (message) => {
        setLog(prevLog => [`[Round ${round+1}] ${message}`, ...prevLog.slice(0, 49)]);
    };

    const initializeGame = useCallback(() => {
        let preyIdCounter = 0;
        let predIdCounter = 0;

        const initialPrey = initialDistribution.flatMap(d =>
            Array.from({ length: d.count }, () => ({
                id: preyIdCounter++,
                score: d.score,
                pos: { r: -1, c: -1 }
            }))
        );

        const initialPredators = initialDistribution.flatMap(d =>
            Array.from({ length: d.count }, () => ({
                id: predIdCounter++,
                score: d.score,
                birthRound: 0,
                pos: { r: -1, c: -1 }
            }))
        );
        
        const initialStats = calculateStats(0, initialPrey, initialPredators);
        setPrey(initialPrey);
        setPredators(initialPredators);
        setRound(0);
        setLog(['Game initialized. Welcome to the Predator-Prey Simulation!']);
        setStatsHistory([initialStats]);
        setFullGameHistory([{round: 0, prey: initialPrey, predators: initialPredators}]);
        setIsSimulating(false);
        setSimulationStep(0);
        setPlaybackRound(null);
        setIsPlaybackPlaying(false);
    }, [calculateStats]);

    useEffect(() => {
        initializeGame();
    }, [initializeGame]);
    
    const isGameOver = useMemo(() => {
         const latestState = fullGameHistory[fullGameHistory.length - 1];
         if(!latestState) return false;
         return latestState.prey.length === 0 || latestState.predators.length === 0 || latestState.round >= 10;
    }, [fullGameHistory]);

    const advanceSimulation = useCallback(() => {
        if (isGameOver) {
            setIsSimulating(false);
            if (playbackRound === null) setPlaybackRound(round);
            return;
        }

        let currentPrey = prey.map(p => ({...p}));
        let currentPredators = predators.map(p => ({...p}));
        let newLogMessages = [];
        let nextPredId = Math.max(0, ...currentPredators.map(p => p.id).concat(0)) + 1;
        let nextPreyId = Math.max(0, ...currentPrey.map(p => p.id).concat(0)) + 1;


        switch (simulationStep) {
            case 0: 
                addToLog(`--- Starting Round ${round + 1} ---`);
                setSimulationStep(1);
                break;
            
            case 1: // Dispersal
                const disperse = (animals) => animals.map(animal => ({ ...animal, pos: { r: Math.floor(Math.random() * GRID_SIZE) + 1, c: Math.floor(Math.random() * GRID_SIZE) + 1 } }));
                currentPrey = disperse(prey);
                currentPredators = disperse(predators);
                addToLog(`[Dispersal] All animals placed on the board.`);
                setPrey(currentPrey);
                setPredators(currentPredators);
                setSimulationStep(2);
                break;
            
            case 2: // Predation
                let preyEatenThisRound = new Set();
                let predatorsReproducedThisRound = new Set();
                let newPredatorOffspring = [];

                for (let r = 1; r <= GRID_SIZE; r++) {
                    for (let c = 1; c <= GRID_SIZE; c++) {
                        let predatorsOnSquare = currentPredators.filter(p => p.pos.r === r && p.pos.c === c);
                        let preyOnSquare = currentPrey.filter(p => p.pos.r === r && p.pos.c === c);
                        
                        while(predatorsOnSquare.length > 0 && preyOnSquare.length > 0) {
                            predatorsOnSquare.sort((a,b)=>b.score - a.score);
                            preyOnSquare.sort((a,b)=>a.score - b.score);
                            const predator = predatorsOnSquare[0];
                            const targetPrey = preyOnSquare[0];
                            
                            if (preyEatenThisRound.has(targetPrey.id) || predatorsReproducedThisRound.has(predator.id)) {
                                predatorsOnSquare.shift();
                                continue;
                            }

                            let eaten = false;
                            if(predator.score > targetPrey.score || (predator.score === targetPrey.score && Math.random() < 0.5)){
                                eaten = true;
                            }
                            
                            if(eaten){
                                newLogMessages.push(`Predator ${predator.id} (S:${predator.score}) ate Prey ${targetPrey.id} (S:${targetPrey.score}).`);
                                preyEatenThisRound.add(targetPrey.id);
                                predatorsReproducedThisRound.add(predator.id);
                                const s1 = Math.max(0, predator.score - 1);
                                const s2 = predator.score + 1;
                                newPredatorOffspring.push({ id: nextPredId++, score: s1, birthRound: round + 1, pos: { r, c } });
                                newPredatorOffspring.push({ id: nextPredId++, score: s2, birthRound: round + 1, pos: { r, c } });
                            }
                            predatorsOnSquare.shift();
                            if(eaten) preyOnSquare.shift(); else break;
                        }
                    }
                }
                if (newLogMessages.length === 0) {
                    addToLog('[Predation] No prey were eaten.');
                } else {
                     addToLog(`[Predation] ${newLogMessages.length} prey eaten.`);
                }
                setPrey(currentPrey.filter(p => !preyEatenThisRound.has(p.id)));
                setPredators([...currentPredators.filter(p => !predatorsReproducedThisRound.has(p.id)), ...newPredatorOffspring]);
                setSimulationStep(3);
                break;
            
            case 3: // Starvation
                const starvingPredators = new Set();
                const currentRoundForStarvation = round + 1;
                predators.forEach(p => { // using state from previous step
                    if (currentRoundForStarvation - p.birthRound >= 2) starvingPredators.add(p.id);
                });
                if (starvingPredators.size > 0) {
                     addToLog(`[Starvation] ${starvingPredators.size} predators starved.`);
                } else {
                     addToLog(`[Starvation] No predators starved this round.`);
                }
                setPredators(predators.filter(p => !starvingPredators.has(p.id)));
                setSimulationStep(4);
                break;
            
            case 4: // Prey Reproduction & End Round
                let preyToRepro = prey;
                let predsToRepro = predators;
                let preyReproducedThisRound = new Set();
                let newPreyOffspring = [];
                const preyLocations = {};
                preyToRepro.forEach(p => {
                    const key = `${p.pos.r},${p.pos.c}`;
                    if (!preyLocations[key]) preyLocations[key] = [];
                    preyLocations[key].push(p.id);
                });
                 Object.values(preyLocations).forEach(ids => {
                    if (ids.length === 1) {
                        const preyToReproduce = preyToRepro.find(p => p.id === ids[0]);
                        if(preyToReproduce){
                            preyReproducedThisRound.add(ids[0]);
                            const s1 = Math.max(0, preyToReproduce.score - 1);
                            const s2 = preyToReproduce.score + 1;
                            newPreyOffspring.push({ id: nextPreyId++, score: s1, pos: preyToReproduce.pos });
                            newPreyOffspring.push({ id: nextPreyId++, score: s2, pos: preyToReproduce.pos });
                        }
                    }
                });
                const finalPrey = [...preyToRepro.filter(p => !preyReproducedThisRound.has(p.id)), ...newPreyOffspring];
                const finalPredators = predsToRepro;
                if (preyReproducedThisRound.size > 0) {
                    addToLog(`[Prey Reproduction] ${preyReproducedThisRound.size} prey reproduced.`);
                } else {
                    addToLog(`[Prey Reproduction] No prey reproduced.`);
                }
                setPrey(finalPrey);
                setPredators(finalPredators);
                
                const currentRound = round + 1;
                setRound(currentRound);
                const stats = calculateStats(currentRound, finalPrey, finalPredators);
                setStatsHistory(gh => [...gh, stats]);
                setFullGameHistory(fgh => [...fgh, {round: currentRound, prey: finalPrey, predators: finalPredators}]);
                addToLog(`Round ${currentRound} finished. Prey: ${stats.preyCount}, Predators: ${stats.predCount}.`);
                
                if (finalPrey.length === 0 || finalPredators.length === 0 || currentRound >= 10) {
                    setIsSimulating(false);
                    addToLog("Game Over.");
                    setPlaybackRound(currentRound);
                }
                setSimulationStep(0);
                break;
            default:
                setSimulationStep(0);
        }
    }, [prey, predators, round, simulationStep, calculateStats, isGameOver]);

    useEffect(() => {
        if (isSimulating && gameMode === 'auto' && !isGameOver) {
            const timeoutId = setTimeout(advanceSimulation, 500);
            return () => clearTimeout(timeoutId);
        } else if(isGameOver && playbackRound === null) {
            setPlaybackRound(round);
            setIsSimulating(false);
        }
    }, [isSimulating, gameMode, isGameOver, advanceSimulation, round, playbackRound]);

     useEffect(() => {
        if (isPlaybackPlaying && playbackRound !== null) {
            const timeoutId = setTimeout(() => {
                setPlaybackRound(r => {
                    if (r < fullGameHistory.length - 1) {
                        return r + 1;
                    } else {
                        setIsPlaybackPlaying(false);
                        return r;
                    }
                });
            }, 1000);
            return () => clearTimeout(timeoutId);
        }
    }, [isPlaybackPlaying, playbackRound, fullGameHistory.length]);

    const { displayedPrey, displayedPredators, displayedRound } = useMemo(() => {
        if (playbackRound !== null && fullGameHistory[playbackRound]) {
            return {
                displayedPrey: fullGameHistory[playbackRound].prey,
                displayedPredators: fullGameHistory[playbackRound].predators,
                displayedRound: playbackRound
            };
        }
        return { displayedPrey: prey, displayedPredators: predators, displayedRound: round };
    }, [playbackRound, fullGameHistory, prey, predators, round]);


    const boardState = useMemo(() => {
        const board = Array.from({ length: GRID_SIZE }, () => Array.from({ length: GRID_SIZE }, () => ({ prey: [], predators: [] })));
        displayedPrey.forEach(p => {
            if (p.pos.r > 0) board[p.pos.r - 1][p.pos.c - 1].prey.push(p);
        });
        displayedPredators.forEach(p => {
            if (p.pos.r > 0) board[p.pos.r - 1][p.pos.c - 1].predators.push(p);
        });
        return board;
    }, [displayedPrey, displayedPredators]);
    
    const currentDistributionData = useMemo(() => {
        const data = [];
        const maxScore = Math.max(15, ...displayedPrey.map(p => p.score), ...displayedPredators.map(p=>p.score));
        
        const preyCounts = {};
        displayedPrey.forEach(p => { preyCounts[p.score] = (preyCounts[p.score] || 0) + 1; });
        
        const predCounts = {};
        displayedPredators.forEach(p => { predCounts[p.score] = (predCounts[p.score] || 0) + 1; });

        for (let i = 0; i <= maxScore; i++) {
            data.push({
                score: i,
                finalPrey: preyCounts[i] || 0,
                finalPred: predCounts[i] || 0,
            });
        }
        return data;
    }, [displayedPrey, displayedPredators]);
    
    const manualStepText = ["Start Next Round", "Disperse", "Predation", "Starvation", "Prey Reproduction & Finish"];

    return (
        <div className="bg-gray-900 text-gray-200 min-h-screen font-sans p-4">
            {showInstructions && <InstructionsModal onClose={() => setShowInstructions(false)} />}
            <div className="max-w-screen-2xl mx-auto">
                <header className="text-center mb-4">
                    <h1 className="text-4xl md:text-5xl font-bold text-cyan-400">Predator-Prey Simulation</h1>
                    <p className="text-gray-400">
                        {playbackRound !== null ? `Playback Round: ` : `Current Round: `} 
                        <span className="font-bold text-white">{displayedRound}</span>
                        {playbackRound !== null && ` / ${fullGameHistory.length - 1}`}
                    </p>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column: Board and Controls */}
                    <div className="lg:col-span-1 space-y-4">
                        <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
                            <h2 className="text-2xl font-semibold mb-3 text-center">Controls</h2>
                            <div className="flex justify-center items-center space-x-4 mb-4">
                               <button onClick={() => setShowInstructions(true)} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200">
                                    Instructions
                                </button>
                                <button onClick={initializeGame} className="bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-2 px-4 rounded transition-colors duration-200">
                                    Reset Game
                                </button>
                            </div>
                            
                            {!isGameOver ? (
                                <>
                                    <div className="flex space-x-2 bg-gray-700 p-1 rounded-lg mb-4">
                                        <button
                                            onClick={() => setGameMode('auto')}
                                            className={`w-1/2 py-2 rounded-md font-semibold transition-colors ${gameMode === 'auto' ? 'bg-cyan-500 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                                        > Auto Play </button>
                                        <button
                                            onClick={() => setGameMode('manual')}
                                            className={`w-1/2 py-2 rounded-md font-semibold transition-colors ${gameMode === 'manual' ? 'bg-cyan-500 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
                                        > Manual Play </button>
                                    </div>
                                    {gameMode === 'auto' ? (
                                        <button onClick={() => setIsSimulating(!isSimulating)} disabled={isGameOver} className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-500 text-white font-bold py-3 px-4 rounded text-lg">
                                            {isSimulating ? 'Pause Simulation' : 'Start Simulation'}
                                        </button>
                                    ) : (
                                        <button onClick={advanceSimulation} disabled={isGameOver} className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-500 text-white font-bold py-3 px-4 rounded text-lg">
                                            Next Step: {manualStepText[simulationStep]}
                                        </button>
                                    )}
                                </>
                            ) : (
                                <div className="space-y-4">
                                    <p className="text-center font-bold text-xl text-green-400">GAME OVER - Playback Mode</p>
                                    <div className="flex justify-center items-center space-x-4">
                                        <button onClick={() => setPlaybackRound(r => Math.max(0, r - 1))} disabled={playbackRound === 0} className="p-3 bg-cyan-600 hover:bg-cyan-700 rounded-full disabled:bg-gray-500"><StepBackwardIcon /></button>
                                        <button onClick={() => setIsPlaybackPlaying(p => !p)} className="p-4 bg-cyan-500 hover:bg-cyan-600 rounded-full text-2xl">
                                            {isPlaybackPlaying ? <PauseIcon /> : <PlayIcon />}
                                        </button>
                                        <button onClick={() => setPlaybackRound(r => Math.min(fullGameHistory.length - 1, r + 1))} disabled={playbackRound === fullGameHistory.length - 1} className="p-3 bg-cyan-600 hover:bg-cyan-700 rounded-full disabled:bg-gray-500"><StepForwardIcon /></button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
                            <h2 className="text-xl font-semibold mb-2">Game Board (5x5)</h2>
                            <div className="flex justify-center items-center space-x-6 mb-2 text-sm">
                                <div className="flex items-center space-x-2">
                                    <PreyIcon score="S" />
                                    <span>Prey (S = Score)</span>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <PredatorIcon score="S" birthRound="B" />
                                    <span>Predator (S=Score, B=Birth)</span>
                                </div>
                            </div>
                            <div className={`grid grid-cols-5 gap-1 bg-gray-900 p-2 rounded-md aspect-square`}>
                                {boardState.map((row, rIndex) =>
                                    row.map((cell, cIndex) => (
                                        <div key={`${rIndex}-${cIndex}`} className="bg-gray-700/50 rounded-md aspect-square flex flex-wrap items-center justify-center p-1 gap-1 overflow-hidden">
                                            {cell.prey.map(p => <PreyIcon key={`prey-${p.id}`} score={p.score} />)}
                                            {cell.predators.map(p => <PredatorIcon key={`pred-${p.id}`} score={p.score} birthRound={p.birthRound} />)}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
                            <h2 className="text-xl font-semibold mb-2">Event Log</h2>
                            <div className="h-64 bg-gray-900 rounded-md p-2 overflow-y-auto text-sm flex flex-col-reverse">
                                {log.map((msg, i) => <p key={i} className={`p-1 ${msg.startsWith('---') ? 'font-bold text-cyan-400' : ''}`}>{msg}</p>)}
                            </div>
                        </div>

                    </div>
                    {/* Right Column: Data and Graphs */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
                                <h3 className="text-lg font-semibold mb-2">Data Table 1: Round History</h3>
                                <div className="h-48 overflow-y-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="text-xs text-cyan-300 uppercase bg-gray-700">
                                        <tr>
                                            <th className="px-4 py-2">Round</th>
                                            <th className="px-4 py-2">Prey</th>
                                            <th className="px-4 py-2">Prey Scores</th>
                                            <th className="px-4 py-2">Prey Avg</th>
                                            <th className="px-4 py-2">Preds</th>
                                            <th className="px-4 py-2">Pred Scores</th>
                                            <th className="px-4 py-2">Pred Avg</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-gray-800">
                                        {statsHistory.map(h => (
                                            <tr key={`history-${h.round}`} className={`border-b border-gray-700 ${h.round === displayedRound ? 'bg-cyan-900/50' : ''}`}>
                                                <td className="px-4 py-1 font-medium">{h.round}</td>
                                                <td className="px-4 py-1">{h.preyCount}</td>
                                                <td className="px-4 py-1 text-xs">{h.preyScores}</td>
                                                <td className="px-4 py-1">{h.preyAvgScore}</td>
                                                <td className="px-4 py-1">{h.predCount}</td>
                                                <td className="px-4 py-1 text-xs">{h.predScores}</td>
                                                <td className="px-4 py-1">{h.predAvgScore}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                </div>
                            </div>
                            <div className="bg-gray-800 p-4 rounded-lg shadow-lg">
                                <h3 className="text-lg font-semibold mb-2">Data Table 2: Score Distribution</h3>
                                 <div className="h-48 overflow-y-auto">
                                <table className="w-full text-sm text-left">
                                     <thead className="text-xs text-cyan-300 uppercase bg-gray-700">
                                        <tr>
                                            <th className="px-4 py-2">Score</th>
                                            <th className="px-4 py-2"># Prey</th>
                                            <th className="px-4 py-2"># Preds</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-gray-800">
                                        {currentDistributionData.filter(d => d.finalPrey > 0 || d.finalPred > 0).map(d => (
                                            <tr key={`dist-${d.score}`} className="border-b border-gray-700">
                                                <td className="px-4 py-1 font-medium">{d.score}</td>
                                                <td className="px-4 py-1">{d.finalPrey}</td>
                                                <td className="px-4 py-1">{d.finalPred}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-gray-800 p-4 rounded-lg shadow-lg h-80">
                               <h3 className="text-lg font-semibold mb-2 text-center">Graph 3: Average Score Over Time</h3>
                                <ResponsiveContainer width="100%" height="90%">
                                    <LineChart data={statsHistory} margin={{ top: 5, right: 20, left: 20, bottom: 20 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568"/>
                                        <XAxis dataKey="round" stroke="#A0AEC0">
                                             <Label value="Round" offset={-15} position="insideBottom" />
                                        </XAxis>
                                        <YAxis stroke="#A0AEC0" domain={[0, 'dataMax + 2']}>
                                            <Label value="Average Score" angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} />
                                        </YAxis>
                                        <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}/>
                                        <Legend verticalAlign="top" />
                                        <Line type="monotone" dataKey="preyAvgScore" name="Prey Avg Score" stroke="#38B2AC" strokeWidth={2} />
                                        <Line type="monotone" dataKey="predAvgScore" name="Predator Avg Score" stroke="#E53E3E" strokeWidth={2} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="bg-gray-800 p-4 rounded-lg shadow-lg h-80">
                                <h3 className="text-lg font-semibold mb-2 text-center">Graph 4: Population Size Over Time</h3>
                                <ResponsiveContainer width="100%" height="90%">
                                    <LineChart data={statsHistory} margin={{ top: 5, right: 20, left: 20, bottom: 20 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568"/>
                                        <XAxis dataKey="round" stroke="#A0AEC0">
                                            <Label value="Round" offset={-15} position="insideBottom" />
                                        </XAxis>
                                        <YAxis stroke="#A0AEC0" domain={[0, 'dataMax + 5']}>
                                            <Label value="Population Size" angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} />
                                        </YAxis>
                                        <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}/>
                                        <Legend verticalAlign="top"/>
                                        <Line type="monotone" dataKey="preyCount" name="Prey Population" stroke="#38B2AC" strokeWidth={2} />
                                        <Line type="monotone" dataKey="predCount" name="Predator Population" stroke="#E53E3E" strokeWidth={2} />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-gray-800 p-4 rounded-lg shadow-lg h-80">
                                <h3 className="text-lg font-semibold mb-2 text-center">Graph 1: Prey Score Distribution</h3>
                                <ResponsiveContainer width="100%" height="90%">
                                    <BarChart data={currentDistributionData} margin={{ top: 5, right: 20, left: 20, bottom: 20 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568"/>
                                        <XAxis dataKey="score" stroke="#A0AEC0">
                                            <Label value="Camouflage Score" offset={-15} position="insideBottom" />
                                        </XAxis>
                                        <YAxis stroke="#A0AEC0" allowDecimals={false}>
                                            <Label value="Number of Prey" angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} />
                                        </YAxis>
                                        <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}/>
                                        <Legend verticalAlign="top"/>
                                        <Bar dataKey="finalPrey" fill="#38B2AC" name="Final Prey" />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="bg-gray-800 p-4 rounded-lg shadow-lg h-80">
                               <h3 className="text-lg font-semibold mb-2 text-center">Graph 2: Predator Score Distribution</h3>
                                <ResponsiveContainer width="100%" height="90%">
                                    <BarChart data={currentDistributionData} margin={{ top: 5, right: 20, left: 20, bottom: 20 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#4A5568"/>
                                        <XAxis dataKey="score" stroke="#A0AEC0">
                                            <Label value="Visual Acuity Score" offset={-15} position="insideBottom" />
                                        </XAxis>
                                        <YAxis stroke="#A0AEC0" allowDecimals={false}>
                                            <Label value="Number of Predators" angle={-90} position="insideLeft" style={{ textAnchor: 'middle' }} />
                                        </YAxis>
                                        <Tooltip contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}/>
                                        <Legend verticalAlign="top"/>
                                        <Bar dataKey="finalPred" fill="#E53E3E" name="Final Predators"/>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    </div>
                </div>

                {isGameOver && (
                    <div className="mt-6 bg-gray-800 p-6 rounded-lg shadow-lg">
                        <h2 className="text-2xl font-bold text-center text-cyan-400 mb-4">Final Data for Manual Graphing</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            
                            <div>
                                <h3 className="text-lg font-semibold mb-2 text-center">Graph 1: Prey Distribution</h3>
                                <div className="h-64 overflow-y-auto bg-gray-900 p-2 rounded">
                                    <table className="w-full text-sm text-left">
                                        <thead className="text-xs text-cyan-300 uppercase bg-gray-700">
                                            <tr><th className="px-4 py-2">Camouflage Score</th><th className="px-4 py-2">Number of Prey</th></tr>
                                        </thead>
                                        <tbody className="bg-gray-800">
                                            {currentDistributionData.filter(d => d.finalPrey > 0).map(d => (
                                                <tr key={`manual-prey-dist-${d.score}`} className="border-b border-gray-700"><td className="px-4 py-1">{d.score}</td><td className="px-4 py-1">{d.finalPrey}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                             <div>
                                <h3 className="text-lg font-semibold mb-2 text-center">Graph 2: Predator Distribution</h3>
                                <div className="h-64 overflow-y-auto bg-gray-900 p-2 rounded">
                                     <table className="w-full text-sm text-left">
                                        <thead className="text-xs text-cyan-300 uppercase bg-gray-700">
                                            <tr><th className="px-4 py-2">Visual Acuity Score</th><th className="px-4 py-2"># of Predators</th></tr>
                                        </thead>
                                        <tbody className="bg-gray-800">
                                            {currentDistributionData.filter(d => d.finalPred > 0).map(d => (
                                                <tr key={`manual-pred-dist-${d.score}`} className="border-b border-gray-700"><td className="px-4 py-1">{d.score}</td><td className="px-4 py-1">{d.finalPred}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            
                            <div>
                                <h3 className="text-lg font-semibold mb-2 text-center">Graph 4: Population Size</h3>
                                <div className="h-64 overflow-y-auto bg-gray-900 p-2 rounded">
                                     <table className="w-full text-sm text-left">
                                        <thead className="text-xs text-cyan-300 uppercase bg-gray-700">
                                            <tr><th className="px-4 py-2">Round</th><th className="px-4 py-2">Prey Population</th><th className="px-4 py-2">Predator Population</th></tr>
                                        </thead>
                                        <tbody className="bg-gray-800">
                                            {statsHistory.map(h => (
                                                <tr key={`manual-pop-${h.round}`} className="border-b border-gray-700"><td className="px-4 py-1">{h.round}</td><td className="px-4 py-1">{h.preyCount}</td><td className="px-4 py-1">{h.predCount}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold mb-2 text-center">Graph 3: Average Score</h3>
                                <div className="h-64 overflow-y-auto bg-gray-900 p-2 rounded">
                                    <table className="w-full text-sm text-left">
                                        <thead className="text-xs text-cyan-300 uppercase bg-gray-700">
                                            <tr><th className="px-4 py-2">Round</th><th className="px-4 py-2">Prey Avg Score</th><th className="px-4 py-2">Predator Avg Score</th></tr>
                                        </thead>
                                        <tbody className="bg-gray-800">
                                            {statsHistory.map(h => (
                                                <tr key={`manual-avg-${h.round}`} className="border-b border-gray-700"><td className="px-4 py-1">{h.round}</td><td className="px-4 py-1">{h.preyAvgScore}</td><td className="px-4 py-1">{h.predAvgScore}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

