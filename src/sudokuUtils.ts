// src/sudokuUtils.ts

// Tipe data untuk papan 9x9
export type Board = (number | null)[][];

const BLANK = null;

// Cek apakah angka aman ditaruh di posisi (row, col)
function isSafe(board: Board, row: number, col: number, num: number): boolean {
  // Cek Baris & Kolom
  for (let x = 0; x < 9; x++) {
    if (board[row][x] === num || board[x][col] === num) return false;
  }

  // Cek Kotak 3x3
  const startRow = row - (row % 3);
  const startCol = col - (col % 3);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board[i + startRow][j + startCol] === num) return false;
    }
  }
  return true;
}

// Fungsi Solver (Backtracking) untuk mengisi papan
function solveSudoku(board: Board): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === BLANK) {
        // Coba angka 1-9 secara acak agar hasil generate random
        const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
        
        for (let num of nums) {
          if (isSafe(board, row, col, num)) {
            board[row][col] = num;
            if (solveSudoku(board)) return true;
            board[row][col] = BLANK;
          }
        }
        return false;
      }
    }
  }
  return true;
}

// Generator Soal Utama
export function generateSudoku(difficulty: number = 40): { initial: Board, solved: Board } {
  // 1. Buat papan kosong
  const solved: Board = Array(9).fill(null).map(() => Array(9).fill(BLANK));

  // 2. Isi papan sampai penuh (solved state) dengan angka random
  solveSudoku(solved);

  // 3. Copy papan untuk dijadikan soal (initial)
  const initial: Board = solved.map(row => [...row]);

  // 4. Hapus beberapa angka berdasarkan difficulty (semakin besar angka, semakin susah)
  let attempts = difficulty;
  while (attempts > 0) {
    let row = Math.floor(Math.random() * 9);
    let col = Math.floor(Math.random() * 9);
    if (initial[row][col] !== BLANK) {
      initial[row][col] = BLANK;
      attempts--;
    }
  }

  return { initial, solved };
}