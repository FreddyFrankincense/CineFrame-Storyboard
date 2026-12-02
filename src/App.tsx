import { useEffect, useState } from 'react';
import { AnimaticPlayerView } from './components/AnimaticPlayerView';
import { PitchDeckView } from './components/PitchDeckView';
import { ProductionBibleView } from './components/ProductionBibleView';
import { ScriptEditorView } from './components/ScriptEditorView';
import { StoryboardView } from './components/StoryboardView';
import { INITIAL_PROJECT } from './data/sampleProjects';
import { BibleSubSection, StudioProject, WorkspaceTab } from './types/studio';
import { compileShotSpecification } from './utils/promptCompiler';

const STORAGE_KEY = 'cineframe_studio_project_v1';

function loadInitialProject(): StudioProject {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as StudioProject;
      if (parsed && parsed.id && Array.isArray(parsed.scenes)) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed storage and fall back to pre-populated sample
  }
  return INITIAL_PROJECT;
}

const NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'script', label: 'Script & Breakdown' },
  { id: 'bible', label: 'Production Bible' },
  { id: 'storyboard', label: 'Storyboard Canvas' },
  { id: 'animatic', label: 'Animatic Player' },
  { id: 'pitch', label: 'Pitch Deck' },
];

export default function App() {
  const [project, setProject] = useState<StudioProject>(loadInitialProject);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('bible');
  const [activeBibleSection, setActiveBibleSection] = useState<BibleSubSection>('characters');
  const [isAnalyzingScript, setIsAnalyzingScript] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // If generated base64 frames exceed browser localStorage quota, keep state in memory gracefully
    }
  }, [project]);

  const handleNavigate = (tab: WorkspaceTab, bibleSection?: BibleSubSection) => {
    setActiveTab(tab);
    if (bibleSection) {
      setActiveBibleSection(bibleSection);
    }
  };

  const handleAnalyzeScript = async (rawScript: string) => {
    setScriptError(null);
    setIsAnalyzingScript(true);
    try {
      const res = await fetch('/api/script/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawScript,
          renderMode: project.globalRenderMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze screenplay.');
      }

      setProject((prev) => ({
        ...prev,
        id: `proj-${Date.now()}`,
        title: data.title || prev.title,
        logline: data.logline || prev.logline,
        genre: data.genre || prev.genre,
        rawScript,
        characters: data.characters || [],
        locations: data.locations || [],
        costumes: data.costumes || [],
        props: data.props || [],
        scenes: data.scenes || [],
      }));

      setActiveTab('bible');
      setActiveBibleSection('characters');
    } catch (err) {
      setScriptError(
        err instanceof Error ? err.message : 'Unable to analyze screenplay at this time.'
      );
    } finally {
      setIsAnalyzingScript(false);
    }
  };

  const handleGenerateShot = async (
    sceneId: string,
    shotId: string,
    directorEditInstruction?: string
  ) => {
    const scene = project.scenes.find((s) => s.id === sceneId);
    const shot = scene?.shots.find((sh) => sh.id === shotId);
    if (!scene || !shot) return;

    const compiled = compileShotSpecification(project, scene, shot, directorEditInstruction);

    setProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc) =>
        sc.id === sceneId
          ? {
              ...sc,
              shots: sc.shots.map((sh) =>
                sh.id === shotId ? { ...sh, status: 'generating', errorMessage: undefined } : sh
              ),
            }
          : sc
      ),
    }));

    try {
      const res = await fetch('/api/shot/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: compiled.prompt,
          aspectRatio: project.aspectRatio,
          referenceImages: compiled.referenceImages,
          previousFrameUrl: directorEditInstruction ? shot.imageUrl : undefined,
          directorEditInstruction,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to render storyboard frame.');
      }

      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) =>
          sc.id === sceneId
            ? {
                ...sc,
                shots: sc.shots.map((sh) =>
                  sh.id === shotId
                    ? { ...sh, imageUrl: data.imageUrl, status: 'done', errorMessage: undefined }
                    : sh
                ),
              }
            : sc
        ),
      }));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate storyboard frame.';
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((sc) =>
          sc.id === sceneId
            ? {
                ...sc,
                shots: sc.shots.map((sh) =>
                  sh.id === shotId ? { ...sh, status: 'error', errorMessage: message } : sh
                ),
              }
            : sc
        ),
      }));
    }
  };

  const handleResetSample = () => {
    localStorage.removeItem(STORAGE_KEY);
    setProject(INITIAL_PROJECT);
    setActiveTab('bible');
    setActiveBibleSection('characters');
  };

  return (
    <div className="min-h-screen bg-[#090A0F] text-[#F3F4F6] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-40 bg-[#090A0F]/95 backdrop-blur-md border-b border-[#1F2330]">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('script')}
            className="font-display text-lg font-bold tracking-tight text-white hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            CineFrame Studio
          </button>

          {/* Zone 2: 5 clean single-line navigation links */}
          <nav
            aria-label="Workspace views"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-white border-amber-500'
                      : 'text-neutral-400 border-transparent hover:text-neutral-200'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('pitch')}
              className="px-4 py-2 rounded-lg bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              Export Project
            </button>
          </div>
        </div>

        {/* Compact Mobile Navigation Row */}
        <div className="md:hidden border-t border-[#1F2330] px-4 py-2 flex items-center gap-4 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                  active ? 'text-amber-400' : 'text-neutral-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Active Workspace */}
      <main className="flex-1">
        {activeTab === 'script' && (
          <ScriptEditorView
            project={project}
            isAnalyzing={isAnalyzingScript}
            errorMessage={scriptError}
            onUpdateRawScript={(rawScript) =>
              setProject((prev) => ({ ...prev, rawScript }))
            }
            onUpdateProjectMeta={(patch) =>
              setProject((prev) => ({ ...prev, ...patch }))
            }
            onAnalyzeScript={handleAnalyzeScript}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'bible' && (
          <ProductionBibleView
            project={project}
            activeSubSection={activeBibleSection}
            onChangeSubSection={setActiveBibleSection}
            onUpdateProject={setProject}
          />
        )}

        {activeTab === 'storyboard' && (
          <StoryboardView
            project={project}
            onUpdateProject={setProject}
            onGenerateShot={handleGenerateShot}
          />
        )}

        {activeTab === 'animatic' && <AnimaticPlayerView project={project} />}

        {activeTab === 'pitch' && (
          <PitchDeckView project={project} onResetSample={handleResetSample} />
        )}
      </main>
    </div>
  );
}
