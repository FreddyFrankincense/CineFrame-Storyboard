import React from 'react';
import { Download, FileJson, FileSpreadsheet, Printer, RotateCcw } from 'lucide-react';
import { StudioProject } from '../types/studio';
import { compileShotSpecification } from '../utils/promptCompiler';

interface PitchDeckViewProps {
  project: StudioProject;
  onResetSample: () => void;
}

export const PitchDeckView: React.FC<PitchDeckViewProps> = ({ project, onResetSample }) => {
  const totalShots = project.scenes.reduce((acc, s) => acc + s.shots.length, 0);
  const totalDuration = project.scenes.reduce(
    (acc, s) => acc + s.shots.reduce((inner, sh) => inner + sh.durationSec, 0),
    0
  );

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-cineframe.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const headers = [
      'Scene',
      'Slugline',
      'Shot',
      'Render Mode',
      'Shot Size',
      'Angle',
      'Movement',
      'Lens',
      'Duration (s)',
      'Characters',
      'Location',
      'Props',
      'Action',
      'Blocking',
      'Speaker',
      'Dialogue',
    ];

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const rows: string[] = [headers.join(',')];
    for (const scene of project.scenes) {
      for (const shot of scene.shots) {
        const compiled = compileShotSpecification(project, scene, shot);
        rows.push(
          [
            scene.sceneNumber,
            scene.slugline,
            shot.shotNumber,
            shot.renderMode,
            shot.shotSize,
            shot.cameraAngle,
            shot.cameraMovement,
            shot.lens,
            shot.durationSec,
            compiled.resolvedCharacters.map((c) => c.character.name).join(' / '),
            compiled.resolvedLocation?.name || '',
            compiled.resolvedProps.map((p) => p.name).join(' / '),
            shot.actionDescription,
            shot.blockingNotes,
            shot.speaker,
            shot.dialogue,
          ]
            .map(escapeCsv)
            .join(',')
        );
      }
    }

    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-shot-list.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-6 py-8 flex flex-col gap-10">
      {/* Export Control Bar (Hidden on Print) */}
      <div className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1F2330] pb-6">
        <div>
          <p className="text-xs font-mono text-amber-400 tracking-wide mb-1.5">
            STEP 05 · PRODUCTION LOOKBOOK & DELIVERABLES
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-100">
            Pitch Deck & Shot List Export
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Formatted presentation combining your Visual Moodboard, complete Production Design Bible (Characters, Locations, Costuming, Props & Active Modifications), and annotated Storyboard spreads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onResetSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2A2F42] bg-[#161922] text-xs font-medium text-neutral-300 hover:text-white whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Sample Project
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2A2F42] bg-[#161922] text-xs font-medium text-neutral-200 hover:border-amber-500/60 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-amber-400" />
            Export Shot List CSV
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#2A2F42] bg-[#161922] text-xs font-medium text-neutral-200 hover:border-amber-500/60 whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5 text-amber-400" />
            Export Project JSON
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Print / Save as PDF
          </button>
        </div>
      </div>

      {/* ==================== SPREAD 1: COVER & MOODBOARD DNA ==================== */}
      <section className="border border-[#1F2330] bg-[#11131A] rounded-xl p-8 flex flex-col gap-6 print:border-neutral-300 print:bg-white">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1F2330] pb-6 print:border-neutral-300">
          <div className="max-w-3xl">
            <p className="font-mono text-xs text-amber-400 print:text-neutral-600 mb-2">
              DIRECTOR&apos;S TREATMENT & PRE-VISUALIZATION LOOKBOOK · {project.genre.toUpperCase()}
            </p>
            <h2 className="font-display text-4xl font-bold tracking-tight text-white print:text-neutral-900">
              {project.title}
            </h2>
            <p className="text-base text-neutral-300 print:text-neutral-700 mt-3 leading-relaxed">
              {project.logline}
            </p>
          </div>
          <div className="flex flex-col md:items-end gap-1 font-mono text-xs text-neutral-400 tabular-nums shrink-0">
            <span>{project.scenes.length} Scenes · {totalShots} Shots</span>
            <span>Estimated Animatic: {totalDuration.toFixed(1)}s</span>
            <span>Format: {project.aspectRatio}</span>
          </div>
        </div>

        {/* Visual Style DNA + Moodboard Plates */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 flex flex-col gap-3">
            <h3 className="font-display text-sm font-semibold text-neutral-200 print:text-neutral-900">
              Visual Style DNA & Cinematography
            </h3>
            <p className="text-xs text-neutral-300 print:text-neutral-700 leading-relaxed">
              {project.moodboard.styleDnaPrompt}
            </p>
            <div className="text-xs text-neutral-400 print:text-neutral-600 space-y-1.5 pt-2 border-t border-[#1F2330] print:border-neutral-200">
              <p>
                <strong className="text-neutral-200 print:text-neutral-900">Color Grade:</strong>{' '}
                {project.moodboard.colorGradingNotes}
              </p>
              <p>
                <strong className="text-neutral-200 print:text-neutral-900">Optics & Stock:</strong>{' '}
                {project.moodboard.cameraStockNotes}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-3">
            {project.moodboard.images.map((img) => (
              <div
                key={img.id}
                className="rounded-md overflow-hidden border border-[#232736] bg-[#090A0F] print:border-neutral-300"
              >
                <div className="aspect-video">
                  <img
                    src={img.dataUrl}
                    alt={img.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-medium text-neutral-200 print:text-neutral-900">
                    {img.label}
                  </p>
                  <p className="text-[11px] text-neutral-400 print:text-neutral-600 mt-0.5">
                    {img.notes}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== SPREAD 2: PRODUCTION DESIGN BIBLE ==================== */}
      <section className="flex flex-col gap-6 print-page-break">
        <div className="border-b border-[#1F2330] pb-3 print:border-neutral-300">
          <p className="font-mono text-xs text-amber-400 print:text-neutral-600">
            PRODUCTION DESIGN BIBLE
          </p>
          <h2 className="font-display text-2xl font-semibold text-neutral-100 print:text-neutral-900 mt-0.5">
            Characters, Locations, Costuming & Important Props
          </h2>
        </div>

        {/* Characters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {project.characters.map((char) => {
            const activeMods = char.modifications.filter((m) => m.active);
            return (
              <div
                key={char.id}
                className="print-break-inside-avoid border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex gap-4 print:border-neutral-300 print:bg-white"
              >
                {char.referenceImageUrl && (
                  <img
                    src={char.referenceImageUrl}
                    alt={char.name}
                    referrerPolicy="no-referrer"
                    className="w-28 h-28 rounded-md object-cover border border-[#232736] shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1 flex flex-col gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-neutral-100 print:text-neutral-900">
                      {char.name}
                    </h3>
                    <p className="text-xs text-amber-400 print:text-neutral-600">{char.role}</p>
                  </div>

                  <p className="font-mono text-[11px] text-neutral-400 print:text-neutral-700 leading-relaxed">
                    {[
                      char.attributes.age && `Age ${char.attributes.age}`,
                      char.attributes.height,
                      char.attributes.weight,
                      char.attributes.hairColor && `${char.attributes.hairColor} hair`,
                      char.attributes.eyeColor && `${char.attributes.eyeColor} eyes`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>

                  <p className="text-xs text-neutral-300 print:text-neutral-700">
                    <strong>Hairstyle & Makeup:</strong> {char.attributes.hairstyle}
                    {char.attributes.makeup ? ` — ${char.attributes.makeup}` : ''}
                  </p>

                  {activeMods.length > 0 && (
                    <div className="pt-1.5 border-t border-[#1F2330] print:border-neutral-200">
                      <p className="text-[11px] font-medium text-neutral-400 mb-1">
                        Applied Modifications ({activeMods.length}):
                      </p>
                      <ul className="space-y-0.5 text-[11px] text-neutral-300 print:text-neutral-700">
                        {activeMods.map((m) => (
                          <li key={m.id}>
                            • [{m.category}] {m.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Locations, Costumes & Props Summary Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {project.locations.map((loc) => (
            <div
              key={loc.id}
              className="print-break-inside-avoid border border-[#1F2330] bg-[#11131A] rounded-lg overflow-hidden print:border-neutral-300 print:bg-white"
            >
              {loc.referenceImageUrl && (
                <div className="aspect-video">
                  <img
                    src={loc.referenceImageUrl}
                    alt={loc.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-4 flex flex-col gap-1.5">
                <p className="font-mono text-[11px] text-amber-400 print:text-neutral-600">
                  LOCATION · {loc.intExt} {loc.timeOfDay}
                </p>
                <h4 className="font-display text-sm font-semibold text-neutral-100 print:text-neutral-900">
                  {loc.name}
                </h4>
                <p className="text-xs text-neutral-400 print:text-neutral-700">
                  {loc.attributes.architecturalStyle} · {loc.attributes.primaryMaterials}
                </p>
                {loc.modifications.filter((m) => m.active).length > 0 && (
                  <p className="text-[11px] text-neutral-300 print:text-neutral-600 pt-1">
                    Mods: {loc.modifications.filter((m) => m.active).map((m) => m.text).join('; ')}
                  </p>
                )}
              </div>
            </div>
          ))}

          {project.costumes.map((cos) => (
            <div
              key={cos.id}
              className="print-break-inside-avoid border border-[#1F2330] bg-[#11131A] rounded-lg p-4 flex flex-col gap-1.5 print:border-neutral-300 print:bg-white"
            >
              <p className="font-mono text-[11px] text-amber-400 print:text-neutral-600">
                COSTUMING
              </p>
              <h4 className="font-display text-sm font-semibold text-neutral-100 print:text-neutral-900">
                {cos.name}
              </h4>
              <p className="text-xs text-neutral-400 print:text-neutral-700">
                {cos.attributes.silhouette} · {cos.attributes.primaryFabric}
              </p>
              <p className="text-xs text-neutral-400 print:text-neutral-700">
                Wear: {cos.attributes.conditionWear}
              </p>
              {cos.modifications.filter((m) => m.active).length > 0 && (
                <p className="text-[11px] text-neutral-300 print:text-neutral-600 pt-1">
                  Mods: {cos.modifications.filter((m) => m.active).map((m) => m.text).join('; ')}
                </p>
              )}
            </div>
          ))}

          {project.props.map((prop) => (
            <div
              key={prop.id}
              className="print-break-inside-avoid border border-[#1F2330] bg-[#11131A] rounded-lg overflow-hidden print:border-neutral-300 print:bg-white"
            >
              {prop.referenceImageUrl && (
                <div className="aspect-video bg-[#090A0F]">
                  <img
                    src={prop.referenceImageUrl}
                    alt={prop.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-4 flex flex-col gap-1.5">
                <p className="font-mono text-[11px] text-amber-400 print:text-neutral-600">
                  HERO PROP · {prop.category.toUpperCase()}
                </p>
                <h4 className="font-display text-sm font-semibold text-neutral-100 print:text-neutral-900">
                  {prop.name}
                </h4>
                <p className="text-xs text-neutral-400 print:text-neutral-700">
                  {prop.attributes.dimensionsScale} · {prop.attributes.materialFinish}
                </p>
                {prop.modifications.filter((m) => m.active).length > 0 && (
                  <p className="text-[11px] text-neutral-300 print:text-neutral-600 pt-1">
                    Mods: {prop.modifications.filter((m) => m.active).map((m) => m.text).join('; ')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ==================== SPREAD 3: ANNOTATED STORYBOARD SHOT LIST ==================== */}
      <section className="flex flex-col gap-6 print-page-break">
        <div className="border-b border-[#1F2330] pb-3 print:border-neutral-300">
          <p className="font-mono text-xs text-amber-400 print:text-neutral-600">
            STORYBOARD SPREADS & CAMERA COVERAGE
          </p>
          <h2 className="font-display text-2xl font-semibold text-neutral-100 print:text-neutral-900 mt-0.5">
            Annotated Shot Sequence
          </h2>
        </div>

        {project.scenes.map((scene) => (
          <div key={scene.id} className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#1F2330] pb-2 print:border-neutral-300">
              <h3 className="font-mono text-sm font-semibold text-neutral-100 print:text-neutral-900">
                SCENE {scene.sceneNumber} — {scene.slugline}
              </h3>
              <span className="font-mono text-xs text-neutral-400 tabular-nums">
                {scene.shots.length} shots
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {scene.shots.map((shot) => (
                <div
                  key={shot.id}
                  className="print-break-inside-avoid border border-[#1F2330] bg-[#11131A] rounded-lg overflow-hidden print:border-neutral-300 print:bg-white"
                >
                  <div className="aspect-video bg-[#090A0F]">
                    {shot.imageUrl ? (
                      <img
                        src={shot.imageUrl}
                        alt={`Shot ${shot.shotNumber}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-mono text-xs text-neutral-500">
                        UNRENDERED FRAME · SHOT {shot.shotNumber}
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between font-mono text-[11px] text-amber-400 print:text-neutral-700">
                      <span>
                        SHOT {shot.shotNumber} · {shot.shotSize} · {shot.lens}
                      </span>
                      <span className="tabular-nums">{shot.durationSec.toFixed(1)}s</span>
                    </div>
                    <p className="text-xs text-neutral-200 print:text-neutral-900 leading-relaxed">
                      {shot.actionDescription}
                    </p>
                    <p className="text-[11px] text-neutral-400 print:text-neutral-600">
                      <strong>Blocking:</strong> {shot.blockingNotes}
                    </p>
                    {shot.dialogue && (
                      <p className="text-xs italic text-neutral-300 print:text-neutral-800 pt-1 border-t border-[#1F2330] print:border-neutral-200">
                        {shot.speaker ? `${shot.speaker}: ` : ''}“{shot.dialogue}”
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <footer className="no-print border-t border-[#1F2330] pt-6 pb-8 flex items-center justify-between text-xs text-neutral-500">
        <span>CineFrame Studio · Pre-Visualization & Production Design Suite</span>
        <button
          type="button"
          onClick={handleExportJson}
          className="inline-flex items-center gap-1.5 text-neutral-400 hover:text-neutral-200"
        >
          <Download className="w-3.5 h-3.5" />
          Download Backup JSON
        </button>
      </footer>
    </div>
  );
};
