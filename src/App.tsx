import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, AlertTriangle, Terminal, Cpu, Disc } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };

// Dummy AI generated music tracks proxied by procedural generation
const TRACKS = [
  { id: '0x0A', title: 'ANOMALY_SEQ_1.mp3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3' },
  { id: '0x0B', title: 'STATIC_VOID_DIRGE.ogg', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3' },
  { id: '0x0C', title: 'KERNEL_PANIC_HYMN.wav', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3' },
];

export default function App() {
  const [currentTrack, setCurrentTrack] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const directionRef = useRef(INITIAL_DIRECTION);
  
  const [logs, setLogs] = useState<string[]>(['SYS_BOOT...', 'AWAITING_INPUT...']);

  const addLog = useCallback((msg: string) => {
    setLogs(prev => {
      const timestamp = new Date().toISOString().split('T')[1].slice(0,8);
      return [...prev.slice(-3), `[${timestamp}] ${msg}`];
    });
  }, []);

  // Audio Controls
  const toggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      addLog('AUDIO_HALTED');
    } else {
      audioRef.current.play();
      addLog('AUDIO_PLAYING');
    }
    setIsPlaying(!isPlaying);
  };

  const skipAudio = () => {
    setCurrentTrack(prev => (prev + 1) % TRACKS.length);
    addLog('TRACK_SKIPPED');
    setIsPlaying(true);
  };

  useEffect(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrack, isPlaying]);

  // Snake Logic
  const spawnFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let fresh;
    while (true) {
      fresh = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      
      const isOccupied = currentSnake.some(s => s.x === fresh.x && s.y === fresh.y);
      if (!isOccupied) break;
    }
    setFood(fresh);
  }, []);

  const initSystem = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setIsRunning(true);
    spawnFood(INITIAL_SNAKE);
    addLog('SERPENT_ROUTINE_EXEC');
  };

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      const cDir = directionRef.current;
      switch(e.key.toLowerCase()) {
        case 'w': case 'arrowup': if (cDir.y !== 1) setDirection({ x: 0, y: -1 }); break;
        case 's': case 'arrowdown': if (cDir.y !== -1) setDirection({ x: 0, y: 1 }); break;
        case 'a': case 'arrowleft': if (cDir.x !== 1) setDirection({ x: -1, y: 0 }); break;
        case 'd': case 'arrowright': if (cDir.x !== -1) setDirection({ x: 1, y: 0 }); break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    if (!isRunning || gameOver) return;
    const tick = setInterval(() => {
      setSnake(prev => {
        const head = prev[0];
        const nx = head.x + directionRef.current.x;
        const ny = head.y + directionRef.current.y;

        // Collision logic
        if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE || prev.some(s => s.x === nx && s.y === ny)) {
          setGameOver(true);
          setIsRunning(false);
          addLog('FATAL_COLLISION');
          return prev;
        }

        const nextSnake = [{ x: nx, y: ny }, ...prev];
        if (nx === food.x && ny === food.y) {
          setScore(s => s + 8);
          spawnFood(nextSnake);
        } else {
          nextSnake.pop();
        }
        return nextSnake;
      });
    }, 100);
    return () => clearInterval(tick);
  }, [isRunning, gameOver, food, spawnFood, addLog]);

  // Framer Motion Animation Variants
  const tearVariant = {
    animate: {
      x: [0, -3, 0, 4, 0],
      skewX: [0, -2, 0, 2, 0],
      filter: ['hue-rotate(0deg)', 'hue-rotate(90deg)', 'hue-rotate(0deg)'],
      transition: { repeat: Infinity, duration: 4, ease: "linear", times: [0, 0.4, 0.42, 0.8, 0.82] }
    }
  };

  const uiEntrance = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
  };

  return (
    <div id="neural-serpent-root" className="min-h-screen w-full bg-[#050505] text-[#00FFFF] font-mono overflow-auto selection:bg-[#FF00FF] selection:text-[#000000] flex flex-col items-center py-10 relative">
      <motion.div 
        id="bg-scanlines"
        className="pointer-events-none fixed inset-0 z-50 opacity-20"
        style={{
          backgroundImage: 'linear-gradient(to bottom, transparent 50%, #000 50%)',
          backgroundSize: '100% 4px'
        }}
        animate={{ backgroundPosition: ['0px 0px', '0px 100px'] }}
        transition={{ ease: "linear", duration: 5, repeat: Infinity }}
      />
      
      <motion.div 
        id="bg-noise-flicker"
        className="pointer-events-none fixed inset-0 z-40 bg-[#00FFFF] mix-blend-overlay"
        animate={{ opacity: [0, 0.03, 0, 0.05, 0] }}
        transition={{ repeat: Infinity, duration: 0.2 }}
      />

      <div id="main-layout" className="w-full max-w-7xl px-4 flex flex-col xl:flex-row gap-8 items-start justify-center relative z-10">
        
        {/* LEFT COLUMN: Terminal Logs */}
        <motion.div 
          id="terminal-panel"
          variants={uiEntrance}
          initial="hidden"
          animate="visible"
          className="xl:w-1/4 w-full border border-[#00FFFF] bg-[#050505] p-4 shadow-[0_0_10px_#00FFFF] relative overflow-hidden"
        >
          <motion.div id="terminal-header" variants={tearVariant} animate="animate" className="flex items-center gap-2 mb-4">
            <Terminal />
            <h2 className="text-xl tracking-widest font-bold">TERM_7X</h2>
          </motion.div>

          <div id="terminal-output" className="h-24 xl:h-auto flex flex-col justify-end space-y-1 text-sm opacity-80">
            {logs.map((logMsg, i) => (
              <div id={`log-entry-${i}`} key={i} className="whitespace-nowrap break-all">{'> '} {logMsg}</div>
            ))}
          </div>
          
          <motion.div 
            id="terminal-cursor"
            className="w-3 h-4 bg-[#00FFFF] inline-block mt-2" 
            animate={{ opacity: [1, 0] }} 
            transition={{ repeat: Infinity, duration: 0.8 }} 
          />
        </motion.div>

        {/* CENTER COLUMN: SERPENTINE GAME GRID */}
        <motion.div 
          id="serpentine-container"
          variants={uiEntrance}
          initial="hidden"
          animate="visible"
          className="flex-1 flex flex-col border-[2px] border-[#FF00FF] p-2 bg-[#000000] shadow-[0_0_20px_#FF00FF]"
        >
          <div id="game-status-bar" className="flex justify-between bg-[#FF00FF] text-black font-bold px-3 py-1 mb-2 uppercase">
            <span>[ SIM_PROTOCOL ]</span>
            <span>MEM_ALLOC: {score.toString().padStart(4, '0')}B</span>
          </div>

          <div 
            id="game-grid-canvas"
            className="w-full aspect-square max-h-[60vh] mx-auto bg-[#0a0a0a] grid border border-[#FF00FF]/30 relative"
            style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)` }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              
              const isHead = snake[0].x === x && snake[0].y === y;
              const isBody = snake.some((s, idx) => idx !== 0 && s.x === x && s.y === y);
              const isFood = food.x === x && food.y === y;

              let cellStyle = 'bg-transparent border-[0.5px] border-[#00FFFF]/5';
              if (isHead) cellStyle = 'bg-[#FFFFFF] shadow-[0_0_10px_#FFFFFF] z-10';
              else if (isBody) cellStyle = 'bg-[#00FFFF] shadow-[0_0_5px_#00FFFF] z-10';

              return (
                <div 
                  key={i} 
                  id={`grid-cell-${x}-${y}`} 
                  className={`w-full h-full relative ${cellStyle}`}
                >
                  {isFood && (
                    <motion.div 
                      id={`food-entity-${x}-${y}`}
                      className="absolute inset-0 bg-[#FF00FF] z-10 shadow-[0_0_10px_#FF00FF]" 
                      animate={{ opacity: [1, 0.4, 1], scale: [1, 0.8, 1] }} 
                      transition={{ duration: 0.5, repeat: Infinity }} 
                    />
                  )}
                </div>
              );
            })}

            <AnimatePresence>
              {/* START SCREEN */}
              {!isRunning && !gameOver && (
                <motion.div 
                  id="menu-overlay-start"
                  initial={{ opacity: 0 }} 
                  animate={{ opacity: 1 }} 
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 backdrop-blur-sm"
                >
                  <button 
                    id="btn-execute-sequence"
                    onClick={initSystem}
                    className="px-6 py-3 border border-[#00FFFF] shadow-[0_0_15px_#00FFFF] hover:bg-[#00FFFF] hover:text-black font-bold uppercase transition-colors"
                  >
                    [ EXECUTE_SEQUENCE ]
                  </button>
                </motion.div>
              )}

              {/* GAME OVER SCREEN */}
              {gameOver && (
                <motion.div 
                  id="menu-overlay-error"
                  initial={{ opacity: 0, scale: 0.9 }} 
                  animate={{ opacity: 1, scale: 1 }} 
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/50 backdrop-blur-md border border-red-600 border-x-[10px]"
                >
                  <AlertTriangle id="icon-fatal-alert" className="text-red-500 mb-2" size={48} />
                  <motion.h2 
                    id="text-fatal-error"
                    animate={{ x: [-2, 2, -1, 1, 0] }} 
                    transition={{ repeat: Infinity, duration: 0.2 }}
                    className="text-2xl lg:text-3xl font-bold text-red-500 mb-6 bg-black px-4 py-2 shadow-[0_0_15px_red] text-center uppercase"
                  >
                    FATAL_EXCEPTION<br/>
                    <span className="text-sm">MEM_DUMP: {score}B</span>
                  </motion.h2>
                  <button 
                    id="btn-reboot-core"
                    onClick={initSystem}
                    className="px-6 py-2 border border-red-500 bg-red-950/50 hover:bg-red-500 hover:text-black font-bold uppercase transition-colors text-red-400"
                  >
                    [ REBOOT_CORE ]
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* RIGHT COLUMN: Audio Player */}
        <motion.div 
          id="audio-subsystem-panel"
          variants={uiEntrance}
          initial="hidden"
          animate="visible"
          className="xl:w-1/4 w-full border border-[#00FFFF] bg-[#050505] p-4 shadow-[0_0_10px_#00FFFF]"
        >
          <div id="audio-panel-title" className="flex items-center gap-2 mb-4 border-b border-[#00FFFF] pb-2">
            <Cpu size={20} />
            <span className="font-bold uppercase tracking-widest text-[#00FFFF]">AUDIO_MODULE</span>
          </div>

          <motion.div 
            id="audio-metadata-display"
            variants={tearVariant} animate="animate"
            className="border border-[#FF00FF] bg-[#FF00FF]/10 p-3 mb-4 overflow-hidden relative"
          >
            <div id="audio-stream-id" className="text-xs text-[#FF00FF] mb-1 font-bold">STREAM_ID: {TRACKS[currentTrack].id}</div>
            <div id="audio-track-title" className="text-sm font-bold truncate text-[#00FFFF]">{TRACKS[currentTrack].title}</div>
            
            {isPlaying && (
              <motion.div 
                id="audio-playback-progress"
                className="absolute bottom-0 left-0 h-1 bg-[#00FFFF]"
                animate={{ width: ['0%', '100%'] }}
                transition={{ duration: 60, ease: "linear", repeat: Infinity }}
              />
            )}
            <Disc id="audio-spinning-disk" className={`absolute right-2 top-2 text-[#FF00FF]/50 ${isPlaying ? 'animate-spin' : ''}`} size={24} />
          </motion.div>

          <div id="audio-controls-group" className="grid grid-cols-2 gap-2">
            <button 
              id="btn-audio-toggle"
              onClick={toggleAudio}
              className="flex justify-center items-center gap-2 p-3 border border-[#00FFFF] hover:bg-[#00FFFF] hover:text-black uppercase text-xs font-bold transition-colors"
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} />}
              {isPlaying ? 'HALT' : 'EXEC'}
            </button>
            <button 
              id="btn-audio-skip"
              onClick={skipAudio}
              className="flex justify-center items-center gap-2 p-3 border border-[#00FFFF] hover:bg-[#00FFFF] hover:text-black uppercase text-xs font-bold transition-colors"
            >
              <SkipForward size={16} /> SKIP
            </button>
          </div>

          <audio 
            id="core-audio-element"
            ref={audioRef}
            src={TRACKS[currentTrack].url}
            onEnded={skipAudio}
            className="hidden"
          />

          <div id="audio-network-status" className="mt-6 flex justify-between text-[10px] text-[#00FFFF]/60 border-t border-[#00FFFF]/20 pt-2 font-bold uppercase">
            <span id="network-ping-display">PING: {Math.floor(Math.random() * 50 + 10)}ms</span>
            <span id="network-uplink-display">UPLINK: {isPlaying ? 'ACTIVE' : 'IDLE'}</span>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
