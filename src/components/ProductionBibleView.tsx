import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Box,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Palette,
  Plus,
  Shirt,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  User,
} from 'lucide-react';
import {
  AspectRatio,
  BibleSubSection,
  CharacterAsset,
  CostumeAsset,
  LocationAsset,
  PropAsset,
  RenderMode,
  StudioProject,
} from '../types/studio';
import {
  CINEMATOGRAPHY_PRESETS,
  compileCharacterPrompt,
  compileCostumePrompt,
  compileLocationPrompt,
  compilePropPrompt,
} from '../utils/promptCompiler';
import { ModificationLedger } from './ModificationLedger';

interface ProductionBibleViewProps {
  project: StudioProject;
  activeSubSection: BibleSubSection;
  onChangeSubSection: (section: BibleSubSection) => void;
  onUpdateProject: (updater: (prev: StudioProject) => StudioProject) => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export const ProductionBibleView: React.FC<ProductionBibleViewProps> = ({
  project,
  activeSubSection,
  onChangeSubSection,
  onUpdateProject,
}) => {
  const [selectedCharId, setSelectedCharId] = useState<string>(project.characters[0]?.id || '');
  const [selectedLocId, setSelectedLocId] = useState<string>(project.locations[0]?.id || '');
  const [selectedCostumeId, setSelectedCostumeId] = useState<string>(project.costumes[0]?.id || '');
  const [selectedPropId, setSelectedPropId] = useState<string>(project.props[0]?.id || '');

  const [generatingAssetId, setGeneratingAssetId] = useState<string | null>(null);
  const [isAnalyzingMoodboard, setIsAnalyzingMoodboard] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const refUploadInputRef = useRef<HTMLInputElement>(null);
  const moodboardUploadRef = useRef<HTMLInputElement>(null);

  const activeChar =
    project.characters.find((c) => c.id === selectedCharId) || project.characters[0] || null;
  const activeLoc =
    project.locations.find((l) => l.id === selectedLocId) || project.locations[0] || null;
  const activeCostume =
    project.costumes.find((c) => c.id === selectedCostumeId) || project.costumes[0] || null;
  const activeProp =
    project.props.find((p) => p.id === selectedPropId) || project.props[0] || null;

  const generateReferenceImage = async (
    assetId: string,
    prompt: string,
    aspectRatio: '1:1' | '16:9' | '3:4',
    onSuccess: (imageUrl: string) => void
  ) => {
    setApiError(null);
    setGeneratingAssetId(assetId);
    try {
      const moodboardRefs = project.moodboard.images.slice(0, 2).map((img) => ({
        label: `Moodboard (${img.label})`,
        url: img.dataUrl,
      }));

      const res = await fetch('/api/asset/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          aspectRatio,
          referenceImages: moodboardRefs,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate reference sheet.');
      }
      onSuccess(data.imageUrl);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to generate reference image.');
    } finally {
      setGeneratingAssetId(null);
    }
  };

  const handleAnalyzeMoodboard = async () => {
    setApiError(null);
    setIsAnalyzingMoodboard(true);
    try {
      const presetLabels = project.moodboard.selectedPresets
        .map((id) => CINEMATOGRAPHY_PRESETS.find((p) => p.id === id)?.label)
        .filter((l): l is string => Boolean(l));

      const res = await fetch('/api/moodboard/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: project.moodboard.images,
          presetLabels,
          notes: project.moodboard.styleDnaPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze moodboard.');
      }
      onUpdateProject((prev) => ({
        ...prev,
        moodboard: {
          ...prev.moodboard,
          styleDnaPrompt: data.styleDnaPrompt || prev.moodboard.styleDnaPrompt,
          colorGradingNotes: data.colorGradingNotes || prev.moodboard.colorGradingNotes,
          cameraStockNotes: data.cameraStockNotes || prev.moodboard.cameraStockNotes,
        },
      }));
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to analyze moodboard images.');
    } finally {
      setIsAnalyzingMoodboard(false);
    }
  };

  // --- CRUD Creators ---
  const createCharacter = () => {
    const newChar: CharacterAsset = {
      id: `char-${Date.now()}`,
      name: 'New Character',
      role: 'Supporting',
      scriptBaseline: '',
      attributes: {
        age: '',
        height: '',
        weight: '',
        build: '',
        hairColor: '',
        hairstyle: '',
        eyeColor: '',
        skinTone: '',
        makeup: '',
        distinguishingFeatures: '',
      },
      modifications: [],
      locked: false,
    };
    onUpdateProject((prev) => ({ ...prev, characters: [...prev.characters, newChar] }));
    setSelectedCharId(newChar.id);
  };

  const createLocation = () => {
    const newLoc: LocationAsset = {
      id: `loc-${Date.now()}`,
      name: 'New Location',
      intExt: 'INT.',
      timeOfDay: 'NIGHT',
      scriptBaseline: '',
      attributes: {
        architecturalStyle: '',
        era: '',
        primaryMaterials: '',
        colorPalette: '',
        lightingSources: '',
        weatherAtmosphere: '',
        setDressing: '',
      },
      modifications: [],
      locked: false,
    };
    onUpdateProject((prev) => ({ ...prev, locations: [...prev.locations, newLoc] }));
    setSelectedLocId(newLoc.id);
  };

  const createCostume = () => {
    const newCos: CostumeAsset = {
      id: `costume-${Date.now()}`,
      name: 'New Wardrobe Look',
      characterId: project.characters[0]?.id,
      scriptBaseline: '',
      attributes: {
        silhouette: '',
        primaryFabric: '',
        colorPalette: '',
        conditionWear: '',
        accessoriesFootwear: '',
      },
      modifications: [],
      locked: false,
    };
    onUpdateProject((prev) => ({ ...prev, costumes: [...prev.costumes, newCos] }));
    setSelectedCostumeId(newCos.id);
  };

  const createProp = () => {
    const newProp: PropAsset = {
      id: `prop-${Date.now()}`,
      name: 'New Hero Prop',
      category: 'Key Object',
      scriptBaseline: '',
      attributes: {
        dimensionsScale: '',
        materialFinish: '',
        eraOrigin: '',
        conditionPatina: '',
        actionState: '',
      },
      modifications: [],
      locked: false,
    };
    onUpdateProject((prev) => ({ ...prev, props: [...prev.props, newProp] }));
    setSelectedPropId(newProp.id);
  };

  const handleUploadAssetReference = async (file: File) => {
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (activeSubSection === 'characters' && activeChar) {
        onUpdateProject((prev) => ({
          ...prev,
          characters: prev.characters.map((c) =>
            c.id === activeChar.id ? { ...c, referenceImageUrl: dataUrl, locked: true } : c
          ),
        }));
      } else if (activeSubSection === 'locations' && activeLoc) {
        onUpdateProject((prev) => ({
          ...prev,
          locations: prev.locations.map((l) =>
            l.id === activeLoc.id ? { ...l, referenceImageUrl: dataUrl, locked: true } : l
          ),
        }));
      } else if (activeSubSection === 'costumes' && activeCostume) {
        onUpdateProject((prev) => ({
          ...prev,
          costumes: prev.costumes.map((cs) =>
            cs.id === activeCostume.id ? { ...cs, referenceImageUrl: dataUrl, locked: true } : cs
          ),
        }));
      } else if (activeSubSection === 'props' && activeProp) {
        onUpdateProject((prev) => ({
          ...prev,
          props: prev.props.map((p) =>
            p.id === activeProp.id ? { ...p, referenceImageUrl: dataUrl, locked: true } : p
          ),
        }));
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to upload reference image.');
    }
  };

  const subTabs: Array<{
    id: BibleSubSection;
    label: string;
    count: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'characters',
      label: 'Characters',
      count: project.characters.length,
      icon: <User className="w-3.5 h-3.5" />,
    },
    {
      id: 'locations',
      label: 'Locations',
      count: project.locations.length,
      icon: <MapPin className="w-3.5 h-3.5" />,
    },
    {
      id: 'costumes',
      label: 'Costuming',
      count: project.costumes.length,
      icon: <Shirt className="w-3.5 h-3.5" />,
    },
    {
      id: 'props',
      label: 'Important Props',
      count: project.props.length,
      icon: <Box className="w-3.5 h-3.5" />,
    },
    {
      id: 'moodboard',
      label: 'Moodboard & Style DNA',
      count: project.moodboard.images.length,
      icon: <Palette className="w-3.5 h-3.5" />,
    },
  ];

  const inputClass =
    'w-full bg-[#090A0F] border border-[#252A3A] rounded-md px-3 py-2 text-xs text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-amber-500/70';

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 flex flex-col gap-6">
      <input
        ref={refUploadInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleUploadAssetReference(file);
          e.target.value = '';
        }}
      />

      {/* Section Header + Sub-navigation */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1F2330] pb-5">
        <div>
          <p className="text-xs font-mono text-amber-400 tracking-wide mb-1.5">
            STEP 02 · ART DEPARTMENT & CONTINUITY BIBLE
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-neutral-100">
            Production Design Bible & Moodboard
          </h1>
          <p className="text-sm text-neutral-400 mt-1.5 max-w-2xl">
            Fine-tune physical traits, architecture, wardrobe, hero props, and stackable modifications beyond what appears in the screenplay. Locked reference plates condition every linked storyboard shot.
          </p>
        </div>

        {/* Segmented Sub-Section Tabs */}
        <div className="flex items-center flex-wrap gap-1 p-1 rounded-lg bg-[#11131A] border border-[#1F2330] shrink-0">
          {subTabs.map((tab) => {
            const active = activeSubSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeSubSection(tab.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1D2130] text-amber-400'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span className="font-mono text-[11px] tabular-nums opacity-70">{tab.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {apiError && (
        <div className="flex items-start justify-between gap-3 p-4 rounded-lg border border-red-500/40 bg-red-950/30 text-sm text-red-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <p>{apiError}</p>
          </div>
          <button
            type="button"
            onClick={() => setApiError(null)}
            className="text-xs text-red-300 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ==================== CHARACTERS SUB-SECTION ==================== */}
      {activeSubSection === 'characters' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Entity List Rail */}
          <div className="lg:col-span-3 border border-[#1F2330] bg-[#11131A] rounded-lg p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-xs font-semibold text-neutral-300">Cast Roster</span>
              <button
                type="button"
                onClick={createCharacter}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {project.characters.map((char) => {
              const selected = activeChar?.id === char.id;
              const activeMods = char.modifications.filter((m) => m.active).length;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => setSelectedCharId(char.id)}
                  className={`w-full text-left p-2.5 rounded-md border transition-colors flex items-center gap-3 ${
                    selected
                      ? 'bg-[#1A1E2B] border-amber-500/50'
                      : 'bg-transparent border-transparent hover:bg-[#161922]'
                  }`}
                >
                  <div className="w-11 h-11 rounded-md overflow-hidden bg-[#090A0F] border border-[#232736] shrink-0 flex items-center justify-center">
                    {char.referenceImageUrl ? (
                      <img
                        src={char.referenceImageUrl}
                        alt={char.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="w-5 h-5 text-neutral-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-neutral-100 truncate">{char.name}</p>
                      {char.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-neutral-400 truncate mt-0.5">{char.role}</p>
                    <p className="text-[11px] font-mono text-neutral-500 tabular-nums mt-0.5">
                      {char.attributes.age ? `Age ${char.attributes.age}` : 'Age unset'} · {activeMods} mods
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Character Detail Editor */}
          {activeChar ? (
            <div className="lg:col-span-9 flex flex-col gap-6">
              {/* Top Profile & Reference Sheet Card */}
              <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                {/* Reference Portrait */}
                <div className="md:col-span-4 flex flex-col gap-3">
                  <div className="aspect-square rounded-md overflow-hidden bg-[#090A0F] border border-[#232736] relative flex items-center justify-center">
                    {activeChar.referenceImageUrl ? (
                      <img
                        src={activeChar.referenceImageUrl}
                        alt={`${activeChar.name} reference portrait`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <User className="w-10 h-10 text-neutral-700 mx-auto mb-2" />
                        <p className="text-xs text-neutral-500">No reference sheet yet</p>
                      </div>
                    )}
                    {generatingAssetId === activeChar.id && (
                      <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                        <span className="text-xs text-neutral-200">Rendering reference portrait...</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={generatingAssetId === activeChar.id}
                      onClick={() => {
                        const defaultCos = project.costumes.find(
                          (cs) => cs.id === activeChar.defaultCostumeId
                        );
                        const prompt = compileCharacterPrompt(
                          activeChar,
                          defaultCos,
                          project.moodboard.styleDnaPrompt
                        );
                        void generateReferenceImage(activeChar.id, prompt, '1:1', (url) => {
                          onUpdateProject((prev) => ({
                            ...prev,
                            characters: prev.characters.map((c) =>
                              c.id === activeChar.id
                                ? { ...c, referenceImageUrl: url, locked: true }
                                : c
                            ),
                          }));
                        });
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate Reference Portrait
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => refUploadInputRef.current?.click()}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#252A3A] bg-[#161922] text-xs text-neutral-200 hover:border-neutral-500 transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            characters: prev.characters.map((c) =>
                              c.id === activeChar.id ? { ...c, locked: !c.locked } : c
                            ),
                          }))
                        }
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border text-xs transition-colors ${
                          activeChar.locked
                            ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                            : 'border-[#252A3A] bg-[#161922] text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {activeChar.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                        {activeChar.locked ? 'Locked' : 'Unlocked'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Structured Physical & Aesthetic Attributes */}
                <div className="md:col-span-8 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3 border-b border-[#1F2330] pb-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] text-neutral-400">Character Name</span>
                        <input
                          type="text"
                          value={activeChar.name}
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              characters: prev.characters.map((c) =>
                                c.id === activeChar.id ? { ...c, name: e.target.value } : c
                              ),
                            }))
                          }
                          className={inputClass}
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] text-neutral-400">Role / Billing</span>
                        <input
                          type="text"
                          value={activeChar.role}
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              characters: prev.characters.map((c) =>
                                c.id === activeChar.id ? { ...c, role: e.target.value } : c
                              ),
                            }))
                          }
                          className={inputClass}
                        />
                      </label>
                    </div>

                    {project.characters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const remaining = project.characters.filter((c) => c.id !== activeChar.id);
                          onUpdateProject((prev) => ({ ...prev, characters: remaining }));
                          setSelectedCharId(remaining[0]?.id || '');
                        }}
                        aria-label="Delete character"
                        className="mt-5 p-2 text-neutral-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Granular Physical Attribute Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {(
                      [
                        ['age', 'Age', 'e.g. 34'],
                        ['height', 'Height', 'e.g. 5\'9" (175 cm)'],
                        ['weight', 'Weight', 'e.g. 138 lbs'],
                        ['build', 'Build / Posture', 'e.g. Lean, athletic'],
                        ['hairColor', 'Hair Color', 'e.g. Deep Auburn'],
                        ['eyeColor', 'Eye Color', 'e.g. Hazel-green'],
                        ['skinTone', 'Skin Tone', 'e.g. Fair, cool undertone'],
                      ] as const
                    ).map(([field, label, ph]) => (
                      <label key={field} className="flex flex-col gap-1">
                        <span className="text-[11px] text-neutral-400">{label}</span>
                        <input
                          type="text"
                          value={activeChar.attributes[field]}
                          placeholder={ph}
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              characters: prev.characters.map((c) =>
                                c.id === activeChar.id
                                  ? { ...c, attributes: { ...c.attributes, [field]: e.target.value } }
                                  : c
                              ),
                            }))
                          }
                          className={inputClass}
                        />
                      </label>
                    ))}

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">Default Costume</span>
                      <select
                        value={activeChar.defaultCostumeId || ''}
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            characters: prev.characters.map((c) =>
                              c.id === activeChar.id
                                ? { ...c, defaultCostumeId: e.target.value || undefined }
                                : c
                            ),
                          }))
                        }
                        className={inputClass}
                      >
                        <option value="">None assigned</option>
                        {project.costumes.map((cs) => (
                          <option key={cs.id} value={cs.id}>
                            {cs.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">Hairstyle & Texture</span>
                      <input
                        type="text"
                        value={activeChar.attributes.hairstyle}
                        placeholder="e.g. Shoulder-length tousled waves, damp from rain"
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            characters: prev.characters.map((c) =>
                              c.id === activeChar.id
                                ? {
                                    ...c,
                                    attributes: { ...c.attributes, hairstyle: e.target.value },
                                  }
                                : c
                            ),
                          }))
                        }
                        className={inputClass}
                      />
                    </label>

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">Makeup & Grooming</span>
                      <input
                        type="text"
                        value={activeChar.attributes.makeup}
                        placeholder="e.g. Natural matte skin, faintly smudged dark eyeliner"
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            characters: prev.characters.map((c) =>
                              c.id === activeChar.id
                                ? {
                                    ...c,
                                    attributes: { ...c.attributes, makeup: e.target.value },
                                  }
                                : c
                            ),
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-400">
                      Distinguishing Features (Scars, Eyewear, Tattoos, Mannerisms)
                    </span>
                    <input
                      type="text"
                      value={activeChar.attributes.distinguishingFeatures}
                      placeholder="e.g. Faint diagonal scar above left eyebrow; wire-rimmed spectacles"
                      onChange={(e) =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          characters: prev.characters.map((c) =>
                            c.id === activeChar.id
                              ? {
                                  ...c,
                                  attributes: {
                                    ...c.attributes,
                                    distinguishingFeatures: e.target.value,
                                  },
                                }
                              : c
                          ),
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                </div>
              </div>

              {/* Character Modifications Ledger */}
              <ModificationLedger
                title={`Applied Descriptions & Modifications — ${activeChar.name}`}
                subtitle="Toggle individual visual rules on or off without losing previous art-direction decisions."
                categories={[
                  'Hair & Makeup',
                  'Height & Build',
                  'Eyes & Skin',
                  'Distinguishing Mark',
                  'Weather & Continuity',
                  'Eyewear / Grooming',
                  'General',
                ]}
                placeholder="e.g. Add subtle rain droplets across cheekbones and slightly darker eye shadow for Act II..."
                modifications={activeChar.modifications}
                onChange={(updated) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    characters: prev.characters.map((c) =>
                      c.id === activeChar.id ? { ...c, modifications: updated } : c
                    ),
                  }))
                }
              />
            </div>
          ) : (
            <div className="lg:col-span-9 border border-[#1F2330] bg-[#11131A] rounded-lg p-12 text-center">
              <p className="text-sm text-neutral-400 mb-3">No characters in the bible yet.</p>
              <button
                type="button"
                onClick={createCharacter}
                className="px-4 py-2 rounded-md bg-amber-500 text-neutral-950 text-xs font-semibold"
              >
                Create First Character
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== LOCATIONS SUB-SECTION ==================== */}
      {activeSubSection === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 border border-[#1F2330] bg-[#11131A] rounded-lg p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-xs font-semibold text-neutral-300">Location Plates</span>
              <button
                type="button"
                onClick={createLocation}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {project.locations.map((loc) => {
              const selected = activeLoc?.id === loc.id;
              const activeMods = loc.modifications.filter((m) => m.active).length;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedLocId(loc.id)}
                  className={`w-full text-left p-2.5 rounded-md border transition-colors flex flex-col gap-2 ${
                    selected
                      ? 'bg-[#1A1E2B] border-amber-500/50'
                      : 'bg-transparent border-transparent hover:bg-[#161922]'
                  }`}
                >
                  <div className="aspect-video w-full rounded overflow-hidden bg-[#090A0F] border border-[#232736] flex items-center justify-center">
                    {loc.referenceImageUrl ? (
                      <img
                        src={loc.referenceImageUrl}
                        alt={loc.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <MapPin className="w-5 h-5 text-neutral-600" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-neutral-100 truncate">
                        {loc.intExt} {loc.name}
                      </p>
                      {loc.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] font-mono text-neutral-500 tabular-nums mt-0.5">
                      {loc.timeOfDay} · {activeMods} mods
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {activeLoc ? (
            <div className="lg:col-span-9 flex flex-col gap-6">
              <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex flex-col gap-5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  <div className="md:col-span-5 flex flex-col gap-3">
                    <div className="aspect-video rounded-md overflow-hidden bg-[#090A0F] border border-[#232736] relative flex items-center justify-center">
                      {activeLoc.referenceImageUrl ? (
                        <img
                          src={activeLoc.referenceImageUrl}
                          alt={`${activeLoc.name} location plate`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-4">
                          <MapPin className="w-8 h-8 text-neutral-700 mx-auto mb-1.5" />
                          <p className="text-xs text-neutral-500">No location concept plate yet</p>
                        </div>
                      )}
                      {generatingAssetId === activeLoc.id && (
                        <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2">
                          <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                          <span className="text-xs text-neutral-200">Rendering location plate...</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        disabled={generatingAssetId === activeLoc.id}
                        onClick={() => {
                          const prompt = compileLocationPrompt(
                            activeLoc,
                            project.moodboard.styleDnaPrompt
                          );
                          void generateReferenceImage(activeLoc.id, prompt, '16:9', (url) => {
                            onUpdateProject((prev) => ({
                              ...prev,
                              locations: prev.locations.map((l) =>
                                l.id === activeLoc.id
                                  ? { ...l, referenceImageUrl: url, locked: true }
                                  : l
                              ),
                            }));
                          });
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Generate Location Concept Plate
                      </button>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => refUploadInputRef.current?.click()}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#252A3A] bg-[#161922] text-xs text-neutral-200 hover:border-neutral-500"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          Upload Plate
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              locations: prev.locations.map((l) =>
                                l.id === activeLoc.id ? { ...l, locked: !l.locked } : l
                              ),
                            }))
                          }
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border text-xs ${
                            activeLoc.locked
                              ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                              : 'border-[#252A3A] bg-[#161922] text-neutral-400'
                          }`}
                        >
                          {activeLoc.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          {activeLoc.locked ? 'Locked' : 'Unlocked'}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-7 flex flex-col gap-3">
                    <div className="grid grid-cols-12 gap-3">
                      <label className="col-span-3 flex flex-col gap-1">
                        <span className="text-[11px] text-neutral-400">INT / EXT</span>
                        <select
                          value={activeLoc.intExt}
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              locations: prev.locations.map((l) =>
                                l.id === activeLoc.id
                                  ? { ...l, intExt: e.target.value as LocationAsset['intExt'] }
                                  : l
                              ),
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="INT.">INT.</option>
                          <option value="EXT.">EXT.</option>
                          <option value="INT./EXT.">INT./EXT.</option>
                        </select>
                      </label>
                      <label className="col-span-5 flex flex-col gap-1">
                        <span className="text-[11px] text-neutral-400">Location Name</span>
                        <input
                          type="text"
                          value={activeLoc.name}
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              locations: prev.locations.map((l) =>
                                l.id === activeLoc.id ? { ...l, name: e.target.value } : l
                              ),
                            }))
                          }
                          className={inputClass}
                        />
                      </label>
                      <label className="col-span-4 flex flex-col gap-1">
                        <span className="text-[11px] text-neutral-400">Time of Day</span>
                        <input
                          type="text"
                          value={activeLoc.timeOfDay}
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              locations: prev.locations.map((l) =>
                                l.id === activeLoc.id ? { ...l, timeOfDay: e.target.value } : l
                              ),
                            }))
                          }
                          className={inputClass}
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        [
                          ['architecturalStyle', 'Architectural Style', 'e.g. 1930s Brutalist Industrial'],
                          ['era', 'Historical Era', 'e.g. 1930s shell, 1970s analog instruments'],
                          ['primaryMaterials', 'Primary Materials & Surfaces', 'e.g. Riveted steel, raw concrete'],
                          ['colorPalette', 'Environment Palette', 'e.g. Petrol slate, oxidized iron, warm brass'],
                          ['lightingSources', 'Lighting & Practical Sources', 'e.g. 2700K desk lamps, storm skylight'],
                          ['weatherAtmosphere', 'Weather & Atmosphere', 'e.g. Rain-lashed glass, cold mist'],
                        ] as const
                      ).map(([field, label, ph]) => (
                        <label key={field} className="flex flex-col gap-1">
                          <span className="text-[11px] text-neutral-400">{label}</span>
                          <input
                            type="text"
                            value={activeLoc.attributes[field]}
                            placeholder={ph}
                            onChange={(e) =>
                              onUpdateProject((prev) => ({
                                ...prev,
                                locations: prev.locations.map((l) =>
                                  l.id === activeLoc.id
                                    ? {
                                        ...l,
                                        attributes: { ...l.attributes, [field]: e.target.value },
                                      }
                                    : l
                                ),
                              }))
                            }
                            className={inputClass}
                          />
                        </label>
                      ))}
                    </div>

                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">Set Dressing & Architectural Detail</span>
                      <input
                        type="text"
                        value={activeLoc.attributes.setDressing}
                        placeholder="e.g. Pinned star charts, analog oscilloscopes, coiled cables..."
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            locations: prev.locations.map((l) =>
                              l.id === activeLoc.id
                                ? {
                                    ...l,
                                    attributes: { ...l.attributes, setDressing: e.target.value },
                                  }
                                : l
                            ),
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <ModificationLedger
                title={`Applied Descriptions & Modifications — ${activeLoc.name}`}
                categories={[
                  'Lighting & Atmosphere',
                  'Architecture',
                  'Materials & Wear',
                  'Set Dressing',
                  'Weather',
                  'General',
                ]}
                placeholder="e.g. Keep modern LED monitors completely absent; increase wet floor reflections..."
                modifications={activeLoc.modifications}
                onChange={(updated) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    locations: prev.locations.map((l) =>
                      l.id === activeLoc.id ? { ...l, modifications: updated } : l
                    ),
                  }))
                }
              />
            </div>
          ) : null}
        </div>
      )}

      {/* ==================== COSTUMING SUB-SECTION ==================== */}
      {activeSubSection === 'costumes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 border border-[#1F2330] bg-[#11131A] rounded-lg p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-xs font-semibold text-neutral-300">Wardrobe Looks</span>
              <button
                type="button"
                onClick={createCostume}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {project.costumes.map((cos) => {
              const selected = activeCostume?.id === cos.id;
              const owner = project.characters.find((c) => c.id === cos.characterId);
              const activeMods = cos.modifications.filter((m) => m.active).length;
              return (
                <button
                  key={cos.id}
                  type="button"
                  onClick={() => setSelectedCostumeId(cos.id)}
                  className={`w-full text-left p-2.5 rounded-md border transition-colors flex items-center gap-3 ${
                    selected
                      ? 'bg-[#1A1E2B] border-amber-500/50'
                      : 'bg-transparent border-transparent hover:bg-[#161922]'
                  }`}
                >
                  <div className="w-11 h-11 rounded-md overflow-hidden bg-[#090A0F] border border-[#232736] shrink-0 flex items-center justify-center">
                    {cos.referenceImageUrl ? (
                      <img
                        src={cos.referenceImageUrl}
                        alt={cos.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Shirt className="w-5 h-5 text-neutral-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-neutral-100 truncate">{cos.name}</p>
                      {cos.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-neutral-400 truncate mt-0.5">
                      {owner ? owner.name : 'Unassigned'} · {activeMods} mods
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {activeCostume ? (
            <div className="lg:col-span-9 flex flex-col gap-6">
              <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-4 flex flex-col gap-3">
                  <div className="aspect-square rounded-md overflow-hidden bg-[#090A0F] border border-[#232736] relative flex items-center justify-center">
                    {activeCostume.referenceImageUrl ? (
                      <img
                        src={activeCostume.referenceImageUrl}
                        alt={`${activeCostume.name} reference`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <Shirt className="w-10 h-10 text-neutral-700 mx-auto mb-2" />
                        <p className="text-xs text-neutral-500">No costume plate yet</p>
                      </div>
                    )}
                    {generatingAssetId === activeCostume.id && (
                      <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                        <span className="text-xs text-neutral-200">Rendering wardrobe plate...</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={generatingAssetId === activeCostume.id}
                    onClick={() => {
                      const owner = project.characters.find((c) => c.id === activeCostume.characterId);
                      const prompt = compileCostumePrompt(
                        activeCostume,
                        owner?.name,
                        project.moodboard.styleDnaPrompt
                      );
                      void generateReferenceImage(activeCostume.id, prompt, '1:1', (url) => {
                        onUpdateProject((prev) => ({
                          ...prev,
                          costumes: prev.costumes.map((cs) =>
                            cs.id === activeCostume.id
                              ? { ...cs, referenceImageUrl: url, locked: true }
                              : cs
                          ),
                        }));
                      });
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-40"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate Wardrobe Sheet
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => refUploadInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#252A3A] bg-[#161922] text-xs text-neutral-200 hover:border-neutral-500"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          costumes: prev.costumes.map((cs) =>
                            cs.id === activeCostume.id ? { ...cs, locked: !cs.locked } : cs
                          ),
                        }))
                      }
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border text-xs ${
                        activeCostume.locked
                          ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                          : 'border-[#252A3A] bg-[#161922] text-neutral-400'
                      }`}
                    >
                      {activeCostume.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      {activeCostume.locked ? 'Locked' : 'Unlocked'}
                    </button>
                  </div>
                </div>

                <div className="md:col-span-8 flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">Costume / Look Name</span>
                      <input
                        type="text"
                        value={activeCostume.name}
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            costumes: prev.costumes.map((cs) =>
                              cs.id === activeCostume.id ? { ...cs, name: e.target.value } : cs
                            ),
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">Primary Character</span>
                      <select
                        value={activeCostume.characterId || ''}
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            costumes: prev.costumes.map((cs) =>
                              cs.id === activeCostume.id
                                ? { ...cs, characterId: e.target.value || undefined }
                                : cs
                            ),
                          }))
                        }
                        className={inputClass}
                      >
                        <option value="">Unassigned / Shared</option>
                        {project.characters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {(
                    [
                      ['silhouette', 'Garment Silhouette & Cut', 'e.g. Knee-length double-breasted trench with high collar'],
                      ['primaryFabric', 'Primary Fabric & Texture', 'e.g. Heavyweight matte navy Melton wool'],
                      ['colorPalette', 'Color Palette', 'e.g. Midnight navy outer, charcoal ribbed knit inner'],
                      ['conditionWear', 'Condition, Weathering & Distressing', 'e.g. Rain-darkened shoulders, frayed cuffs'],
                      ['accessoriesFootwear', 'Accessories & Footwear', 'e.g. Oiled-leather satchel, lace-up field boots'],
                    ] as const
                  ).map(([field, label, ph]) => (
                    <label key={field} className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">{label}</span>
                      <input
                        type="text"
                        value={activeCostume.attributes[field]}
                        placeholder={ph}
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            costumes: prev.costumes.map((cs) =>
                              cs.id === activeCostume.id
                                ? {
                                    ...cs,
                                    attributes: { ...cs.attributes, [field]: e.target.value },
                                  }
                                : cs
                            ),
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <ModificationLedger
                title={`Applied Descriptions & Modifications — ${activeCostume.name}`}
                categories={[
                  'Fabric & Weathering',
                  'Hardware & Buttons',
                  'Color Balance',
                  'Fit & Drape',
                  'Accessories',
                  'General',
                ]}
                placeholder="e.g. Replace plastic buttons with tarnished antique brass clasps..."
                modifications={activeCostume.modifications}
                onChange={(updated) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    costumes: prev.costumes.map((cs) =>
                      cs.id === activeCostume.id ? { ...cs, modifications: updated } : cs
                    ),
                  }))
                }
              />
            </div>
          ) : null}
        </div>
      )}

      {/* ==================== IMPORTANT PROPS SUB-SECTION ==================== */}
      {activeSubSection === 'props' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 border border-[#1F2330] bg-[#11131A] rounded-lg p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between px-2 py-1.5">
              <span className="text-xs font-semibold text-neutral-300">Hero Props</span>
              <button
                type="button"
                onClick={createProp}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            {project.props.map((prop) => {
              const selected = activeProp?.id === prop.id;
              const activeMods = prop.modifications.filter((m) => m.active).length;
              return (
                <button
                  key={prop.id}
                  type="button"
                  onClick={() => setSelectedPropId(prop.id)}
                  className={`w-full text-left p-2.5 rounded-md border transition-colors flex items-center gap-3 ${
                    selected
                      ? 'bg-[#1A1E2B] border-amber-500/50'
                      : 'bg-transparent border-transparent hover:bg-[#161922]'
                  }`}
                >
                  <div className="w-11 h-11 rounded-md overflow-hidden bg-[#090A0F] border border-[#232736] shrink-0 flex items-center justify-center">
                    {prop.referenceImageUrl ? (
                      <img
                        src={prop.referenceImageUrl}
                        alt={prop.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Box className="w-5 h-5 text-neutral-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-neutral-100 truncate">{prop.name}</p>
                      {prop.locked && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-neutral-400 truncate mt-0.5">
                      {prop.category} · {activeMods} mods
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {activeProp ? (
            <div className="lg:col-span-9 flex flex-col gap-6">
              <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-4 flex flex-col gap-3">
                  <div className="aspect-square rounded-md overflow-hidden bg-[#090A0F] border border-[#232736] relative flex items-center justify-center">
                    {activeProp.referenceImageUrl ? (
                      <img
                        src={activeProp.referenceImageUrl}
                        alt={`${activeProp.name} reference`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-4">
                        <Box className="w-10 h-10 text-neutral-700 mx-auto mb-2" />
                        <p className="text-xs text-neutral-500">No prop reference plate yet</p>
                      </div>
                    )}
                    {generatingAssetId === activeProp.id && (
                      <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                        <span className="text-xs text-neutral-200">Rendering hero prop plate...</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={generatingAssetId === activeProp.id}
                    onClick={() => {
                      const prompt = compilePropPrompt(
                        activeProp,
                        project.moodboard.styleDnaPrompt
                      );
                      void generateReferenceImage(activeProp.id, prompt, '1:1', (url) => {
                        onUpdateProject((prev) => ({
                          ...prev,
                          props: prev.props.map((p) =>
                            p.id === activeProp.id
                              ? { ...p, referenceImageUrl: url, locked: true }
                              : p
                          ),
                        }));
                      });
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-40"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate Hero Prop Sheet
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => refUploadInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-[#252A3A] bg-[#161922] text-xs text-neutral-200 hover:border-neutral-500"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({
                          ...prev,
                          props: prev.props.map((p) =>
                            p.id === activeProp.id ? { ...p, locked: !p.locked } : p
                          ),
                        }))
                      }
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border text-xs ${
                        activeProp.locked
                          ? 'border-amber-500/50 bg-amber-500/10 text-amber-300'
                          : 'border-[#252A3A] bg-[#161922] text-neutral-400'
                      }`}
                    >
                      {activeProp.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      {activeProp.locked ? 'Locked' : 'Unlocked'}
                    </button>
                  </div>
                </div>

                <div className="md:col-span-8 flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">Prop Name</span>
                      <input
                        type="text"
                        value={activeProp.name}
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            props: prev.props.map((p) =>
                              p.id === activeProp.id ? { ...p, name: e.target.value } : p
                            ),
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">Category</span>
                      <input
                        type="text"
                        value={activeProp.category}
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            props: prev.props.map((p) =>
                              p.id === activeProp.id ? { ...p, category: e.target.value } : p
                            ),
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                  </div>

                  {(
                    [
                      ['dimensionsScale', 'Dimensions & Scale', 'e.g. 7.5 inches diameter, weighty two-handed size'],
                      ['materialFinish', 'Material & Surface Finish', 'e.g. Hand-engraved oxidized brass and bronze'],
                      ['eraOrigin', 'Era & Provenance', 'e.g. 1873 London scientific instrument'],
                      ['conditionPatina', 'Condition & Patina', 'e.g. Verdigris in engravings, polished thumb-wear'],
                      ['actionState', 'Visual / Mechanical State', 'e.g. Central amber vacuum tube glowing warmly'],
                    ] as const
                  ).map(([field, label, ph]) => (
                    <label key={field} className="flex flex-col gap-1">
                      <span className="text-[11px] text-neutral-400">{label}</span>
                      <input
                        type="text"
                        value={activeProp.attributes[field]}
                        placeholder={ph}
                        onChange={(e) =>
                          onUpdateProject((prev) => ({
                            ...prev,
                            props: prev.props.map((p) =>
                              p.id === activeProp.id
                                ? {
                                    ...p,
                                    attributes: { ...p.attributes, [field]: e.target.value },
                                  }
                                : p
                            ),
                          }))
                        }
                        className={inputClass}
                      />
                    </label>
                  ))}
                </div>
              </div>

              <ModificationLedger
                title={`Applied Descriptions & Modifications — ${activeProp.name}`}
                categories={[
                  'Illumination',
                  'Engraving & Marking',
                  'Material & Patina',
                  'Scale & Ergonomics',
                  'Damage / Wear',
                  'General',
                ]}
                placeholder="e.g. Add warm amber filament glow illuminating nearby fingers..."
                modifications={activeProp.modifications}
                onChange={(updated) =>
                  onUpdateProject((prev) => ({
                    ...prev,
                    props: prev.props.map((p) =>
                      p.id === activeProp.id ? { ...p, modifications: updated } : p
                    ),
                  }))
                }
              />
            </div>
          ) : null}
        </div>
      )}

      {/* ==================== MOODBOARD & STYLE DNA SUB-SECTION ==================== */}
      {activeSubSection === 'moodboard' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 Columns: Uploaded Moodboard Images + Presets */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-neutral-100">
                    Moodboard Reference Images
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Upload up to 4 reference photographs, paintings, or film stills to guide lighting, color grade, and texture.
                  </p>
                </div>

                <input
                  ref={moodboardUploadRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={async (e) => {
                    const files = Array.from(e.target.files ?? []).slice(
                      0,
                      Math.max(0, 4 - project.moodboard.images.length)
                    );
                    const newImgs = await Promise.all(
                      files.map(async (f) => ({
                        id: `mb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                        label: f.name.replace(/\.[^.]+$/, ''),
                        dataUrl: await readFileAsDataUrl(f),
                        notes: 'Uploaded visual reference',
                      }))
                    );
                    if (newImgs.length > 0) {
                      onUpdateProject((prev) => ({
                        ...prev,
                        moodboard: {
                          ...prev.moodboard,
                          images: [...prev.moodboard.images, ...newImgs].slice(0, 4),
                        },
                      }));
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={project.moodboard.images.length >= 4}
                  onClick={() => moodboardUploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#2A2F42] bg-[#161922] text-xs font-medium text-neutral-200 hover:border-amber-500/60 disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Add Reference ({project.moodboard.images.length}/4)
                </button>
              </div>

              {project.moodboard.images.length === 0 ? (
                <div className="py-10 border border-dashed border-[#252A3A] rounded-lg text-center">
                  <ImageIcon className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
                  <p className="text-xs text-neutral-400">
                    Upload moodboard reference photos to condition storyboard color grading and atmosphere.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {project.moodboard.images.map((img) => (
                    <div
                      key={img.id}
                      className="rounded-md border border-[#1F2330] bg-[#0D0F15] overflow-hidden flex flex-col"
                    >
                      <div className="aspect-video bg-[#090A0F] relative">
                        <img
                          src={img.dataUrl}
                          alt={img.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              moodboard: {
                                ...prev.moodboard,
                                images: prev.moodboard.images.filter((i) => i.id !== img.id),
                              },
                            }))
                          }
                          aria-label="Remove moodboard image"
                          className="absolute top-2 right-2 p-1.5 rounded bg-black/75 text-neutral-300 hover:text-red-400 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="p-3 flex flex-col gap-1.5">
                        <input
                          type="text"
                          value={img.label}
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              moodboard: {
                                ...prev.moodboard,
                                images: prev.moodboard.images.map((i) =>
                                  i.id === img.id ? { ...i, label: e.target.value } : i
                                ),
                              },
                            }))
                          }
                          className="bg-transparent text-xs font-medium text-neutral-100 focus:outline-none border-b border-transparent focus:border-amber-500/50 pb-0.5"
                        />
                        <input
                          type="text"
                          value={img.notes}
                          placeholder="What to borrow from this reference..."
                          onChange={(e) =>
                            onUpdateProject((prev) => ({
                              ...prev,
                              moodboard: {
                                ...prev.moodboard,
                                images: prev.moodboard.images.map((i) =>
                                  i.id === img.id ? { ...i, notes: e.target.value } : i
                                ),
                              },
                            }))
                          }
                          className="bg-transparent text-[11px] text-neutral-400 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cinematography & Lighting Presets */}
            <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex flex-col gap-4">
              <div>
                <h3 className="font-display text-base font-semibold text-neutral-100">
                  Cinematography & Lighting Presets
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Toggle lookbook directives layered onto your uploaded moodboard imagery.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CINEMATOGRAPHY_PRESETS.map((preset) => {
                  const selected = project.moodboard.selectedPresets.includes(preset.id);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => {
                          const exists = prev.moodboard.selectedPresets.includes(preset.id);
                          return {
                            ...prev,
                            moodboard: {
                              ...prev.moodboard,
                              selectedPresets: exists
                                ? prev.moodboard.selectedPresets.filter((p) => p !== preset.id)
                                : [...prev.moodboard.selectedPresets, preset.id],
                            },
                          };
                        })
                      }
                      className={`text-left p-3 rounded-md border transition-colors ${
                        selected
                          ? 'border-amber-500/60 bg-amber-500/10'
                          : 'border-[#1F2330] bg-[#0D0F15] hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-medium ${
                            selected ? 'text-amber-300' : 'text-neutral-200'
                          }`}
                        >
                          {preset.label}
                        </span>
                        <span className="text-[11px] font-mono text-neutral-500">
                          {preset.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-1 line-clamp-2">
                        {preset.promptSnippet}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right 5 Columns: Synthesized Style DNA & Global Format Controls */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-base font-semibold text-neutral-100">
                  Synthesized Visual Style DNA
                </h3>
                <button
                  type="button"
                  onClick={() => void handleAnalyzeMoodboard()}
                  disabled={isAnalyzingMoodboard}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 text-neutral-950 text-xs font-semibold hover:bg-amber-400 disabled:opacity-40 whitespace-nowrap"
                >
                  {isAnalyzingMoodboard ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Analyze Moodboard
                </button>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] text-neutral-400">Master Style DNA Prompt</span>
                <textarea
                  rows={5}
                  value={project.moodboard.styleDnaPrompt}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      moodboard: { ...prev.moodboard, styleDnaPrompt: e.target.value },
                    }))
                  }
                  className={`${inputClass} leading-relaxed resize-y`}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] text-neutral-400">Color Grading Direction</span>
                <input
                  type="text"
                  value={project.moodboard.colorGradingNotes}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      moodboard: { ...prev.moodboard, colorGradingNotes: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[11px] text-neutral-400">Camera & Film Stock Emulation</span>
                <input
                  type="text"
                  value={project.moodboard.cameraStockNotes}
                  onChange={(e) =>
                    onUpdateProject((prev) => ({
                      ...prev,
                      moodboard: { ...prev.moodboard, cameraStockNotes: e.target.value },
                    }))
                  }
                  className={inputClass}
                />
              </label>
            </div>

            {/* Global Output Defaults */}
            <div className="border border-[#1F2330] bg-[#11131A] rounded-lg p-5 flex flex-col gap-4">
              <h3 className="font-display text-base font-semibold text-neutral-100">
                Global Storyboard Output Defaults
              </h3>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] text-neutral-400">Default Render Mode</span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['photorealistic', 'Photorealistic Film Stills'],
                      ['sketch', 'Illustrated Storyboard Sketches'],
                    ] as Array<[RenderMode, string]>
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({ ...prev, globalRenderMode: mode }))
                      }
                      className={`px-3 py-2.5 rounded-md border text-xs font-medium transition-colors ${
                        project.globalRenderMode === mode
                          ? 'border-amber-500/60 bg-amber-500/10 text-amber-300'
                          : 'border-[#252A3A] bg-[#0D0F15] text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <span className="text-[11px] text-neutral-400">Frame Aspect Ratio</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['16:9', '4:3', '1:1'] as AspectRatio[]).map((ratio) => (
                    <button
                      key={ratio}
                      type="button"
                      onClick={() =>
                        onUpdateProject((prev) => ({ ...prev, aspectRatio: ratio }))
                      }
                      className={`px-3 py-2 rounded-md border font-mono text-xs tabular-nums transition-colors ${
                        project.aspectRatio === ratio
                          ? 'border-amber-500/60 bg-amber-500/10 text-amber-300'
                          : 'border-[#252A3A] bg-[#0D0F15] text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {ratio}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
