import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Film,
  Loader2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { SAMPLE_SCRIPTS } from '../data/sampleProjects';
import { BibleSubSection, StudioProject, WorkspaceTab } from '../types/studio';

interface ScriptEditorViewProps {
  project: StudioProject;
  isAnalyzing: boolean;
  errorMessage: string | null;
  onUpdateRawScript: (script: string) => void;
  onUpdateProjectMeta: (patch: Partial<Pick<StudioProject, 'title' | 'logline' | 'genre'>>) => void;
  onAnalyzeScript: (scriptText: string) => Promise<void>;
  onNavigate: (tab: WorkspaceTab, bibleSection?: BibleSubSection) => void;
}

export const ScriptEditorView: React.FC<ScriptEditorViewProps> = ({
  project,
  isAnalyzing,
  errorMessage,
  onUpdateRawScript,
  onUpdateProjectMeta,
  onAnalyzeScript,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const lineCount = project.rawScript ? project.rawScript.split('\n').length : 0;
  const wordCount = project.rawScript.trim()
    ? project.rawScript.trim().split(/\s+/).length
    : 0;
  const totalShots = project.scenes.reduce((acc, sc) => acc + sc.shots.length, 0);

  const handleFile = async (file: File) => {
    setUploadError(null);
    setUploadNotice(null);

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (ext === 'txt' || ext === 'fountain' || ext === 'md') {
      const text = await file.text();
      onUpdateRawScript(text);
      setUploadNotice(`Loaded "${file.name}" (${text.split(/\s+/).length} words). Click Analyze & Break Down Script to parse scenes and assets.`);
      return;
    }

    if (ext === 'pdf' || file.type === 'application/pdf') {
      setIsExtractingPdf(true);
      try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        let binary = '';
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        const base64Pdf = btoa(binary);

        const res = await fetch('/api/script/extract-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64Pdf, filename: file.name }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to extract PDF screenplay.');
        }
        onUpdateRawScript(data.text);
        setUploadNotice(`Extracted screenplay from "${file.name}". Review the text below and click Analyze & Break Down Script.`);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Unable to parse PDF file.');
      } finally {
        setIsExtractingPdf(false);
      }
      return;
    }

    setUploadError('Unsupported file format. Please upload a .txt, .fountain, or .pdf screenplay.');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  return (
    <div className="max-w-[1320px] mx-auto px-6 py-8 flex flex-col gap-8">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1F2330] pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-mono text-amber-400 tracking-wide mb-2">
            STEP 01 · SCREENPLAY IMPORT & BREAKDOWN
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-100 [text-wrap:balance]">
            Script & Production Breakdown
          </h1>
          <p className="text-sm text-neutral-400 mt-2 leading-relaxed">
            Paste screenplay scenes or upload a .txt, .fountain, or .pdf script. CineFrame extracts scenes, camera coverage, character blocking, and seeds your Production Design Bible for Characters, Locations, Costuming, and Props.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.fountain,.pdf,text/plain,application/pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFile(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isExtractingPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#2A2F42] bg-[#161922] text-xs font-medium text-neutral-200 hover:border-neutral-500 transition-colors whitespace-nowrap shrink-0"
          >
            {isExtractingPdf ? (
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
            ) : (
              <Upload className="w-4 h-4 text-neutral-400" />
            )}
            {isExtractingPdf ? 'Extracting PDF...' : 'Upload .txt / .fountain / .pdf'}
          </button>

          <button
            type="button"
            onClick={() => void onAnalyzeScript(project.rawScript)}
            disabled={isAnalyzing || project.rawScript.trim().length < 20}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            {isAnalyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {isAnalyzing ? 'Analyzing Screenplay...' : 'Analyze & Break Down Script'}
          </button>
        </div>
      </div>

      {/* Alerts */}
      {(errorMessage || uploadError) && (
        <div className="flex items-start gap-3 p-4 rounded-lg border border-red-500/40 bg-red-950/30 text-sm text-red-200">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <p>{errorMessage || uploadError}</p>
        </div>
      )}

      {uploadNotice && (
        <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
          <span>{uploadNotice}</span>
          <button
            type="button"
            onClick={() => setUploadNotice(null)}
            className="text-amber-300 hover:text-amber-100 font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Screenplay Input + Sample Loader */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Sample Screenplay Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-neutral-400">Load sample script:</span>
            <div className="flex flex-wrap items-center gap-2">
              {SAMPLE_SCRIPTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    onUpdateRawScript(sample.script);
                    onUpdateProjectMeta({
                      title: sample.title,
                      genre: sample.genre,
                      logline: sample.summary,
                    });
                    setUploadNotice(`Loaded sample "${sample.title}". Click Analyze & Break Down Script to parse its scenes and assets.`);
                  }}
                  className="px-3 py-1.5 rounded-md border border-[#232736] bg-[#11131A] text-xs text-neutral-300 hover:text-white hover:border-amber-500/50 transition-colors whitespace-nowrap"
                >
                  {sample.title}
                </button>
              ))}
            </div>
          </div>

          {/* Dropzone + Screenplay Monospace Editor */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-lg border transition-colors bg-[#11131A] overflow-hidden ${
              isDragging ? 'border-amber-400 bg-amber-500/5' : 'border-[#1F2330]'
            }`}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#1F2330] bg-[#141720]">
              <div className="flex items-center gap-2 text-xs text-neutral-300">
                <FileText className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-medium">Screenplay Manuscript</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-neutral-400">
                <span>{lineCount} lines</span>
                <span aria-hidden="true">·</span>
                <span>{wordCount} words</span>
              </div>
            </div>

            <textarea
              value={project.rawScript}
              onChange={(e) => onUpdateRawScript(e.target.value)}
              spellCheck={false}
              placeholder="Paste your screenplay here (INT./EXT. scene headings, action lines, character cues, dialogue) or drag and drop a .txt, .fountain, or .pdf file..."
              className="w-full h-[520px] bg-transparent p-5 font-mono text-[13px] leading-relaxed text-neutral-200 placeholder:text-neutral-600 focus:outline-none resize-y"
            />
          </div>
        </div>

        {/* Right 5 Columns: Project Metadata & Extracted Breakdown Summary */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Project Details */}
          <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex flex-col gap-4">
            <h2 className="font-display text-base font-semibold text-neutral-100">
              Project Identification
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-neutral-400">Project Title</span>
                <input
                  type="text"
                  value={project.title}
                  onChange={(e) => onUpdateProjectMeta({ title: e.target.value })}
                  className="bg-[#090A0F] border border-[#252A3A] rounded-md px-3 py-2 text-xs text-neutral-100 focus:outline-none focus:border-amber-500/70"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-neutral-400">Genre / Tone</span>
                <input
                  type="text"
                  value={project.genre}
                  onChange={(e) => onUpdateProjectMeta({ genre: e.target.value })}
                  className="bg-[#090A0F] border border-[#252A3A] rounded-md px-3 py-2 text-xs text-neutral-100 focus:outline-none focus:border-amber-500/70"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs text-neutral-400">Logline</span>
              <textarea
                rows={2}
                value={project.logline}
                onChange={(e) => onUpdateProjectMeta({ logline: e.target.value })}
                className="bg-[#090A0F] border border-[#252A3A] rounded-md px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-amber-500/70 resize-none leading-relaxed"
              />
            </label>
          </div>

          {/* Breakdown Registry Telemetry */}
          <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-neutral-100">
                Current Production Breakdown
              </h2>
              <span className="font-mono text-xs text-neutral-400 tabular-nums">
                {project.scenes.length} scenes · {totalShots} shots
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => onNavigate('bible', 'characters')}
                className="text-left p-3.5 rounded-md border border-[#1F2330] bg-[#161922] hover:border-amber-500/50 transition-colors"
              >
                <p className="text-xs text-neutral-400">Characters</p>
                <p className="font-mono text-xl font-semibold text-neutral-100 tabular-nums mt-1">
                  {project.characters.length}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1 truncate">
                  {project.characters.map((c) => c.name).join(', ') || 'None parsed yet'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('bible', 'locations')}
                className="text-left p-3.5 rounded-md border border-[#1F2330] bg-[#161922] hover:border-amber-500/50 transition-colors"
              >
                <p className="text-xs text-neutral-400">Locations</p>
                <p className="font-mono text-xl font-semibold text-neutral-100 tabular-nums mt-1">
                  {project.locations.length}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1 truncate">
                  {project.locations.map((l) => l.name).join(', ') || 'None parsed yet'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('bible', 'costumes')}
                className="text-left p-3.5 rounded-md border border-[#1F2330] bg-[#161922] hover:border-amber-500/50 transition-colors"
              >
                <p className="text-xs text-neutral-400">Costuming</p>
                <p className="font-mono text-xl font-semibold text-neutral-100 tabular-nums mt-1">
                  {project.costumes.length}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1 truncate">
                  {project.costumes.map((c) => c.name).join(', ') || 'None parsed yet'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('bible', 'props')}
                className="text-left p-3.5 rounded-md border border-[#1F2330] bg-[#161922] hover:border-amber-500/50 transition-colors"
              >
                <p className="text-xs text-neutral-400">Important Props</p>
                <p className="font-mono text-xl font-semibold text-neutral-100 tabular-nums mt-1">
                  {project.props.length}
                </p>
                <p className="text-[11px] text-neutral-500 mt-1 truncate">
                  {project.props.map((p) => p.name).join(', ') || 'None parsed yet'}
                </p>
              </button>
            </div>

            {/* Parsed Scene List */}
            {project.scenes.length > 0 && (
              <div className="border-t border-[#1F2330] pt-4 flex flex-col gap-2.5">
                <p className="text-xs font-medium text-neutral-400">Scene Coverage</p>
                <div className="flex flex-col gap-2 max-h-[200px] overflow-y-auto pr-1">
                  {project.scenes.map((scene) => (
                    <div
                      key={scene.id}
                      className="p-3 rounded-md bg-[#0D0F15] border border-[#1D212E]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-medium text-neutral-200 truncate">
                          SC {scene.sceneNumber} · {scene.slugline}
                        </span>
                        <span className="font-mono text-[11px] text-amber-400 tabular-nums shrink-0">
                          {scene.shots.length} shots
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                        {scene.synopsis}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#1F2330]">
              <button
                type="button"
                onClick={() => onNavigate('bible', 'characters')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors"
              >
                Fine-Tune Attributes in Production Bible
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('storyboard')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-300 hover:text-white transition-colors"
              >
                <Film className="w-3.5 h-3.5" />
                Open Storyboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
