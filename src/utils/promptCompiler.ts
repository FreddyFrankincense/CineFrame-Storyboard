import {
  CharacterAsset,
  CostumeAsset,
  LocationAsset,
  ModificationEntry,
  PropAsset,
  RenderMode,
  Scene,
  Shot,
  StudioProject,
} from '../types/studio';

export const CINEMATOGRAPHY_PRESETS: Array<{
  id: string;
  label: string;
  category: string;
  promptSnippet: string;
}> = [
  {
    id: 'anamorphic-35mm',
    label: 'Anamorphic 35mm Film',
    category: 'Optics',
    promptSnippet: '35mm anamorphic cinema lens, subtle oval bokeh, delicate organic film grain, cinema widescreen composition',
  },
  {
    id: 'deakins-naturalism',
    label: 'Motivated Practical Lighting',
    category: 'Lighting',
    promptSnippet: 'Roger Deakins style motivated practical tungsten lamps against deep cool natural shadow falloff, atmospheric depth',
  },
  {
    id: 'chiaroscuro-noir',
    label: 'Chiaroscuro High Contrast',
    category: 'Lighting',
    promptSnippet: 'sculpted chiaroscuro hard rim lighting, rich velvet shadow density, architectural light shafts',
  },
  {
    id: 'teal-amber-grade',
    label: 'Nocturnal Slate & Amber',
    category: 'Color',
    promptSnippet: 'restrained slate-teal shadow tones balanced with warm tungsten amber practical highlights',
  },
  {
    id: 'bleach-bypass',
    label: 'Desaturated Silver Retention',
    category: 'Color',
    promptSnippet: 'silver-retention bleach-bypass film print aesthetic, muted chroma, crisp micro-contrast',
  },
  {
    id: 'golden-hour-haze',
    label: 'Golden Hour Backlight',
    category: 'Atmosphere',
    promptSnippet: 'low-angle warm golden hour rim light, delicate atmospheric dust haze, soft lens bloom',
  },
  {
    id: 'wet-surface-reflections',
    label: 'Rain & Specular Reflections',
    category: 'Atmosphere',
    promptSnippet: 'rain-slicked glass and steel surfaces catching specular practical reflections, humid nocturnal air',
  },
  {
    id: 'handheld-verite',
    label: 'Intimate Handheld Verite',
    category: 'Camera',
    promptSnippet: 'intimate naturalistic handheld camera framing, shallow depth of field, raw documentary immediacy',
  },
];

function formatActiveModifications(mods: ModificationEntry[]): string {
  const active = mods.filter((m) => m.active && m.text.trim().length > 0);
  if (active.length === 0) return '';
  return active.map((m) => `${m.category ? `[${m.category}] ` : ''}${m.text.trim()}`).join('; ');
}

export function compileCharacterPrompt(
  character: CharacterAsset,
  costume?: CostumeAsset | null,
  styleDna?: string
): string {
  const a = character.attributes;
  const physicalSpecs = [
    a.age && `age ${a.age}`,
    a.height && `height ${a.height}`,
    a.weight && `weight ${a.weight}`,
    a.build && `${a.build} build`,
    a.skinTone && `${a.skinTone} skin tone`,
    a.hairColor && a.hairstyle
      ? `${a.hairColor} hair styled in ${a.hairstyle}`
      : a.hairColor
      ? `${a.hairColor} hair`
      : a.hairstyle,
    a.eyeColor && `${a.eyeColor} eyes`,
    a.makeup && `makeup/grooming: ${a.makeup}`,
    a.distinguishingFeatures && `distinguishing features: ${a.distinguishingFeatures}`,
  ]
    .filter(Boolean)
    .join(', ');

  const activeMods = formatActiveModifications(character.modifications);
  const costumeText = costume ? compileCostumeSummary(costume) : '';

  return [
    `Cinematic character reference sheet portrait of ${character.name} (${character.role}).`,
    character.scriptBaseline ? `Baseline: ${character.scriptBaseline}.` : '',
    physicalSpecs ? `Physical attributes: ${physicalSpecs}.` : '',
    activeMods ? `Applied aesthetic modifications: ${activeMods}.` : '',
    costumeText ? `Wardrobe: ${costumeText}.` : '',
    styleDna ? `Visual Style DNA: ${styleDna}.` : '',
    'Photorealistic 35mm cinema lookbook portrait, crisp facial detail, natural skin texture, neutral studio-cinematic framing for cross-scene continuity.',
  ]
    .filter(Boolean)
    .join(' ');
}

export function compileLocationPrompt(location: LocationAsset, styleDna?: string): string {
  const a = location.attributes;
  const specs = [
    a.architecturalStyle && `architecture: ${a.architecturalStyle}`,
    a.era && `era: ${a.era}`,
    a.primaryMaterials && `materials: ${a.primaryMaterials}`,
    a.colorPalette && `palette: ${a.colorPalette}`,
    a.lightingSources && `lighting: ${a.lightingSources}`,
    a.weatherAtmosphere && `atmosphere: ${a.weatherAtmosphere}`,
    a.setDressing && `set dressing: ${a.setDressing}`,
  ]
    .filter(Boolean)
    .join('; ');

  const activeMods = formatActiveModifications(location.modifications);

  return [
    `Cinematic production design location plate for ${location.intExt} ${location.name} (${location.timeOfDay}).`,
    location.scriptBaseline ? `Environment baseline: ${location.scriptBaseline}.` : '',
    specs ? `Production design specifications: ${specs}.` : '',
    activeMods ? `Applied location modifications: ${activeMods}.` : '',
    styleDna ? `Visual Style DNA: ${styleDna}.` : '',
    'Wide architectural 35mm establishing film still, rich surface textures, accurate motivated light falloff, no text or watermarks.',
  ]
    .filter(Boolean)
    .join(' ');
}

export function compileCostumeSummary(costume: CostumeAsset): string {
  const a = costume.attributes;
  const specs = [
    a.silhouette && a.silhouette,
    a.primaryFabric && `crafted in ${a.primaryFabric}`,
    a.colorPalette && `colorway: ${a.colorPalette}`,
    a.conditionWear && `condition: ${a.conditionWear}`,
    a.accessoriesFootwear && `accessories: ${a.accessoriesFootwear}`,
  ]
    .filter(Boolean)
    .join(', ');
  const activeMods = formatActiveModifications(costume.modifications);
  return [
    `${costume.name}`,
    specs && `(${specs})`,
    activeMods && `[Modifications: ${activeMods}]`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function compileCostumePrompt(
  costume: CostumeAsset,
  characterName?: string,
  styleDna?: string
): string {
  return [
    `Cinema costume department wardrobe reference plate: ${compileCostumeSummary(costume)}.`,
    characterName ? `Designed for character: ${characterName}.` : '',
    costume.scriptBaseline ? `Context: ${costume.scriptBaseline}.` : '',
    styleDna ? `Visual Style DNA: ${styleDna}.` : '',
    'Editorial full-length studio wardrobe lookbook photography showing fabric drape, stitching, weathering, and accessories under crisp cinematic key lighting.',
  ]
    .filter(Boolean)
    .join(' ');
}

export function compilePropSummary(prop: PropAsset): string {
  const a = prop.attributes;
  const specs = [
    a.dimensionsScale && `scale: ${a.dimensionsScale}`,
    a.materialFinish && `material: ${a.materialFinish}`,
    a.eraOrigin && `era: ${a.eraOrigin}`,
    a.conditionPatina && `patina/wear: ${a.conditionPatina}`,
    a.actionState && `state: ${a.actionState}`,
  ]
    .filter(Boolean)
    .join(', ');
  const activeMods = formatActiveModifications(prop.modifications);
  return [
    `${prop.name}`,
    specs && `(${specs})`,
    activeMods && `[Modifications: ${activeMods}]`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function compilePropPrompt(prop: PropAsset, styleDna?: string): string {
  return [
    `Cinema art department hero prop reference photograph: ${compilePropSummary(prop)}.`,
    prop.scriptBaseline ? `Script context: ${prop.scriptBaseline}.` : '',
    styleDna ? `Visual Style DNA: ${styleDna}.` : '',
    'Macro studio tabletop product photograph on dark slate surface, directional rim lighting highlighting material patina, engraved details, and tactile texture.',
  ]
    .filter(Boolean)
    .join(' ');
}

export interface CompiledShotSpec {
  prompt: string;
  activeModificationCount: number;
  resolvedLocation: LocationAsset | null;
  resolvedCharacters: Array<{
    character: CharacterAsset;
    costume: CostumeAsset | null;
  }>;
  resolvedProps: PropAsset[];
  referenceImages: Array<{ label: string; url: string }>;
}

export function compileShotSpecification(
  project: StudioProject,
  scene: Scene,
  shot: Shot,
  directorEditInstruction?: string
): CompiledShotSpec {
  const resolvedLocationId = shot.locationId || scene.locationId;
  const resolvedLocation =
    project.locations.find((l) => l.id === resolvedLocationId) || null;

  const resolvedCharacters = shot.characterIds
    .map((charId) => {
      const character = project.characters.find((c) => c.id === charId);
      if (!character) return null;
      const costumeId = shot.costumeOverrides[charId] || character.defaultCostumeId;
      const costume = project.costumes.find((cs) => cs.id === costumeId) || null;
      return { character, costume };
    })
    .filter((entry): entry is { character: CharacterAsset; costume: CostumeAsset | null } => Boolean(entry));

  const resolvedProps = shot.propIds
    .map((pid) => project.props.find((p) => p.id === pid))
    .filter((p): p is PropAsset => Boolean(p));

  let activeModificationCount = 0;

  const characterBlocks = resolvedCharacters.map(({ character, costume }) => {
    const charActiveMods = character.modifications.filter((m) => m.active);
    activeModificationCount += charActiveMods.length;
    const a = character.attributes;
    const traits = [
      a.age && `age ${a.age}`,
      a.height && a.height,
      a.weight && a.weight,
      a.build && `${a.build} build`,
      a.skinTone && `${a.skinTone} skin`,
      a.hairColor && a.hairstyle
        ? `${a.hairColor} ${a.hairstyle}`
        : a.hairColor || a.hairstyle,
      a.eyeColor && `${a.eyeColor} eyes`,
      a.makeup && `makeup: ${a.makeup}`,
      a.distinguishingFeatures && a.distinguishingFeatures,
    ]
      .filter(Boolean)
      .join(', ');

    let costumeStr = '';
    if (costume) {
      activeModificationCount += costume.modifications.filter((m) => m.active).length;
      costumeStr = ` wearing ${compileCostumeSummary(costume)}`;
    }

    const modStr = formatActiveModifications(character.modifications);
    return `${character.name} (${traits}${modStr ? `; mods: ${modStr}` : ''})${costumeStr}`;
  });

  let locationBlock = `${scene.slugline}. ${scene.lightingNotes}`;
  if (resolvedLocation) {
    activeModificationCount += resolvedLocation.modifications.filter((m) => m.active).length;
    const la = resolvedLocation.attributes;
    const locSpecs = [
      la.architecturalStyle,
      la.era,
      la.primaryMaterials,
      la.colorPalette && `palette ${la.colorPalette}`,
      la.lightingSources && `lighting ${la.lightingSources}`,
      la.weatherAtmosphere,
      la.setDressing,
    ]
      .filter(Boolean)
      .join(', ');
    const locMods = formatActiveModifications(resolvedLocation.modifications);
    locationBlock = `${resolvedLocation.intExt} ${resolvedLocation.name} (${resolvedLocation.timeOfDay}) — ${locSpecs}${locMods ? `; mods: ${locMods}` : ''}`;
  }

  const propBlocks = resolvedProps.map((prop) => {
    activeModificationCount += prop.modifications.filter((m) => m.active).length;
    return compilePropSummary(prop);
  });

  const presetSnippets = project.moodboard.selectedPresets
    .map((pid) => CINEMATOGRAPHY_PRESETS.find((p) => p.id === pid)?.promptSnippet)
    .filter(Boolean)
    .join('; ');

  const renderModeDirective: Record<RenderMode, string> = {
    photorealistic:
      'RENDER STYLE: Photorealistic 35mm live-action cinema film still. Natural skin pores, authentic fabric weave, motivated cinema lighting, realistic optical depth of field. No UI text, borders, or speech bubbles.',
    sketch:
      'RENDER STYLE: Professional hand-drawn film director storyboard illustration in crisp black ink, graphite charcoal shading, and subtle warm amber tonal wash on cool dark slate paper. Include clean minimal directional arrows showing camera movement and character blocking trajectories.',
  };

  const promptParts = [
    renderModeDirective[shot.renderMode],
    `CAMERA & FRAMING: ${shot.shotSize}, ${shot.cameraAngle}, ${shot.lens} lens, camera movement: ${shot.cameraMovement}.`,
    `SCENE ACTION & BLOCKING: ${shot.actionDescription}. Movement & Staging: ${shot.blockingNotes}.`,
    characterBlocks.length > 0 ? `CHARACTERS & COSTUMES IN FRAME: ${characterBlocks.join(' | ')}.` : '',
    `LOCATION & ENVIRONMENT: ${locationBlock}.`,
    propBlocks.length > 0 ? `HERO PROPS IN FRAME: ${propBlocks.join(' | ')}.` : '',
    project.moodboard.styleDnaPrompt
      ? `MOODBOARD VISUAL DNA: ${project.moodboard.styleDnaPrompt}.`
      : '',
    presetSnippets ? `CINEMATOGRAPHY PRESETS: ${presetSnippets}.` : '',
    project.moodboard.colorGradingNotes
      ? `COLOR GRADING: ${project.moodboard.colorGradingNotes}.`
      : '',
    directorEditInstruction?.trim()
      ? `DIRECTOR REFINEMENT INSTRUCTION (HIGHEST PRIORITY): ${directorEditInstruction.trim()}.`
      : '',
  ].filter(Boolean);

  // Collect up to 4 multimodal reference images to pass alongside prompt
  const referenceImages: Array<{ label: string; url: string }> = [];
  if (project.moodboard.images.length > 0) {
    referenceImages.push({
      label: `Moodboard Style Reference (${project.moodboard.images[0].label})`,
      url: project.moodboard.images[0].dataUrl,
    });
  }
  for (const { character, costume } of resolvedCharacters) {
    if (character.locked && character.referenceImageUrl && referenceImages.length < 4) {
      referenceImages.push({
        label: `Character Reference: ${character.name}`,
        url: character.referenceImageUrl,
      });
    }
    if (costume?.locked && costume.referenceImageUrl && referenceImages.length < 4) {
      referenceImages.push({
        label: `Costume Reference: ${costume.name}`,
        url: costume.referenceImageUrl,
      });
    }
  }
  if (resolvedLocation?.locked && resolvedLocation.referenceImageUrl && referenceImages.length < 4) {
    referenceImages.push({
      label: `Location Reference: ${resolvedLocation.name}`,
      url: resolvedLocation.referenceImageUrl,
    });
  }
  for (const prop of resolvedProps) {
    if (prop.locked && prop.referenceImageUrl && referenceImages.length < 4) {
      referenceImages.push({
        label: `Prop Reference: ${prop.name}`,
        url: prop.referenceImageUrl,
      });
    }
  }

  return {
    prompt: promptParts.join('\n\n'),
    activeModificationCount,
    resolvedLocation,
    resolvedCharacters,
    resolvedProps,
    referenceImages,
  };
}
