/**
 * Confetti Component
 * 
 * Displays celebratory confetti animation for major completions.
 * Uses CSS animations for performance.
 * 
 * @validates Requirements 26.1
 */

import React, { useEffect, useState, useCallback, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';

// ============ Types ============

interface ConfettiPiece {
  id: number;
  x: number;
  color: string;
  delay: number;
  duration: number;
  size: number;
}

interface ConfettiContextValue {
  showConfetti: () => void;
  isActive: boolean;
}

// ============ Constants ============

const CONFETTI_COLORS = [
  '#6366f1', // Primary
  '#22c55e', // Success
  '#f59e0b', // Warning
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#8b5cf6', // Purple
];

const CONFETTI_COUNT = 50;
const ANIMATION_DURATION = 3000;

// ============ Context ============

const ConfettiContext = createContext<ConfettiContextValue | undefined>(undefined);

// ============ Confetti Piece Component ============

interface ConfettiPieceProps {
  piece: ConfettiPiece;
}

const ConfettiPieceComponent: React.FC<ConfettiPieceProps> = ({ piece }) => {
  return (
    <div
      className="confetti-piece"
      style={{
        left: `${piece.x}%`,
        backgroundColor: piece.color,
        animationDelay: `${piece.delay}s`,
        animationDuration: `${piece.duration}s`,
        width: `${piece.size}px`,
        height: `${piece.size}px`,
      }}
      aria-hidden="true"
    />
  );
};

// ============ Confetti Container Component ============

interface ConfettiContainerProps {
  isActive: boolean;
  onComplete: () => void;
}

const ConfettiContainer: React.FC<ConfettiContainerProps> = ({ isActive, onComplete }) => {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (isActive) {
      // Generate confetti pieces
      const newPieces: ConfettiPiece[] = Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
        id: i,
        x: Math.random() * 100,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        delay: Math.random() * 0.5,
        duration: 2 + Math.random() * 1,
        size: 8 + Math.random() * 8,
      }));
      setPieces(newPieces);

      // Clean up after animation
      const timer = setTimeout(() => {
        onComplete();
        setPieces([]);
      }, ANIMATION_DURATION);

      return () => clearTimeout(timer);
    }
  }, [isActive, onComplete]);

  if (!isActive || pieces.length === 0) return null;

  return createPortal(
    <div className="confetti-container" aria-hidden="true">
      {pieces.map((piece) => (
        <ConfettiPieceComponent key={piece.id} piece={piece} />
      ))}
    </div>,
    document.body
  );
};

// ============ Provider ============

interface ConfettiProviderProps {
  children: React.ReactNode;
}

export function ConfettiProvider({ children }: ConfettiProviderProps) {
  const [isActive, setIsActive] = useState(false);

  const showConfetti = useCallback(() => {
    setIsActive(true);
  }, []);

  const handleComplete = useCallback(() => {
    setIsActive(false);
  }, []);

  const contextValue: ConfettiContextValue = {
    showConfetti,
    isActive,
  };

  return (
    <ConfettiContext.Provider value={contextValue}>
      {children}
      <ConfettiContainer isActive={isActive} onComplete={handleComplete} />
    </ConfettiContext.Provider>
  );
}

// ============ Hook ============

export function useConfetti(): ConfettiContextValue {
  const context = useContext(ConfettiContext);

  if (context === undefined) {
    throw new Error('useConfetti must be used within a ConfettiProvider');
  }

  return context;
}

export default ConfettiContext;
