export type RenderMode = 'photorealistic' | 'sketch';
export type AspectRatio = '16:9' | '4:3' | '1:1';
export type WorkspaceTab = 'script' | 'bible' | 'storyboard' | 'animatic' | 'pitch';
export type BibleSubSection = 'characters' | 'locations' | 'costumes' | 'props' | 'moodboard';

export interface ModificationEntry {
  id: string;
  category: string;
  text: string;
  active: boolean;
  createdAt: string;
}

export interface CharacterAttributes {
  age: string;
  height: string;
  weight: string;
  build: string;
  hairColor: string;
  hairstyle: string;
  eyeColor: string;
  skinTone: string;
  makeup: string;
  distinguishingFeatures: string;
}

export interface CharacterAsset {
  id: string;
  name: string;
  role: string;
  scriptBaseline: string;
  attributes: CharacterAttributes;
  defaultCostumeId?: string;
  modifications: ModificationEntry[];
  referenceImageUrl?: string;
  locked: boolean;
}

export interface LocationAttributes {
  architecturalStyle: string;
  era: string;
  primaryMaterials: string;
  colorPalette: string;
  lightingSources: string;
  weatherAtmosphere: string;
  setDressing: string;
}

export interface LocationAsset {
  id: string;
  name: string;
  intExt: 'INT.' | 'EXT.' | 'INT./EXT.';
  timeOfDay: string;
  scriptBaseline: string;
  attributes: LocationAttributes;
  modifications: ModificationEntry[];
  referenceImageUrl?: string;
  locked: boolean;
}

export interface CostumeAttributes {
  silhouette: string;
  primaryFabric: string;
  colorPalette: string;
  conditionWear: string;
  accessoriesFootwear: string;
}

export interface CostumeAsset {
  id: string;
  name: string;
  characterId?: string;
  scriptBaseline: string;
  attributes: CostumeAttributes;
  modifications: ModificationEntry[];
  referenceImageUrl?: string;
  locked: boolean;
}

export interface PropAttributes {
  dimensionsScale: string;
  materialFinish: string;
  eraOrigin: string;
  conditionPatina: string;
  actionState: string;
}

export interface PropAsset {
  id: string;
  name: string;
  category: string;
  scriptBaseline: string;
  attributes: PropAttributes;
  modifications: ModificationEntry[];
  referenceImageUrl?: string;
  locked: boolean;
}

export interface MoodboardImage {
  id: string;
  label: string;
  dataUrl: string;
  notes: string;
}

export interface MoodboardConfig {
  images: MoodboardImage[];
  selectedPresets: string[];
  styleDnaPrompt: string;
  colorGradingNotes: string;
  cameraStockNotes: string;
}

export interface Shot {
  id: string;
  shotNumber: string;
  sceneId: string;
  shotSize: string;
  cameraAngle: string;
  cameraMovement: string;
  lens: string;
  locationId?: string;
  characterIds: string[];
  costumeOverrides: Record<string, string>;
  propIds: string[];
  actionDescription: string;
  blockingNotes: string;
  dialogue: string;
  speaker: string;
  durationSec: number;
  renderMode: RenderMode;
  imageUrl?: string;
  status: 'idle' | 'generating' | 'done' | 'error';
  errorMessage?: string;
}

export interface Scene {
  id: string;
  sceneNumber: number;
  slugline: string;
  locationId?: string;
  synopsis: string;
  lightingNotes: string;
  shots: Shot[];
}

export interface StudioProject {
  id: string;
  title: string;
  logline: string;
  genre: string;
  rawScript: string;
  globalRenderMode: RenderMode;
  aspectRatio: AspectRatio;
  moodboard: MoodboardConfig;
  characters: CharacterAsset[];
  locations: LocationAsset[];
  costumes: CostumeAsset[];
  props: PropAsset[];
  scenes: Scene[];
}
