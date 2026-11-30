import { useEffect, useRef, useState } from 'react';
import { AgentState } from '@/types';
import { cn } from '@/lib/utils';

interface TwinEyeAvatarProps {
  state: AgentState;
  onClick?: () => void;
}

export function TwinEyeAvatar({ state, onClick }: TwinEyeAvatarProps) {
  const isListening = state === 'listening';
  const isSpeaking = state === 'speaking';
  const isThinking = state === 'thinking';

  const orbRef = useRef<HTMLButtonElement | null>(null);
  const [eyeOffset, setEyeOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!orbRef.current) return;
      const rect = orbRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const maxDist = 260;
      const clampedX = Math.max(-1, Math.min(1, dx / maxDist));
      const clampedY = Math.max(-1, Math.min(1, dy / maxDist));
      setEyeOffset({
        x: Math.round(clampedX * 10 * 10) / 10,
        y: Math.round(clampedY * 8 * 10) / 10,
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center text-center select-none">
      {/* Concentric orb & ambient ring container */}
      <div className="relative flex h-48 w-48 items-center justify-center">
        {/* Ambient outer rings */}
        <div
          className={cn(
            'pointer-events-none absolute inset-0 rounded-full border border-primary/25 transition-all duration-500',
            (isListening || isSpeaking) && 'animate-pulse-ring border-primary/60',
            isThinking &&
              'animate-spin border-t-primary/80 border-r-primary/30 border-b-primary/10 border-l-primary/30'
          )}
        />
        <div
          className={cn(
            'pointer-events-none absolute h-44 w-44 rounded-full bg-indigo-500/20 blur-2xl transition-all duration-500',
            isListening && 'bg-indigo-400/35 scale-110',
            isSpeaking && 'bg-indigo-400/40 scale-115'
          )}
        />

        {/* Circular 3D spherical twin-eye orb */}
        <button
          ref={orbRef}
          type="button"
          onClick={onClick}
          title={isListening ? 'Click to stop listening' : 'Click to start listening'}
          style={{
            background:
              'radial-gradient(circle at 32% 24%, #8278c8 0%, #5652a8 42%, #3a3984 78%, #282762 100%)',
          }}
          className={cn(
            'relative flex h-36 w-36 cursor-pointer items-center justify-center rounded-full border border-indigo-300/30 shadow-[inset_0_4px_14px_rgba(255,255,255,0.28),inset_0_-10px_20px_rgba(12,12,40,0.65),0_0_28px_rgba(99,102,241,0.35)] transition-all duration-300 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            isListening &&
              'scale-110 border-indigo-200/60 shadow-[inset_0_4px_14px_rgba(255,255,255,0.35),0_0_48px_rgba(129,140,248,0.6)]',
            isSpeaking &&
              'scale-105 border-indigo-200/60 shadow-[inset_0_4px_14px_rgba(255,255,255,0.35),0_0_52px_rgba(129,140,248,0.65)]'
          )}
        >
          <div
            className="flex items-center gap-6 -translate-y-4 transition-transform duration-75 ease-out"
            style={{
              transform: `translate(${eyeOffset.x}px, ${eyeOffset.y - 16}px)`,
            }}
          >
            {/* Left Pill Eye */}
            <div
              className={cn(
                'rounded-full bg-[#F7F6F2] transition-all duration-150 shadow-[0_0_12px_rgba(247,246,242,0.55)]',
                isListening
                  ? 'h-8 w-4'
                  : isSpeaking
                    ? 'h-6 w-4 scale-y-90'
                    : isThinking
                      ? 'h-5 w-4'
                      : 'h-7 w-4'
              )}
            />

            {/* Right Pill Eye */}
            <div
              className={cn(
                'rounded-full bg-[#F7F6F2] transition-all duration-150 shadow-[0_0_12px_rgba(247,246,242,0.55)]',
                isListening
                  ? 'h-8 w-4'
                  : isSpeaking
                    ? 'h-6 w-4 scale-y-90'
                    : isThinking
                      ? 'h-5 w-4'
                      : 'h-7 w-4'
              )}
            />
          </div>
        </button>
      </div>

      <p className="mt-4 text-center text-lg font-medium tracking-wide text-foreground">
        {isListening
          ? 'Listening...'
          : isThinking
            ? 'Diagnosing...'
            : isSpeaking
              ? 'Speaking...'
              : "I'm here"}
      </p>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        {state === 'idle'
          ? 'Voice & text incident copilot ready'
          : 'Connected to Graphify & Wispr Flow'}
      </p>
    </div>
  );
}
