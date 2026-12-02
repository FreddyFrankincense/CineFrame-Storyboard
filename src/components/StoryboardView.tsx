import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Code2,
  Film,
  Grid,
  List,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { RenderMode, Scene, Shot, StudioProject } from '../types/studio';
import { compileShotSpecification } from '../utils/promptCompiler';

interface StoryboardViewProps {
  project: StudioProject;
  onUpdateProject: (updater: (prev: StudioProject) => StudioProject) => void;
  onGenerateShot: (
    sceneId: string,
    shotId: string,
    directorEditInstruction?: string
  ) => Promise<void>;
}

const SHOT_SIZES = [
  'Extreme Wide Shot',
  'Wide Shot',
  'Medium Wide',
  'Medium Shot',
  'Medium Two-Shot',
  'Medium Close-Up',
  'Close-Up',
  'Extreme Close-Up',
  'Insert Shot',
];

const CAMERA_ANGLES = [
  'Eye Level',
  'Low Angle',
  'Slightly Low Angle',
  'High Angle',
  'High Angle Insert',
  'Over-the-Shoulder',
  'Dutch Angle',
  'Overhead / Bird\'s Eye',
];

const CAMERA_MOVEMENTS = [
  'Static Locked',
  'Static Handheld',
  'Slow Dolly In',
  'Slow Push In',
  'Dolly Out',
  'Diagonal Tracking Left',
  'Tracking Right',
  'Pan Left',
  'Pan Right',
  'Tilt Up',
  'Steadicam Follow',
];

const LENS_OPTIONS = [
  '18mm Wide',
  '24mm Anamorphic',
  '35mm Anamorphic',
  '50mm Anamorphic',
  '85mm Portrait',
  '85mm Macro',
  '100mm Telephoto',
];

export const StoryboardView: React.FC<StoryboardViewProps> = ({
  project,
  onUpdateProject,
  onGenerateShot,
}) => {
  const [activeSceneId, setActiveSceneId] = useState<string>(project.scenes[0]?.id || '');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [selectedShotId, setSelectedShotId] = useState<string | null>(null);
  const [directorInstruction, setDirectorInstruction] = useState('');
  const [showCompiledPrompt, setShowCompiledPrompt] = useState(false);
  const [isBatchGenerating, setIsBatchGenerating] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(
    null
  );

  const activeScene: Scene | null =
    project.scenes.find((s) => s.id === activeSceneId) || project.scenes[0] || null;

  const selectedShot: Shot | null = useMemo(() => {
    if (!activeScene || !selectedShotId) return null;
    return activeScene.shots.find((sh) => sh.id === selectedShotId) || null;
  }, [activeScene, selectedShotId]);

  const compiledSelectedShot = useMemo(() => {
    if (!activeScene || !selectedShot) return null;
    return compileShotSpecification(project, activeScene, selectedShot, directorInstruction);
  }, [project, activeScene, selectedShot, directorInstruction]);

  const updateShot = (sceneId: string, shotId: string, patch: Partial<Shot>) => {
    onUpdateProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc) =>
        sc.id === sceneId
          ? {
              ...sc,
              shots: sc.shots.map((sh) => (sh.id === shotId ? { ...sh, ...patch } : sh)),
            }
          : sc
      ),
    }));
  };

  const addShotToScene = (scene: Scene) => {
    const nextLetter = String.fromCharCode(65 + (scene.shots.length % 26));
    const newShot: Shot = {
      id: `shot-${Date.now()}`,
      shotNumber: `${scene.sceneNumber}${nextLetter}`,
      sceneId: scene.id,
      shotSize: 'Medium Shot',
      cameraAngle: 'Eye Level',
      cameraMovement: 'Static Locked',
      lens: '35mm Anamorphic',
      locationId: scene.locationId || project.locations[0]?.id,
      characterIds: project.characters.slice(0, 1).map((c) => c.id),
      costumeOverrides: {},
      propIds: [],
      actionDescription: 'Describe the character action and visual composition for this beat.',
      blockingNotes: 'Specify subject trajectory and camera framing behavior.',
      dialogue: '',
      speaker: '',
      durationSec: 4.0,
      renderMode: project.globalRenderMode,
      status: 'idle',
    };

    onUpdateProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc) =>
        sc.id === scene.id ? { ...sc, shots: [...sc.shots, newShot] } : sc
      ),
    }));
    setSelectedShotId(newShot.id);
  };

  const deleteShot = (sceneId: string, shotId: string) => {
    onUpdateProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc) =>
        sc.id === sceneId ? { ...sc, shots: sc.shots.filter((sh) => sh.id !== shotId) } : sc
      ),
    }));
    if (selectedShotId === shotId) {
      setSelectedShotId(null);
    }
  };

  const applyRenderModeToScene = (mode: RenderMode) => {
    if (!activeScene) return;
    onUpdateProject((prev) => ({
      ...prev,
      globalRenderMode: mode,
      scenes: prev.scenes.map((sc) =>
        sc.id === activeScene.id
          ? { ...sc, shots: sc.shots.map((sh) => ({ ...sh, renderMode: mode })) }
          : sc
      ),
    }));
  };

  const handleBatchGenerateScene = async () => {
    if (!activeScene || isBatchGenerating) return;
    setIsBatchGenerating(true);
    setBatchProgress({ current: 0, total: activeScene.shots.length });
    try {
      for (let i = 0; i < activeScene.shots.length; i++) {
        setBatchProgress({ current: i + 1, total: activeScene.shots.length });
        await onGenerateShot(activeScene.id, activeScene.shots[i].id);
      }
    } finally {
      setIsBatchGenerating(false);
      setBatchProgress(null);
    }
  };

  if (!activeScene) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <Film className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
        <h2 className="font-display text-xl font-semibold text-neutral-200">
          No Scenes Parsed Yet
        </h2>
        <p className="text-sm text-neutral-400 mt-1">
          Return to Script & Breakdown to analyze your screenplay and generate a shot list.
        </p>
      </div>
    );
  }

  const inputClass =
    'w-full bg-[#090A0F] border border-[#252A3A] rounded-md px-3 py-2 text-xs text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-amber-500/70';

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-8 flex flex-col gap-6">
      {/* Header + Scene Controls */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 border-b border-[#1F2330] pb-5">
        <div>
          <p className="text-xs font-mono text-amber-400 tracking-wide mb-1.5">
            STEP 03 · VISUAL CONTINUITY & SHOT COVERAGE
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-100">
            Storyboard Canvas
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Each shot compiles its linked Character, Costume, Location, and Prop attributes plus active modifications and moodboard references.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {/* Scene Render Mode Toggle */}
          <div className="flex items-center p-1 rounded-lg bg-[#11131A] border border-[#1F2330]">
            <button
              type="button"
              onClick={() => applyRenderModeToScene('photorealistic')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                project.globalRenderMode === 'photorealistic'
                  ? 'bg-[#1D2130] text-amber-400'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Photorealistic Stills
            </button>
            <button
              type="button"
              onClick={() => applyRenderModeToScene('sketch')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                project.globalRenderMode === 'sketch'
                  ? 'bg-[#1D2130] text-amber-400'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Illustrated Sketches
            </button>
          </div>

          {/* Grid / List View */}
          <div className="flex items-center p-1 rounded-lg bg-[#11131A] border border-[#1F2330]">
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded-md transition-colors ${
                layoutMode === 'grid'
                  ? 'bg-[#1D2130] text-neutral-100'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded-md transition-colors ${
                layoutMode === 'list'
                  ? 'bg-[#1D2130] text-neutral-100'
                  : 'text-neutral-500 hover:text-neutral-200'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => addShotToScene(activeScene)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2A2F42] bg-[#161922] text-xs font-medium text-neutral-200 hover:border-neutral-500 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Shot
          </button>

          <button
            type="button"
            onClick={() => void handleBatchGenerateScene()}
            disabled={isBatchGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-50 transition-colors whitespace-nowrap"
          >
            {isBatchGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {batchProgress
              ? `Rendering ${batchProgress.current}/${batchProgress.total}...`
              : 'Render All Scene Frames'}
          </button>
        </div>
      </div>

      {/* Scene Selector Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#11131A] border border-[#1F2330] rounded-lg px-4 py-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {project.scenes.map((scene) => {
            const active = scene.id === activeScene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => {
                  setActiveSceneId(scene.id);
                  setSelectedShotId(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                    : 'text-neutral-400 hover:text-neutral-200 border border-transparent'
                }`}
              >
                SC {scene.sceneNumber} · {scene.slugline}
              </button>
            );
          })}
        </div>

        <div className="text-xs font-mono text-neutral-400 tabular-nums whitespace-nowrap shrink-0">
          {activeScene.shots.length} shots ·{' '}
          {activeScene.shots.reduce((sum, s) => sum + s.durationSec, 0).toFixed(1)}s runtime
        </div>
      </div>

      {/* Storyboard Grid or List */}
      <div
        className={
          layoutMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
            : 'flex flex-col gap-4'
        }
      >
        {activeScene.shots.map((shot) => {
          const compiled = compileShotSpecification(project, activeScene, shot);
          const isGenerating = shot.status === 'generating';
          const isSelected = selectedShotId === shot.id;

          return (
            <div
              key={shot.id}
              className={`border rounded-lg bg-[#11131A] overflow-hidden transition-colors flex ${
                layoutMode === 'list' ? 'flex-col md:flex-row' : 'flex-col'
              } ${
                isSelected
                  ? 'border-amber-500/70'
                  : 'border-[#1F2330] hover:border-[#2E3448]'
              }`}
            >
              {/* Frame Visual */}
              <div
                className={`relative bg-[#090A0F] shrink-0 overflow-hidden group ${
                  layoutMode === 'list'
                    ? 'w-full md:w-[360px] aspect-video'
                    : 'w-full aspect-video'
                }`}
              >
                {shot.imageUrl ? (
                  <img
                    src={shot.imageUrl}
                    alt={`Shot ${shot.shotNumber}: ${shot.actionDescription}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#0F1118] to-[#090A0F]">
                    <Camera className="w-8 h-8 text-neutral-700 mb-2" />
                    <p className="font-mono text-xs text-neutral-400">
                      SHOT {shot.shotNumber} · {shot.shotSize.toUpperCase()}
                    </p>
                    <p className="text-[11px] text-neutral-500 mt-1 max-w-xs">
                      Click Render Frame to generate using Moodboard & Production Bible specs.
                    </p>
                  </div>
                )}

                {isGenerating && (
                  <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                    <span className="text-xs font-medium text-neutral-200">
                      Rendering {shot.renderMode === 'sketch' ? 'Storyboard Sketch' : 'Film Still'}...
                    </span>
                  </div>
                )}

                {/* Top Frame Overlay Strip */}
                <div className="absolute top-0 inset-x-0 px-3 py-2 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-white tabular-nums">
                    SHOT {shot.shotNumber}
                  </span>
                  <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-200">
                    <span>{shot.renderMode === 'sketch' ? 'SKETCH' : 'STILL'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{shot.durationSec.toFixed(1)}s</span>
                  </div>
                </div>

                {/* Quick Action Hover Bar */}
                <div className="absolute bottom-2 right-2 flex items-center gap-1.5 opacity-95">
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => void onGenerateShot(activeScene.id, shot.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-black/80 border border-white/15 text-[11px] font-medium text-neutral-100 hover:border-amber-400/70 hover:text-amber-300 transition-colors"
                  >
                    <RefreshCw className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} />
                    {shot.imageUrl ? 'Regenerate' : 'Render Frame'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedShotId(shot.id);
                      setDirectorInstruction('');
                      setShowCompiledPrompt(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-amber-500 text-neutral-950 text-[11px] font-semibold hover:bg-amber-400 transition-colors"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    Inspect & Edit
                  </button>
                </div>
              </div>

              {/* Technical Specs & Storyboard Annotations */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="flex flex-col gap-2">
                  {/* Unboxed Technical Spec Line */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-amber-400/90">
                    <span>{shot.shotSize}</span>
                    <span aria-hidden="true" className="text-neutral-600">·</span>
                    <span>{shot.cameraAngle}</span>
                    <span aria-hidden="true" className="text-neutral-600">·</span>
                    <span>{shot.lens}</span>
                    <span aria-hidden="true" className="text-neutral-600">·</span>
                    <span className="text-neutral-300">{shot.cameraMovement}</span>
                  </div>

                  <p className="text-sm text-neutral-100 leading-snug">
                    {shot.actionDescription}
                  </p>

                  {shot.blockingNotes && (
                    <p className="text-xs text-neutral-400 leading-relaxed">
                      <span className="text-neutral-500 font-medium">Blocking: </span>
                      {shot.blockingNotes}
                    </p>
                  )}

                  {shot.dialogue && (
                    <div className="pt-1.5 border-t border-[#1D212E]">
                      <p className="font-mono text-[11px] text-neutral-400">
                        {shot.speaker || 'DIALOGUE'}
                      </p>
                      <p className="text-xs text-neutral-200 italic mt-0.5">
                        “{shot.dialogue}”
                      </p>
                    </div>
                  )}

                  {shot.status === 'error' && shot.errorMessage && (
                    <div className="flex items-start gap-2 p-2.5 rounded bg-red-950/40 border border-red-500/40 text-xs text-red-200">
                      <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                      <span>{shot.errorMessage}</span>
                    </div>
                  )}
                </div>

                {/* Linked Production Bible Metadata Footer (Zero-Pill Clean Text) */}
                <div className="pt-3 border-t border-[#1F2330] flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {compiled.resolvedCharacters.length > 0 && (
                      <span>
                        Cast:{' '}
                        <strong className="text-neutral-200 font-medium">
                          {compiled.resolvedCharacters.map((c) => c.character.name).join(', ')}
                        </strong>
                      </span>
                    )}
                    {compiled.resolvedLocation && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Loc: {compiled.resolvedLocation.name}</span>
                      </>
                    )}
                    {compiled.resolvedProps.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Props: {compiled.resolvedProps.map((p) => p.name).join(', ')}</span>
                      </>
                    )}
                  </div>

                  <span className="font-mono text-neutral-500 tabular-nums whitespace-nowrap">
                    {compiled.activeModificationCount} active mods · {compiled.referenceImages.length} refs
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ==================== INTERACTIVE SHOT INSPECTOR MODAL ==================== */}
      {selectedShot && compiledSelectedShot && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex justify-end"
          onClick={() => setSelectedShotId(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#0E1017] border-l border-[#1F2330] h-full overflow-y-auto p-6 flex flex-col gap-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Inspector Header */}
            <div className="flex items-center justify-between border-b border-[#1F2330] pb-4">
              <div>
                <p className="font-mono text-xs text-amber-400">
                  SHOT INSPECTOR · SHOT {selectedShot.shotNumber}
                </p>
                <h2 className="font-display text-xl font-semibold text-neutral-100 mt-0.5">
                  Camera, Asset Linking & Frame Refinement
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedShotId(null)}
                aria-label="Close shot inspector"
                className="p-2 rounded-md text-neutral-400 hover:text-white hover:bg-[#1A1E2B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Preview Frame + Render Mode Switch */}
            <div className="flex flex-col gap-3">
              <div className="aspect-video rounded-md overflow-hidden bg-[#090A0F] border border-[#232736] relative">
                {selectedShot.imageUrl ? (
                  <img
                    src={selectedShot.imageUrl}
                    alt={`Shot ${selectedShot.shotNumber}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-neutral-500">
                    Frame not yet rendered
                  </div>
                )}
                {selectedShot.status === 'generating' && (
                  <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center gap-2">
                    <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                    <span className="text-xs text-neutral-200">Generating frame...</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center p-1 rounded-md bg-[#11131A] border border-[#1F2330]">
                  {(
                    [
                      ['photorealistic', 'Photorealistic Still'],
                      ['sketch', 'Illustrated Sketch'],
                    ] as Array<[RenderMode, string]>
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        updateShot(activeScene.id, selectedShot.id, { renderMode: mode })
                      }
                      className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                        selectedShot.renderMode === mode
                          ? 'bg-[#1D2130] text-amber-400'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <span className="font-mono text-xs text-neutral-400 tabular-nums">
                  {compiledSelectedShot.referenceImages.length} multimodal refs attached
                </span>
              </div>
            </div>

            {/* Director Edit / Refinement Box */}
            <div className="border border-amber-500/30 bg-amber-500/5 rounded-lg p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Pencil className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-xs font-semibold text-neutral-100">
                  Director Refinement Instruction (Optional)
                </span>
              </div>
              <textarea
                rows={2}
                value={directorInstruction}
                onChange={(e) => setDirectorInstruction(e.target.value)}
                placeholder="e.g. Move Elena slightly closer to the rain-streaked skylight and boost the warm amber bounce light on the astrolabe..."
                className={`${inputClass} resize-none`}
              />
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] text-neutral-400">
                  {directorInstruction.trim() && selectedShot.imageUrl
                    ? 'Will refine the current frame while preserving composition.'
                    : 'Will render fresh from Production Bible attributes & locked reference sheets.'}
                </p>
                <button
                  type="button"
                  disabled={selectedShot.status === 'generating'}
                  onClick={() =>
                    void onGenerateShot(
                      activeScene.id,
                      selectedShot.id,
                      directorInstruction.trim() || undefined
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {directorInstruction.trim() && selectedShot.imageUrl
                    ? 'Apply Refinement'
                    : 'Render Storyboard Frame'}
                </button>
              </div>
            </div>

            {/* Camera & Technical Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">Shot Number</span>
                <input
                  type="text"
                  value={selectedShot.shotNumber}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, { shotNumber: e.target.value })
                  }
                  className={`${inputClass} font-mono`}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">Shot Size</span>
                <select
                  value={selectedShot.shotSize}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, { shotSize: e.target.value })
                  }
                  className={inputClass}
                >
                  {SHOT_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">Camera Angle</span>
                <select
                  value={selectedShot.cameraAngle}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, { cameraAngle: e.target.value })
                  }
                  className={inputClass}
                >
                  {CAMERA_ANGLES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">Camera Movement</span>
                <select
                  value={selectedShot.cameraMovement}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, { cameraMovement: e.target.value })
                  }
                  className={inputClass}
                >
                  {CAMERA_MOVEMENTS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">Lens</span>
                <select
                  value={selectedShot.lens}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, { lens: e.target.value })
                  }
                  className={inputClass}
                >
                  {LENS_OPTIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">Animatic Duration (s)</span>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max="20"
                  value={selectedShot.durationSec}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, {
                      durationSec: Math.max(1, Number(e.target.value) || 3),
                    })
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>
            </div>

            {/* Action, Blocking & Dialogue */}
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">Scene Action Description</span>
                <textarea
                  rows={3}
                  value={selectedShot.actionDescription}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, {
                      actionDescription: e.target.value,
                    })
                  }
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">
                  Character Movement & Blocking Notes
                </span>
                <textarea
                  rows={2}
                  value={selectedShot.blockingNotes}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, { blockingNotes: e.target.value })
                  }
                  className={inputClass}
                />
              </label>

              <div className="grid grid-cols-12 gap-3">
                <label className="col-span-4 flex flex-col gap-1">
                  <span className="text-[11px] text-neutral-400">Speaker</span>
                  <input
                    type="text"
                    value={selectedShot.speaker}
                    placeholder="e.g. ELENA"
                    onChange={(e) =>
                      updateShot(activeScene.id, selectedShot.id, { speaker: e.target.value })
                    }
                    className={`${inputClass} font-mono`}
                  />
                </label>
                <label className="col-span-8 flex flex-col gap-1">
                  <span className="text-[11px] text-neutral-400">Dialogue Overlay</span>
                  <input
                    type="text"
                    value={selectedShot.dialogue}
                    placeholder="Optional spoken line during this shot"
                    onChange={(e) =>
                      updateShot(activeScene.id, selectedShot.id, { dialogue: e.target.value })
                    }
                    className={inputClass}
                  />
                </label>
              </div>
            </div>

            {/* ==================== PER-SHOT PRODUCTION BIBLE OVERRIDES ==================== */}
            <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-4 flex flex-col gap-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-neutral-100">
                  Linked Production Bible Assets (Per-Shot Overrides)
                </h3>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Control which Characters, Costumes, Location, and Props are compiled into this specific frame.
                </p>
              </div>

              {/* Location Override */}
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-400">Location Plate</span>
                <select
                  value={selectedShot.locationId || activeScene.locationId || ''}
                  onChange={(e) =>
                    updateShot(activeScene.id, selectedShot.id, {
                      locationId: e.target.value || undefined,
                    })
                  }
                  className={inputClass}
                >
                  <option value="">Use Scene Default ({activeScene.slugline})</option>
                  {project.locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.intExt} {loc.name} ({loc.modifications.filter((m) => m.active).length} active mods)
                    </option>
                  ))}
                </select>
              </label>

              {/* Characters + Costume Overrides */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] text-neutral-400">
                  Characters in Frame & Costume Assignment
                </span>
                <div className="flex flex-col gap-2">
                  {project.characters.map((char) => {
                    const included = selectedShot.characterIds.includes(char.id);
                    const assignedCostumeId =
                      selectedShot.costumeOverrides[char.id] || char.defaultCostumeId || '';

                    return (
                      <div
                        key={char.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-md border border-[#1F2330] bg-[#0B0D13]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const nextChars = included
                              ? selectedShot.characterIds.filter((id) => id !== char.id)
                              : [...selectedShot.characterIds, char.id];
                            updateShot(activeScene.id, selectedShot.id, {
                              characterIds: nextChars,
                            });
                          }}
                          className="flex items-center gap-2.5 text-left"
                        >
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border ${
                              included
                                ? 'bg-amber-500 border-amber-500 text-neutral-950'
                                : 'border-neutral-600 text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                          </span>
                          <div>
                            <p className="text-xs font-medium text-neutral-100">{char.name}</p>
                            <p className="text-[11px] font-mono text-neutral-500">
                              {char.modifications.filter((m) => m.active).length} active mods
                            </p>
                          </div>
                        </button>

                        {included && (
                          <select
                            value={assignedCostumeId}
                            onChange={(e) =>
                              updateShot(activeScene.id, selectedShot.id, {
                                costumeOverrides: {
                                  ...selectedShot.costumeOverrides,
                                  [char.id]: e.target.value,
                                },
                              })
                            }
                            aria-label={`Costume for ${char.name}`}
                            className="bg-[#11131A] border border-[#252A3A] rounded px-2.5 py-1.5 text-[11px] text-neutral-200 max-w-[230px]"
                          >
                            <option value="">No Costume Linked</option>
                            {project.costumes.map((cs) => (
                              <option key={cs.id} value={cs.id}>
                                {cs.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Props Multi-Toggle */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] text-neutral-400">Important Props in Frame</span>
                <div className="flex flex-wrap gap-2">
                  {project.props.map((prop) => {
                    const included = selectedShot.propIds.includes(prop.id);
                    return (
                      <button
                        key={prop.id}
                        type="button"
                        onClick={() => {
                          const nextProps = included
                            ? selectedShot.propIds.filter((id) => id !== prop.id)
                            : [...selectedShot.propIds, prop.id];
                          updateShot(activeScene.id, selectedShot.id, { propIds: nextProps });
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs transition-colors ${
                          included
                            ? 'border-amber-500/60 bg-amber-500/10 text-amber-300'
                            : 'border-[#252A3A] bg-[#0B0D13] text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        <Check className={`w-3 h-3 ${included ? 'opacity-100' : 'opacity-20'}`} />
                        {prop.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Compiled Prompt Inspector */}
            <div className="border border-[#1F2330] bg-[#11131A] rounded-lg overflow-hidden">
              <button
                type="button"
                onClick={() => setShowCompiledPrompt((prev) => !prev)}
                className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-neutral-300 hover:text-white"
              >
                <span className="inline-flex items-center gap-2">
                  <Code2 className="w-3.5 h-3.5 text-amber-400" />
                  Inspect Live Compiled Aesthetic Prompt ({compiledSelectedShot.activeModificationCount} active mods)
                </span>
                <span className="font-mono text-[11px] text-neutral-500">
                  {showCompiledPrompt ? 'Hide' : 'Show'}
                </span>
              </button>
              {showCompiledPrompt && (
                <div className="px-4 pb-4 border-t border-[#1F2330] pt-3">
                  <pre className="font-mono text-[11px] text-neutral-300 whitespace-pre-wrap leading-relaxed bg-[#090A0F] p-3 rounded border border-[#1D212E] max-h-60 overflow-y-auto">
                    {compiledSelectedShot.prompt}
                  </pre>
                  {compiledSelectedShot.referenceImages.length > 0 && (
                    <div className="mt-3">
                      <p className="text-[11px] text-neutral-400 mb-2">
                        Attached Continuity Reference Images:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {compiledSelectedShot.referenceImages.map((ref, idx) => (
                          <div
                            key={idx}
                            className="flex items-center gap-2 p-1.5 rounded bg-[#090A0F] border border-[#1D212E]"
                          >
                            <img
                              src={ref.url}
                              alt={ref.label}
                              referrerPolicy="no-referrer"
                              className="w-7 h-7 rounded object-cover"
                            />
                            <span className="text-[11px] text-neutral-300">{ref.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Danger Zone */}
            <div className="flex items-center justify-between pt-2 border-t border-[#1F2330]">
              <button
                type="button"
                onClick={() => deleteShot(activeScene.id, selectedShot.id)}
                className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Shot
              </button>
              <button
                type="button"
                onClick={() => setSelectedShotId(null)}
                className="px-4 py-2 rounded-md border border-[#2A2F42] bg-[#161922] text-xs font-medium text-neutral-200 hover:text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
