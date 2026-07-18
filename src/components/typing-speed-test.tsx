'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RotateCcw, Keyboard, Clock, Target, Zap } from 'lucide-react';

// ── AWS Theme Constants ──────────────────────────────────────────────
const THEME = {
  bg: '#232f3e',
  container: '#37475a',
  text: '#ffffff',
  textMuted: '#8b9cb6',
  accent: '#ff9900',
  correct: '#4caf50',
  incorrect: '#ef5350',
  border: '#4a5568',
} as const;

// ── Typing Texts Pool ────────────────────────────────────────────────
const TYPING_TEXTS = [
  "The quick brown fox jumps over the lazy dog near the riverbank while the sun sets behind the mountains casting long shadows across the valley floor. This creates a serene atmosphere that invites reflection and peaceful contemplation of nature and its beauty.",
  "Programming is the art of telling a computer what to do through carefully crafted instructions that follow precise syntax and logical structure. Good code reads like well written prose and is a joy to maintain and extend over time by any developer.",
  "Every great developer you know got there by solving problems they were unqualified to solve until they actually did it and learned from the experience. The journey from beginner to expert is paved with countless hours of deliberate practice and deep focus.",
  "The best way to predict the future is to invent it. Technology moves fast and those who adapt quickly will find themselves at the forefront of innovation. Stay curious, keep learning new skills, and never stop building amazing things that matter.",
  "Cloud computing has revolutionized the way businesses operate by providing scalable resources on demand without the need for massive upfront infrastructure investments. This paradigm shift has enabled startups to compete with large enterprises globally.",
  "Artificial intelligence and machine learning are transforming industries from healthcare to finance enabling unprecedented automation and data driven decision making. The possibilities are truly limitless and exciting to explore for everyone involved.",
  "Clean code always looks like it was written by someone who cares about their craft and takes pride in delivering quality software that others can easily understand and maintain over the years. Readability counts more than cleverness.",
  "The internet connects billions of people worldwide enabling instant communication access to information and opportunities that were unimaginable just a few decades ago. It has fundamentally changed how we live work and interact with each other daily.",
];

// ── Types ────────────────────────────────────────────────────────────
type CharStatus = 'idle' | 'correct' | 'incorrect';

interface TypingStats {
  wpm: number;
  accuracy: number;
  elapsedTime: number;
  totalKeystrokes: number;
  correctKeystrokes: number;
}

interface GameState {
  isStarted: boolean;
  isCompleted: boolean;
  currentIndex: number;
  startTime: number | null;
  endTime: number | null;
  charStatuses: CharStatus[];
  inputValue: string;
}

// ── Utility Functions ────────────────────────────────────────────────

function getRandomText(): string {
  return TYPING_TEXTS[Math.floor(Math.random() * TYPING_TEXTS.length)];
}

function calculateWPM(correctChars: number, timeSeconds: number): number {
  if (timeSeconds <= 0) return 0;
  const words = correctChars / 5;
  return Math.round((words / timeSeconds) * 60);
}

function calculateAccuracy(correct: number, total: number): number {
  if (total <= 0) return 100;
  return Math.round((correct / total) * 100);
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function createInitialGameState(text: string): GameState {
  return {
    isStarted: false,
    isCompleted: false,
    currentIndex: 0,
    startTime: null,
    endTime: null,
    charStatuses: new Array(text.length).fill('idle') as CharStatus[],
    inputValue: '',
  };
}

// ── Sub-Components ───────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, suffix = '' }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  suffix?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 py-3 sm:px-6">
      <div className="flex items-center gap-2 text-sm" style={{ color: THEME.textMuted }}>
        <Icon className="h-4 w-4" />
        <span className="uppercase tracking-wider text-xs font-medium">{label}</span>
      </div>
      <div className="text-2xl sm:text-3xl font-bold tabular-nums" style={{ color: THEME.accent }}>
        {value}
        {suffix && <span className="text-base font-normal ml-1" style={{ color: THEME.textMuted }}>{suffix}</span>}
      </div>
    </div>
  );
}

const CharSpan = React.forwardRef<HTMLSpanElement, {
  char: string;
  status: CharStatus;
  isActive: boolean;
}>(({ char, status, isActive }, ref) => {
  const color = status === 'correct'
    ? THEME.correct
    : status === 'incorrect'
      ? THEME.incorrect
      : THEME.textMuted;

  return (
    <span
      ref={ref}
      className="relative inline"
      style={{
        color,
        ...(status === 'incorrect' && !isActive ? {
          borderRadius: '2px',
          backgroundColor: 'rgba(239, 83, 80, 0.15)',
        } : {}),
      }}
    >
      {char}
      {isActive && (
        <span
          className="absolute left-[-1px] top-[2px] bottom-[2px] w-[2px] rounded-full animate-pulse"
          style={{ backgroundColor: THEME.accent }}
        />
      )}
    </span>
  );
});
CharSpan.displayName = 'CharSpan';

function ResultsOverlay({ stats, onRestart }: {
  stats: TypingStats;
  onRestart: () => void;
}) {
  return (
    <div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 rounded-xl backdrop-blur-sm overflow-hidden"
      style={{ backgroundColor: 'rgba(35, 47, 62, 0.92)' }}
    >
      <div className="flex items-center gap-2">
        <Zap className="h-6 w-6" style={{ color: THEME.accent }} />
        <h2 className="text-xl font-bold" style={{ color: THEME.text }}>
          Test Complete!
        </h2>
        <Zap className="h-6 w-6" style={{ color: THEME.accent }} />
      </div>

      <div className="flex gap-8">
        <div className="flex flex-col items-center gap-1">
          <span className="text-4xl font-bold tabular-nums" style={{ color: THEME.accent }}>
            {stats.wpm}
          </span>
          <span className="text-xs uppercase tracking-wider" style={{ color: THEME.textMuted }}>
            Words/min
          </span>
        </div>
        <div className="w-px self-stretch" style={{ backgroundColor: THEME.border }} />
        <div className="flex flex-col items-center gap-1">
          <span className="text-4xl font-bold tabular-nums" style={{ color: THEME.accent }}>
            {stats.accuracy}
          </span>
          <span className="text-xs uppercase tracking-wider" style={{ color: THEME.textMuted }}>
            Accuracy %
          </span>
        </div>
        <div className="w-px self-stretch" style={{ backgroundColor: THEME.border }} />
        <div className="flex flex-col items-center gap-1">
          <span className="text-4xl font-bold tabular-nums" style={{ color: THEME.accent }}>
            {formatTime(stats.elapsedTime)}
          </span>
          <span className="text-xs uppercase tracking-wider" style={{ color: THEME.textMuted }}>
            Time
          </span>
        </div>
      </div>

      <div
        className="mt-2 rounded-lg px-4 py-2 text-sm"
        style={{ backgroundColor: THEME.container, color: THEME.textMuted }}
      >
        {stats.correctKeystrokes} correct / {stats.totalKeystrokes} total keystrokes
      </div>

      <Button
        onClick={onRestart}
        className="mt-2 gap-2 font-semibold transition-all hover:scale-105 active:scale-95"
        style={{ backgroundColor: THEME.accent, color: '#232f3e' }}
        size="lg"
      >
        <RotateCcw className="h-4 w-4" />
        Try Again
      </Button>
    </div>
  );
}

// ── Main Component ───────────────────────────────────────────────────

export default function TypingSpeedTest() {
  // Use a fixed first text to avoid SSR/client hydration mismatch (no Math.random on server)
  const INITIAL_TEXT = TYPING_TEXTS[0];
  const [text, setText] = useState<string>(INITIAL_TEXT);
  const [game, setGame] = useState<GameState>(() => createInitialGameState(INITIAL_TEXT));
  const [stats, setStats] = useState<TypingStats>({
    wpm: 0,
    accuracy: 100,
    elapsedTime: 0,
    totalKeystrokes: 0,
    correctKeystrokes: 0,
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const textDisplayRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeCharElRef = useRef<HTMLSpanElement | null>(null);
  const tabPressedRef = useRef(false);

  // ── Timer Logic ──────────────────────────────────────────────────
  const startTimer = useCallback((startTime: number) => {
    if (timerRef.current) return;
    timerRef.current = setInterval(() => {
      setGame((prev) => {
        if (!prev.startTime || prev.isCompleted) return prev;
        const elapsed = (Date.now() - prev.startTime) / 1000;
        const correctChars = prev.charStatuses.filter((s) => s === 'correct').length;
        const currentWPM = calculateWPM(correctChars, elapsed);
        setStats((prevStats) => ({
          ...prevStats,
          wpm: currentWPM,
          elapsedTime: Math.floor(elapsed),
        }));
        return prev;
      });
    }, 100);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => stopTimer();
  }, [stopTimer]);

  // ── Input Handler ────────────────────────────────────────────────
  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      const rawInput = e.nativeEvent as InputEvent;
      const isDelete = rawInput.inputType === 'deleteContentBackward';

      setGame((prev) => {
        if (prev.isCompleted) return prev;

        // Compute new index
        let newIndex: number;
        if (isDelete) {
          newIndex = Math.max(0, prev.currentIndex - 1);
        } else {
          newIndex = prev.currentIndex + 1;
        }

        // Clamp index to text length (prevent typing beyond)
        newIndex = Math.min(newIndex, text.length);

        // Start timer on first keystroke
        let startTime = prev.startTime;
        if (!prev.isStarted && !isDelete) {
          startTime = Date.now();
          setTimeout(() => startTimer(startTime!), 0);
        }

        // Build char statuses
        const newStatuses = [...prev.charStatuses];
        if (!isDelete && prev.currentIndex < text.length) {
          const inputChar = newValue[newValue.length - 1];
          newStatuses[prev.currentIndex] =
            inputChar === text[prev.currentIndex] ? 'correct' : 'incorrect';
        } else if (isDelete && newIndex < text.length) {
          newStatuses[newIndex] = 'idle';
        }

        // Count stats
        const totalKeystrokes = newValue.length;
        const correctKeystrokes = newStatuses.filter(
          (s, i) => i < newIndex && s === 'correct'
        ).length;

        const elapsed = startTime ? (Date.now() - startTime) / 1000 : 0;
        const newWPM = calculateWPM(correctKeystrokes, elapsed);
        const newAccuracy = calculateAccuracy(correctKeystrokes, totalKeystrokes);

        setStats({
          wpm: newWPM,
          accuracy: newAccuracy,
          elapsedTime: Math.floor(elapsed),
          totalKeystrokes,
          correctKeystrokes,
        });

        // Check completion
        const isCompleted = newIndex >= text.length;
        if (isCompleted) {
          stopTimer();
          const finalTime = startTime ? (Date.now() - startTime) / 1000 : 0;
          setStats((prevStats) => ({
            ...prevStats,
            wpm: calculateWPM(correctKeystrokes, finalTime),
            elapsedTime: Math.floor(finalTime),
          }));
        }

        return {
          ...prev,
          isStarted: prev.isStarted || !isDelete,
          isCompleted,
          currentIndex: newIndex,
          startTime,
          endTime: isCompleted ? Date.now() : null,
          charStatuses: newStatuses,
          inputValue: isDelete ? newValue.slice(0, -1) : newValue,
        };
      });
    },
    [text, startTimer, stopTimer]
  );

  // ── Reset Handler ────────────────────────────────────────────────
  const resetGame = useCallback(() => {
    stopTimer();
    const newText = getRandomText();
    setText(newText);
    setGame(createInitialGameState(newText));
    setStats({
      wpm: 0,
      accuracy: 100,
      elapsedTime: 0,
      totalKeystrokes: 0,
      correctKeystrokes: 0,
    });
    setTimeout(() => inputRef.current?.focus(), 50);
  }, [stopTimer]);

  // ── Keyboard Shortcuts ───────────────────────────────────────────
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // Tab + Enter to restart
      if (e.key === 'Tab') {
        e.preventDefault(); // Prevent tab from leaving input
        tabPressedRef.current = true;
      }
      if (e.key === 'Enter' && tabPressedRef.current) {
        e.preventDefault();
        resetGame();
        tabPressedRef.current = false;
      }
      // Escape to restart (alternative)
      if (e.key === 'Escape') {
        e.preventDefault();
        resetGame();
      }
    },
    [resetGame]
  );

  const handleKeyUp = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Tab') {
      tabPressedRef.current = false;
    }
  }, []);

  // ── Auto-focus container on click ────────────────────────────────
  const handleContainerClick = useCallback(() => {
    inputRef.current?.focus();
  }, []);

  // ── Scroll active character into view ────────────────────────────
  useEffect(() => {
    const charEl = activeCharElRef.current;
    const scroller = textDisplayRef.current;
    if (!charEl || !scroller) return;

    // Use getBoundingClientRect for reliable positioning of inline elements
    const scrollerRect = scroller.getBoundingClientRect();
    const charRect = charEl.getBoundingClientRect();
    const padding = 8;

    // Convert char position to content-relative offset
    const charOffsetTop = charRect.top - scrollerRect.top + scroller.scrollTop;

    // Character is below the visible area
    if (charOffsetTop + charRect.height > scroller.scrollTop + scroller.clientHeight - padding) {
      scroller.scrollTop = charOffsetTop - scroller.clientHeight / 2 + charRect.height / 2;
    }
    // Character is above the visible area
    else if (charOffsetTop < scroller.scrollTop + padding) {
      scroller.scrollTop = charOffsetTop - scroller.clientHeight / 2 + charRect.height / 2;
    }
  }, [game.currentIndex]);

  // ── Progress calculation ─────────────────────────────────────────
  const progress = text.length > 0 ? (game.currentIndex / text.length) * 100 : 0;

  // ── Generate a stable key based on text identity (first 30 chars) ─
  const textKey = text.slice(0, 40);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: THEME.bg }}
    >
      {/* Header */}
      <header
        className="w-full border-b"
        style={{ borderColor: THEME.border, backgroundColor: THEME.container }}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <Keyboard className="h-5 w-5" style={{ color: THEME.accent }} />
            <h1 className="text-lg font-bold tracking-tight" style={{ color: THEME.text }}>
              TypeSpeed
            </h1>
            <span
              className="ml-1 text-xs px-2 py-0.5 rounded-full font-semibold"
              style={{ backgroundColor: THEME.accent, color: THEME.bg }}
            >
              AWS
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={resetGame}
            className="gap-1.5 text-sm font-medium transition-colors hover:opacity-80"
            style={{ color: THEME.accent }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-start justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-3xl space-y-5">
          {/* Stats Bar */}
          <div
            className="grid grid-cols-3 rounded-xl"
            style={{ backgroundColor: THEME.container, border: `1px solid ${THEME.border}` }}
          >
            <StatCard icon={Zap} label="WPM" value={stats.wpm} />
            <StatCard icon={Target} label="Accuracy" value={stats.accuracy} suffix="%" />
            <StatCard icon={Clock} label="Time" value={formatTime(stats.elapsedTime)} />
          </div>

          {/* Progress Bar */}
          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'rgba(74, 85, 104, 0.5)' }}>
            <div
              className="h-full rounded-full transition-all duration-150 ease-linear"
              style={{ width: `${progress}%`, backgroundColor: THEME.accent }}
            />
          </div>

          {/* Typing Area */}
          <Card
            ref={containerRef}
            className="relative cursor-text transition-shadow duration-200 hover:shadow-lg focus-within:ring-2 gap-0 py-0"
            style={{
              backgroundColor: THEME.container,
              borderColor: THEME.border,
              borderRadius: '12px',
              boxShadow: '0 4px 24px rgba(0, 0, 0, 0.3)',
              // @ts-expect-error CSS custom property for ring color
              '--tw-ring-color': THEME.accent,
            }}
            onClick={handleContainerClick}
          >
            <CardContent className="p-5 sm:p-8">
              {/* Hidden input for capturing keystrokes */}
              <input
                ref={inputRef}
                type="text"
                value={game.inputValue}
                onChange={handleInput}
                onKeyDown={handleKeyDown}
                onKeyUp={handleKeyUp}
                className="absolute opacity-0 left-0 top-0 w-0 h-0"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                disabled={game.isCompleted}
                aria-label="Typing input"
              />

              {/* Text Display */}
              <div
                ref={textDisplayRef}
                className="text-lg sm:text-xl leading-relaxed sm:leading-loose tracking-wide select-none font-mono max-h-44 overflow-y-auto custom-scrollbar break-words"
                style={{ color: THEME.textMuted }}
              >
                {text.split('').map((char, index) => {
                  const isActive = index === game.currentIndex && !game.isCompleted;
                  return (
                    <CharSpan
                      key={`${textKey}-${index}`}
                      ref={isActive ? activeCharElRef : undefined}
                      char={char}
                      status={game.charStatuses[index]}
                      isActive={isActive}
                    />
                  );
                })}
              </div>

              {/* Hint text */}
              {!game.isStarted && !game.isCompleted && (
                <div
                  className="mt-4 flex items-center justify-center gap-2 text-sm"
                  style={{ color: THEME.textMuted }}
                >
                  <Keyboard className="h-4 w-4" />
                  <span>Click here or start typing to begin the test</span>
                </div>
              )}
            </CardContent>

            {/* Results Overlay */}
            {game.isCompleted && (
              <ResultsOverlay stats={stats} onRestart={resetGame} />
            )}
          </Card>

          {/* Instructions */}
          <div
            className="rounded-lg px-4 py-3 text-center text-xs sm:text-sm"
            style={{ backgroundColor: 'rgba(55, 71, 90, 0.5)', color: THEME.textMuted }}
          >
            <span className="hidden sm:inline">
              <kbd
                className="rounded border px-1.5 py-0.5 text-xs font-mono"
                style={{ borderColor: THEME.border, color: THEME.text }}
              >
                Esc
              </kbd>{' '}
              to restart &middot; Type the text as fast and accurately as you can
            </span>
            <span className="sm:hidden">
              Tap the text area and start typing
            </span>
          </div>
        </div>
      </main>

      {/* Sticky Footer */}
      <footer
        className="mt-auto border-t py-4 text-center text-xs"
        style={{
          borderColor: THEME.border,
          backgroundColor: THEME.container,
          color: THEME.textMuted,
        }}
      >
        <p>
          TypeSpeed &mdash; AWS Themed Typing Speed Test &middot; Built with Next.js
          &amp; React
        </p>
      </footer>
    </div>
  );
}