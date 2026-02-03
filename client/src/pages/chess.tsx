import { useState, useEffect, useCallback } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { Chess, Square, Move } from "chess.js";
import { Crown, Trophy, RotateCcw, Zap, Brain, Skull, Target } from "lucide-react";

type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
type PieceColor = 'w' | 'b';

interface ChessPiece {
  type: PieceType;
  color: PieceColor;
}

const PIECE_SYMBOLS: Record<PieceColor, Record<PieceType, string>> = {
  w: { p: '\u2659', n: '\u2658', b: '\u2657', r: '\u2656', q: '\u2655', k: '\u2654' },
  b: { p: '\u265F', n: '\u265E', b: '\u265D', r: '\u265C', q: '\u265B', k: '\u265A' }
};

const DIFFICULTIES = [
  { id: 'easy', name: 'Beginner', icon: Target, depth: 1, badge: 'Chess Rookie', xp: 10, color: 'text-green-500' },
  { id: 'medium', name: 'Warrior', icon: Zap, depth: 2, badge: 'Chess Warrior', xp: 25, color: 'text-yellow-500' },
  { id: 'hard', name: 'Master', icon: Brain, depth: 3, badge: 'Chess Master', xp: 50, color: 'text-orange-500', customColor: true },
  { id: 'impossible', name: 'Impossible', icon: Skull, depth: 4, badge: 'Chess God', xp: 100, color: 'text-red-500', customFont: true },
];

export default function ChessGame() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [game, setGame] = useState(() => new Chess());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [validMoves, setValidMoves] = useState<Square[]>([]);
  const [difficulty, setDifficulty] = useState('easy');
  const [gameState, setGameState] = useState<'playing' | 'won' | 'lost' | 'draw'>('playing');
  const [thinking, setThinking] = useState(false);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);

  const recordWin = useMutation({
    mutationFn: async (difficultyLevel: string) => {
      const res = await fetch('/api/chess/win', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ difficulty: difficultyLevel }),
        credentials: 'include',
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
    }
  });

  const evaluateBoard = (chess: Chess): number => {
    const pieceValues: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    let score = 0;
    
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const square = String.fromCharCode(97 + j) + (8 - i) as Square;
        const piece = chess.get(square);
        if (piece) {
          const value = pieceValues[piece.type];
          score += piece.color === 'b' ? value : -value;
        }
      }
    }
    return score;
  };

  const minimax = (chess: Chess, depth: number, alpha: number, beta: number, isMaximizing: boolean): number => {
    if (depth === 0 || chess.isGameOver()) {
      return evaluateBoard(chess);
    }

    const moves = chess.moves();
    
    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of moves) {
        chess.move(move);
        const evalScore = minimax(chess, depth - 1, alpha, beta, false);
        chess.undo();
        maxEval = Math.max(maxEval, evalScore);
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of moves) {
        chess.move(move);
        const evalScore = minimax(chess, depth - 1, alpha, beta, true);
        chess.undo();
        minEval = Math.min(minEval, evalScore);
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  };

  const makeAIMove = useCallback(() => {
    if (game.isGameOver() || game.turn() === 'w') return;

    setThinking(true);
    
    setTimeout(() => {
      const moves = game.moves({ verbose: true });
      if (moves.length === 0) return;

      const diffConfig = DIFFICULTIES.find(d => d.id === difficulty);
      const depth = diffConfig?.depth || 2;

      let bestMove: Move | null = null;
      let bestValue = -Infinity;

      // Add randomness for easier difficulties
      const randomFactor = difficulty === 'easy' ? 0.3 : difficulty === 'medium' ? 0.1 : 0;

      for (const move of moves) {
        game.move(move);
        const moveValue = minimax(game, depth - 1, -Infinity, Infinity, false);
        game.undo();

        // Add some randomness
        const adjustedValue = moveValue + (Math.random() * randomFactor * 10);
        
        if (adjustedValue > bestValue) {
          bestValue = adjustedValue;
          bestMove = move;
        }
      }

      // For easy mode, sometimes make a random move
      if (difficulty === 'easy' && Math.random() < 0.2) {
        bestMove = moves[Math.floor(Math.random() * moves.length)];
      }

      if (bestMove) {
        const newGame = new Chess(game.fen());
        newGame.move(bestMove);
        setGame(newGame);
        setMoveHistory(prev => [...prev, `AI: ${bestMove.san}`]);

        if (newGame.isCheckmate()) {
          setGameState('lost');
        } else if (newGame.isDraw()) {
          setGameState('draw');
        }
      }
      
      setThinking(false);
    }, 500);
  }, [game, difficulty]);

  useEffect(() => {
    if (game.turn() === 'b' && gameState === 'playing') {
      makeAIMove();
    }
  }, [game, gameState, makeAIMove]);

  const handleSquareClick = (square: Square) => {
    if (gameState !== 'playing' || thinking || game.turn() !== 'w') return;

    const piece = game.get(square);

    if (selectedSquare) {
      // Try to make a move
      const move = validMoves.find(m => m === square);
      if (move) {
        const newGame = new Chess(game.fen());
        try {
          const result = newGame.move({ from: selectedSquare, to: square, promotion: 'q' });
          if (result) {
            setGame(newGame);
            setMoveHistory(prev => [...prev, `You: ${result.san}`]);
            
            if (newGame.isCheckmate()) {
              setGameState('won');
              const diffConfig = DIFFICULTIES.find(d => d.id === difficulty);
              toast({
                title: `Victory! You earned the ${diffConfig?.badge} badge!`,
                description: `+${diffConfig?.xp} XP added to your profile`,
              });
              recordWin.mutate(difficulty);
            } else if (newGame.isDraw()) {
              setGameState('draw');
            }
          }
        } catch (e) {
          // Invalid move
        }
      }
      setSelectedSquare(null);
      setValidMoves([]);
    } else if (piece && piece.color === 'w') {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true });
      setValidMoves(moves.map(m => m.to as Square));
    }
  };

  const resetGame = () => {
    setGame(new Chess());
    setSelectedSquare(null);
    setValidMoves([]);
    setGameState('playing');
    setMoveHistory([]);
  };

  const renderBoard = () => {
    const squares = [];
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const square = String.fromCharCode(97 + col) + (8 - row) as Square;
        const piece = game.get(square);
        const isLight = (row + col) % 2 === 0;
        const isSelected = selectedSquare === square;
        const isValidMove = validMoves.includes(square);
        const isCheck = game.isCheck() && piece?.type === 'k' && piece.color === game.turn();
        const isLastMove = moveHistory.length > 0;

        squares.push(
          <motion.div
            key={square}
            className={`
              aspect-square flex items-center justify-center cursor-pointer relative transition-all duration-150
              ${isLight 
                ? 'bg-gradient-to-br from-amber-50 to-amber-100' 
                : 'bg-gradient-to-br from-amber-600 to-amber-700'}
              ${isSelected ? 'ring-4 ring-primary ring-inset shadow-lg shadow-primary/30' : ''}
              ${isCheck ? 'bg-gradient-to-br from-red-400 to-red-600 animate-pulse' : ''}
              ${isValidMove && piece ? 'ring-2 ring-red-400 ring-inset' : ''}
            `}
            onClick={() => handleSquareClick(square)}
            data-testid={`square-${square}`}
          >
            {piece && (
              <span 
                className="text-4xl md:text-5xl lg:text-6xl select-none"
                style={{
                  color: piece.color === 'w' ? '#ffffff' : '#1a1a1a',
                  textShadow: piece.color === 'w' 
                    ? '0 0 3px #000, 0 0 5px #000, 1px 1px 2px #000, -1px -1px 2px #000' 
                    : '0 0 2px #fff, 0 0 4px #fff',
                  WebkitTextStroke: piece.color === 'w' ? '1px #333' : '0.5px #666',
                }}
              >
                {PIECE_SYMBOLS[piece.color][piece.type]}
              </span>
            )}
            {isValidMove && !piece && (
              <div className="w-4 h-4 rounded-full bg-primary/50 shadow-lg shadow-primary/30" />
            )}
            {/* Square label for corners */}
            {col === 0 && (
              <span className={`absolute left-1 top-1 text-xs font-bold opacity-40 ${isLight ? 'text-amber-700' : 'text-amber-200'}`}>
                {8 - row}
              </span>
            )}
            {row === 7 && (
              <span className={`absolute right-1 bottom-1 text-xs font-bold opacity-40 ${isLight ? 'text-amber-700' : 'text-amber-200'}`}>
                {String.fromCharCode(97 + col)}
              </span>
            )}
          </motion.div>
        );
      }
    }
    return squares;
  };

  const currentDiff = DIFFICULTIES.find(d => d.id === difficulty);

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            <Crown className="w-3 h-3 mr-1" /> Arcade Mode
          </Badge>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-2">
            Chess vs <span className="text-primary">AI</span>
          </h1>
          <p className="text-muted-foreground">
            Beat the AI to earn badges, XP, and custom username styles!
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Game Board */}
          <div className="lg:col-span-2">
            <Card className="p-6 bg-gradient-to-br from-card to-card/80 border-amber-900/20">
              <div className="relative">
                {/* Board frame */}
                <div className="absolute -inset-3 bg-gradient-to-br from-amber-800 via-amber-900 to-amber-950 rounded-xl shadow-2xl" />
                <div className="absolute -inset-2 bg-gradient-to-br from-amber-700 to-amber-800 rounded-lg" />
                {/* Actual board */}
                <div className="relative grid grid-cols-8 gap-0 rounded-md overflow-hidden max-w-lg mx-auto shadow-inner">
                  {renderBoard()}
                </div>
              </div>

              {/* Status Bar */}
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {thinking && (
                    <Badge variant="secondary" className="animate-pulse">
                      <Brain className="w-3 h-3 mr-1" /> AI Thinking...
                    </Badge>
                  )}
                  {game.isCheck() && gameState === 'playing' && (
                    <Badge variant="destructive">Check!</Badge>
                  )}
                </div>
                <Button onClick={resetGame} variant="outline" size="sm" data-testid="button-reset-game">
                  <RotateCcw className="w-4 h-4 mr-2" /> New Game
                </Button>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Difficulty Selector */}
            <Card className="p-4 bg-card">
              <h3 className="font-bold mb-3">Difficulty</h3>
              <Select value={difficulty} onValueChange={(v) => { setDifficulty(v); resetGame(); }}>
                <SelectTrigger data-testid="select-difficulty">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DIFFICULTIES.map(d => (
                    <SelectItem key={d.id} value={d.id}>
                      <div className="flex items-center gap-2">
                        <d.icon className={`w-4 h-4 ${d.color}`} />
                        <span>{d.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Card>

            {/* Rewards */}
            <Card className="p-4 bg-card">
              <h3 className="font-bold mb-3">Win Rewards</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className={currentDiff?.color}>Badge:</span>
                  <span className="font-medium">{currentDiff?.badge}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">XP:</span>
                  <span className="font-medium text-primary">+{currentDiff?.xp}</span>
                </div>
                {currentDiff?.customColor && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bonus:</span>
                    <span className="font-medium text-orange-500">Custom Username Color</span>
                  </div>
                )}
                {currentDiff?.customFont && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Bonus:</span>
                    <span className="font-medium text-red-500">Animated Username</span>
                  </div>
                )}
              </div>
            </Card>

            {/* Move History */}
            <Card className="p-4 bg-card max-h-48 overflow-y-auto">
              <h3 className="font-bold mb-3">Moves</h3>
              <div className="space-y-1 text-sm font-mono">
                {moveHistory.length === 0 ? (
                  <p className="text-muted-foreground">Make your first move...</p>
                ) : (
                  moveHistory.map((move, i) => (
                    <div key={i} className={move.startsWith('You') ? 'text-primary' : 'text-muted-foreground'}>
                      {move}
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </div>

        {/* Game Over Modal */}
        <AnimatePresence>
          {gameState !== 'playing' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
              onClick={resetGame}
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="bg-card p-8 rounded-xl text-center max-w-md mx-4"
                onClick={e => e.stopPropagation()}
              >
                {gameState === 'won' && (
                  <>
                    <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                    <h2 className="text-3xl font-display font-bold mb-2">Victory!</h2>
                    <p className="text-muted-foreground mb-2">
                      You defeated the AI on {currentDiff?.name} mode!
                    </p>
                    <Badge className={`${currentDiff?.color} mb-4`}>
                      {currentDiff?.badge} Badge Earned!
                    </Badge>
                    <p className="text-primary font-bold mb-6">+{currentDiff?.xp} XP</p>
                  </>
                )}
                {gameState === 'lost' && (
                  <>
                    <Skull className="w-16 h-16 text-red-500 mx-auto mb-4" />
                    <h2 className="text-3xl font-display font-bold mb-2">Checkmate!</h2>
                    <p className="text-muted-foreground mb-6">The AI wins this round. Try again!</p>
                  </>
                )}
                {gameState === 'draw' && (
                  <>
                    <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center text-3xl">
                      =
                    </div>
                    <h2 className="text-3xl font-display font-bold mb-2">Draw!</h2>
                    <p className="text-muted-foreground mb-6">A well-fought battle!</p>
                  </>
                )}
                <Button onClick={resetGame} className="w-full" data-testid="button-play-again">
                  <RotateCcw className="w-4 h-4 mr-2" /> Play Again
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  );
}
