import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { Scene, Shot, StudioProject } from '../types/studio';

interface AnimaticPlayerViewProps {
  project: StudioProject;
}

interface TimelineEntry {
  scene: Scene;
  shot: Shot;
  startSec: number;
  endSec: number;
}

function formatTimecode(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const AnimaticPlayerView: React.FC<AnimaticPlayerViewProps> = ({ project }) => {
  const timeline = useMemo<TimelineEntry[]>(() => {
    const entries: TimelineEntry[] = [];
    let cursor = 0;
    for (const scene of project.scenes) {
      for (const shot of scene.shots) {
        const dur = Math.max(1, shot.durationSec || 4);
        entries.push({
          scene,
          shot,
          startSec: cursor,
          endSec: cursor + dur,
        });
        cursor += dur;
      }
    }
    return entries;
  }, [project.scenes]);

  const totalDuration = timeline.length > 0 ? timeline[timeline.length - 1].endSec : 0;

  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [showTechnicalHud, setShowTechnicalHud] = useState(true);

  useEffect(() => {
    if (!isPlaying || totalDuration <= 0) return;
    const interval = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + 0.05 * speed;
        if (next >= totalDuration) {
          if (loop) return 0;
          setIsPlaying(false);
          return totalDuration;
        }
        return next;
      });
    }, 50);
    return () => window.clearInterval(interval);
  }, [isPlaying, totalDuration, loop, speed]);

  const activeIndex = useMemo(() => {
    if (timeline.length === 0) return -1;
    const idx = timeline.findIndex(
      (entry) => currentTime >= entry.startSec && currentTime < entry.endSec
    );
    return idx === -1 ? timeline.length - 1 : idx;
  }, [timeline, currentTime]);

  const currentEntry = activeIndex >= 0 ? timeline[activeIndex] : null;

  const shotProgress = useMemo(() => {
    if (!currentEntry) return 0;
    const span = currentEntry.endSec - currentEntry.startSec;
    if (span <= 0) return 0;
    return Math.min(1, Math.max(0, (currentTime - currentEntry.startSec) / span));
  }, [currentEntry, currentTime]);

  // Subtle compositor-only camera movement simulation
  const motionTransform = useMemo(() => {
    if (!currentEntry) return 'scale(1)';
    const mv = currentEntry.shot.cameraMovement.toLowerCase();
    if (mv.includes('dolly in') || mv.includes('push in')) {
      return `scale(${(1 + shotProgress * 0.08).toFixed(4)})`;
    }
    if (mv.includes('dolly out')) {
      return `scale(${(1.08 - shotProgress * 0.08).toFixed(4)})`;
    }
    if (mv.includes('left')) {
      return `scale(1.06) translateX(${(2.5 - shotProgress * 5).toFixed(2)}%)`;
    }
    if (mv.includes('right')) {
      return `scale(1.06) translateX(${(-2.5 + shotProgress * 5).toFixed(2)}%)`;
    }
    return `scale(${(1 + shotProgress * 0.02).toFixed(4)})`;
  }, [currentEntry, shotProgress]);

  if (!currentEntry) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <Camera className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
        <h2 className="font-display text-xl font-semibold text-neutral-200">
          No Shots Available for Animatic Playback
        </h2>
        <p className="text-sm text-neutral-400 mt-1">
          Break down a screenplay or add shots in the Storyboard Canvas first.
        </p>
      </div>
    );
  }

  const jumpToShot = (index: number) => {
    const clamped = Math.max(0, Math.min(timeline.length - 1, index));
    setCurrentTime(timeline[clamped].startSec);
  };

  return (
    <div className="max-w-[1320px] mx-auto px-6 py-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#1F2330] pb-5">
        <div>
          <p className="text-xs font-mono text-amber-400 tracking-wide mb-1.5">
            STEP 04 · SEQUENCED TIMING & DIALOGUE PREVIEW
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-100">
            Animatic Slideshow Player
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Review narrative pacing, simulated camera motion, and dialogue subtitles across your storyboard sequence.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowTechnicalHud((prev) => !prev)}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#2A2F42] bg-[#161922] text-xs font-medium text-neutral-200 hover:border-neutral-500 whitespace-nowrap shrink-0"
        >
          {showTechnicalHud ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {showTechnicalHud ? 'Hide Technical HUD' : 'Show Technical HUD'}
        </button>
      </div>

      {/* Main Cinema Stage */}
      <div className="border border-[#1F2330] bg-[#050608] rounded-xl overflow-hidden flex flex-col">
        <div className="aspect-video w-full max-h-[62vh] mx-auto relative overflow-hidden bg-black flex items-center justify-center">
          {currentEntry.shot.imageUrl ? (
            <img
              src={currentEntry.shot.imageUrl}
              alt={`Shot ${currentEntry.shot.shotNumber}`}
              referrerPolicy="no-referrer"
              style={{ transform: motionTransform }}
              className="w-full h-full object-cover transition-transform duration-100 ease-linear will-change-transform"
            />
          ) : (
            <div className="text-center px-8">
              <p className="font-mono text-sm text-amber-400">
                SHOT {currentEntry.shot.shotNumber} · {currentEntry.shot.shotSize.toUpperCase()}
              </p>
              <p className="text-base text-neutral-200 mt-2 max-w-xl">
                {currentEntry.shot.actionDescription}
              </p>
            </div>
          )}

          {/* Technical HUD Scrim */}
          {showTechnicalHud && (
            <div className="absolute top-0 inset-x-0 px-6 py-4 bg-gradient-to-b from-black/85 via-black/40 to-transparent flex items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-neutral-100">
                <span className="text-amber-400 font-semibold">
                  SC {currentEntry.scene.sceneNumber} · SHOT {currentEntry.shot.shotNumber}
                </span>
                <span aria-hidden="true" className="text-neutral-500">·</span>
                <span>{currentEntry.shot.shotSize}</span>
                <span aria-hidden="true" className="text-neutral-500">·</span>
                <span>{currentEntry.shot.lens}</span>
                <span aria-hidden="true" className="text-neutral-500">·</span>
                <span className="text-neutral-300">{currentEntry.shot.cameraMovement}</span>
              </div>
              <span className="font-mono text-xs text-neutral-200 tabular-nums shrink-0">
                {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
              </span>
            </div>
          )}

          {/* Dialogue & Blocking Subtitle Scrim */}
          <div className="absolute bottom-0 inset-x-0 px-8 pb-6 pt-16 bg-gradient-to-t from-black/90 via-black/55 to-transparent flex flex-col items-center text-center">
            {currentEntry.shot.dialogue ? (
              <>
                {currentEntry.shot.speaker && (
                  <span className="font-mono text-[11px] tracking-widest text-amber-400 mb-1">
                    {currentEntry.shot.speaker}
                  </span>
                )}
                <p className="text-lg md:text-xl font-medium text-white max-w-3xl leading-snug">
                  “{currentEntry.shot.dialogue}”
                </p>
              </>
            ) : (
              <p className="text-sm text-neutral-300 max-w-2xl">
                {currentEntry.shot.actionDescription}
              </p>
            )}
            {showTechnicalHud && currentEntry.shot.blockingNotes && (
              <p className="text-xs text-neutral-400 mt-2 max-w-2xl">
                Blocking: {currentEntry.shot.blockingNotes}
              </p>
            )}
          </div>
        </div>

        {/* Transport Controls & Scrubber */}
        <div className="bg-[#11131A] border-t border-[#1F2330] px-5 py-4 flex flex-col gap-4">
          {/* Interactive Progress Scrubber */}
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-neutral-300 tabular-nums w-14">
              {formatTimecode(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.05}
              value={currentTime}
              onChange={(e) => setCurrentTime(Number(e.target.value))}
              aria-label="Animatic playhead position"
              className="flex-1 accent-amber-500 cursor-pointer"
            />
            <span className="font-mono text-xs text-neutral-400 tabular-nums w-14 text-right">
              {formatTimecode(totalDuration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Play / Step Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => jumpToShot(activeIndex - 1)}
                aria-label="Previous shot"
                className="p-2.5 rounded-md border border-[#252A3A] bg-[#161922] text-neutral-200 hover:border-neutral-500"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (currentTime >= totalDuration) setCurrentTime(0);
                  setIsPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isPlaying ? 'Pause' : 'Play Animatic'}
              </button>
              <button
                type="button"
                onClick={() => jumpToShot(activeIndex + 1)}
                aria-label="Next shot"
                className="p-2.5 rounded-md border border-[#252A3A] bg-[#161922] text-neutral-200 hover:border-neutral-500"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Speed & Loop Controls */}
            <div className="flex items-center gap-3">
              <div className="flex items-center p-1 rounded-md bg-[#090A0F] border border-[#1F2330]">
                {([0.75, 1, 1.25] as const).map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setSpeed(rate)}
                    className={`px-2.5 py-1 rounded font-mono text-xs tabular-nums ${
                      speed === rate
                        ? 'bg-[#1D2130] text-amber-400'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setLoop((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs ${
                  loop
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                    : 'border-[#252A3A] bg-[#161922] text-neutral-400'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                Loop
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Shot Strip Timeline */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs text-neutral-400">
          <span className="font-medium">Sequenced Shot Timeline</span>
          <span className="font-mono tabular-nums">
            Frame {activeIndex + 1} of {timeline.length}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          {timeline.map((entry, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={entry.shot.id}
                type="button"
                onClick={() => jumpToShot(idx)}
                className={`text-left rounded-md overflow-hidden border transition-colors bg-[#11131A] ${
                  active ? 'border-amber-500' : 'border-[#1F2330] hover:border-neutral-600'
                }`}
              >
                <div className="aspect-video bg-[#090A0F] relative">
                  {entry.shot.imageUrl ? (
                    <img
                      src={entry.shot.imageUrl}
                      alt={`Shot ${entry.shot.shotNumber}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-mono text-[11px] text-neutral-500">
                      {entry.shot.shotNumber}
                    </div>
                  )}
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] text-neutral-200 tabular-nums">
                    {entry.shot.durationSec.toFixed(1)}s
                  </span>
                </div>
                <div className="p-2">
                  <p className="font-mono text-[11px] font-medium text-neutral-200 truncate">
                    SHOT {entry.shot.shotNumber} · {entry.shot.shotSize}
                  </p>
                  <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                    {entry.shot.dialogue || entry.shot.actionDescription}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
