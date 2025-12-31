import { useState, useEffect, useCallback } from 'react';
import { generateSudoku, type Board } from './sudokuUtils';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';

type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Impossible';

const DIFFICULTY_MAP: Record<Difficulty, number> = {
  Easy: 30,
  Medium: 40,
  Hard: 50,
  Impossible: 65 
};

function App() {
  const [initialBoard, setInitialBoard] = useState<Board>([]);
  const [board, setBoard] = useState<Board>([]);
  const [solvedBoard, setSolvedBoard] = useState<Board>([]);
  const [selectedPos, setSelectedPos] = useState<[number, number] | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [isWon, setIsWon] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>('Easy');
  const [seconds, setSeconds] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [isShaking, setIsShaking] = useState(false);

  const MAX_MISTAKES = 3;
  const isGameOver = mistakes >= MAX_MISTAKES;

  // --- Timer ---
  useEffect(() => {
    let interval: number;
    if (isActive && !isWon && !isGameOver) {
      interval = setInterval(() => setSeconds(s => s + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isActive, isWon, isGameOver]);

  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const startNewGame = useCallback((diff: Difficulty = difficulty) => {
    const holes = DIFFICULTY_MAP[diff];
    const { initial, solved } = generateSudoku(holes); 
    setInitialBoard(initial);
    setSolvedBoard(solved);
    setBoard(initial.map(row => [...row]));
    setMistakes(0);
    setIsWon(false);
    setSelectedPos(null);
    setSeconds(0);
    setIsActive(true);
    setDifficulty(diff);
  }, [difficulty]);

  useEffect(() => {
    const { initial, solved } = generateSudoku(DIFFICULTY_MAP['Easy']);
    setInitialBoard(initial);
    setSolvedBoard(solved);
    setBoard(initial.map(row => [...row]));
    setIsActive(true);
  }, []);

  useEffect(() => {
    if (board.length > 0 && !isGameOver) {
      const isFull = board.every(row => row.every(cell => cell !== null));
      if (isFull) {
        const isCorrect = JSON.stringify(board) === JSON.stringify(solvedBoard);
        if (isCorrect && !isWon) {
          setIsWon(true);
          setIsActive(false);
          triggerWinAnimation();
        }
      }
    }
  }, [board, solvedBoard, isWon, isGameOver]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!selectedPos || isWon || isGameOver) return;
      if (e.key >= '1' && e.key <= '9') handleNumberInput(parseInt(e.key));
      else if (e.key === 'Backspace' || e.key === 'Delete') handleNumberInput(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedPos, isWon, isGameOver, board]);

  const triggerWinAnimation = () => {
    const duration = 3000;
    const end = Date.now() + duration;
    const frame = () => {
      confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#60A5FA', '#34D399', '#F87171'] });
      confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#60A5FA', '#34D399', '#F87171'] });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  };

  const triggerShake = () => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  const handleNumberInput = (num: number | null) => {
    if (!selectedPos || isWon || isGameOver) return;
    const [r, c] = selectedPos;
    
    if (initialBoard[r][c] !== null) return;
    if (board[r][c] === solvedBoard[r][c]) return;

    if (num !== null) {
      const currentCount = board.flat().filter(n => n === num).length;
      if (currentCount >= 9) return; 
    }

    const newBoard = [...board];
    newBoard[r] = [...newBoard[r]];
    newBoard[r][c] = num;
    setBoard(newBoard);

    if (num !== null && num !== solvedBoard[r][c]) {
      setMistakes(prev => prev + 1);
      triggerShake();
    }
  };

  const counts = getNumberCounts(board);
  const isSelected = (r: number, c: number) => selectedPos?.[0] === r && selectedPos?.[1] === c;

  if (!board.length) return null;

  return (
    <div className="h-[100dvh] w-full bg-gray-50 text-gray-900 flex flex-col items-center justify-between py-2 sm:py-6 font-sans select-none overflow-hidden">
      
      {/* 1. Header & Difficulty */}
      <div className="w-full max-w-lg px-4 flex flex-col gap-2 shrink-0">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-black tracking-tight">Sudoku</h1>
          <div className="flex bg-gray-200/50 p-1 rounded-lg">
            {(['Easy', 'Medium', 'Hard', 'Impossible'] as Difficulty[]).map((level) => (
              <button
                key={level}
                onClick={() => startNewGame(level)}
                className={`px-2 sm:px-3 py-1 rounded-md text-[10px] sm:text-xs font-bold transition-all ${
                  difficulty === level 
                    ? 'bg-black text-white shadow-sm' 
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                {level === 'Impossible' ? '💀' : level}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-between items-center">
          <div className="font-mono text-lg font-bold text-gray-700 bg-white px-3 py-0.5 rounded border border-gray-100 shadow-sm">
            {formatTime(seconds)}
          </div>
          <div className="flex items-center gap-1">
             <span className="text-[10px] font-bold text-gray-400 uppercase mr-1">Mistakes</span>
             {[...Array(MAX_MISTAKES)].map((_, i) => (
                <span key={i} className={`text-xl font-black ${i < mistakes ? 'text-red-500' : 'text-gray-200'}`}>X</span>
             ))}
          </div>
        </div>
      </div>

      {/* 2. Papan Sudoku */}
      <div className="w-full grow flex items-center justify-center p-2 overflow-hidden">
        <motion.div 
          animate={isShaking ? { x: [-5, 5, -5, 5, 0] } : {}}
          transition={{ duration: 0.4 }}
          // Border luar tebal (border-4)
          className="w-full max-w-lg md:max-w-[60vh] aspect-square mx-auto relative shadow-xl rounded-sm border-4 border-black bg-black grid grid-cols-9 gap-[1px]"
        >
          {/* Overlay Result */}
          <AnimatePresence>
            {(isWon || isGameOver) && (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/95 backdrop-blur-sm p-4 text-center"
              >
                <h2 className={`text-3xl sm:text-4xl font-black mb-2 ${isWon ? 'text-black' : 'text-red-600'}`}>
                  {isWon ? 'SELESAI!' : 'GAME OVER'}
                </h2>
                <p className="text-gray-500 mb-6 font-medium text-sm sm:text-base">{isWon ? `Waktu: ${formatTime(seconds)}` : 'Jangan menyerah!'}</p>
                <button 
                  onClick={() => startNewGame(difficulty)} 
                  className={`px-6 py-2 sm:px-8 sm:py-3 rounded-full font-bold shadow-lg text-white text-sm sm:text-base ${isWon ? 'bg-black' : 'bg-red-600'}`}
                >
                  Main Lagi
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Grid Cells */}
          {board.map((row, r) => (
            row.map((cell, c) => {
              // --- LOGIC GARIS TEBAL 3x3 (FIXED) ---
              // Kita gunakan Border CSS langsung, bukan margin
              const isThickBottom = (r + 1) % 3 === 0 && r !== 8;
              const isThickRight = (c + 1) % 3 === 0 && c !== 8;
              
              const isOriginal = initialBoard[r][c] !== null;
              const isErr = cell !== null && cell !== solvedBoard[r][c];
              
              const isSelectedCell = selectedPos?.[0] === r && selectedPos?.[1] === c;
              const selectedValue = selectedPos ? board[selectedPos[0]][selectedPos[1]] : null;
              const isSameNumber = selectedValue !== null && cell === selectedValue;
              const isRelatedArea = selectedPos && (selectedPos[0] === r || selectedPos[1] === c);

              return (
                <div
                  key={`${r}-${c}`}
                  onPointerDown={(e) => { e.preventDefault(); !isGameOver && setSelectedPos([r, c]); }}
                  className={`
                    aspect-square w-full h-full
                    flex items-center justify-center 
                    text-[length:min(6vw,32px)] sm:text-2xl md:text-3xl font-medium
                    cursor-pointer select-none bg-white relative
                    
                    /* GARIS TEBAL 3x3 (Z-Index tinggi biar numpuk garis tipis) */
                    ${isThickRight ? '!border-r-[2px] md:!border-r-[3px] !border-black z-10' : ''} 
                    ${isThickBottom ? '!border-b-[2px] md:!border-b-[3px] !border-black z-10' : ''}

                    ${isGameOver ? 'cursor-default' : 'active:bg-blue-100'}
                    ${isSelectedCell ? '!bg-blue-600 !text-white z-20' : ''} 
                    ${!isSelectedCell && isSameNumber ? '!bg-blue-200' : ''}
                    ${!isSelectedCell && !isSameNumber && isRelatedArea ? '!bg-gray-100' : ''}
                    ${isErr && !isOriginal ? '!bg-red-100 !text-red-600' : ''}
                    ${isOriginal ? 'font-bold text-black' : 'text-blue-600'}
                    ${isSelectedCell ? '!text-white' : ''}
                  `}
                >
                  {cell}
                </div>
              );
            })
          ))}
        </motion.div>
      </div>

      {/* 3. Numpad */}
      <div className="w-full max-w-lg px-4 pb-2 sm:pb-4 shrink-0 transition-opacity duration-300">
        <div className={`grid grid-cols-5 gap-2 ${isGameOver ? 'opacity-50 pointer-events-none' : ''}`}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
            const isFinished = (counts[num] || 0) >= 9;
            return (
              <button
                key={num}
                onClick={() => handleNumberInput(num)}
                className={`
                  aspect-[4/3] sm:h-14 md:h-16
                  bg-white border-b-4 border-gray-200 rounded-xl 
                  text-xl sm:text-2xl font-bold text-gray-700 
                  active:border-b-0 active:translate-y-1 transition-all touch-manipulation
                  ${isFinished ? 'invisible pointer-events-none' : ''}
                `}
              >
                {num}
              </button>
            );
          })}
          <button
            onClick={() => handleNumberInput(null)}
            className="col-span-1 aspect-[4/3] sm:h-14 md:h-16 bg-red-50 border-b-4 border-red-200 rounded-xl text-red-500 font-bold flex items-center justify-center active:border-b-0 active:translate-y-1 transition-all"
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  );
}

function getNumberCounts(board: Board) {
  const counts: Record<number, number> = {};
  board.forEach(row => { row.forEach(cell => { if (cell !== null) counts[cell] = (counts[cell] || 0) + 1; }); });
  return counts;
}

export default App;