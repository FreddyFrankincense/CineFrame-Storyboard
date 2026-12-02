import { StudioProject } from '../types/studio';

export const SAMPLE_SCRIPTS: Array<{
  id: string;
  title: string;
  genre: string;
  summary: string;
  script: string;
}> = [
  {
    id: 'meridian-glass',
    title: 'The Meridian Glass',
    genre: 'Atmospheric Sci-Fi Thriller',
    summary: 'Two researchers inside a storm-battered observatory uncover an impossible temporal artifact.',
    script: `TITLE: THE MERIDIAN GLASS
WRITTEN BY: CINEFRAME STUDIO SAMPLE

INT. HIGH-ALTITUDE OBSERVATORY DOME - NIGHT

Thunder rolls across the riveted steel dome. Rain lashes the towering industrial skylights.

DR. ELENA ROSTOVA (34) stands on the upper iron catwalk, rain dripping from her heavy navy trench coat. She stares up through the dome slit as lightning splits the clouds, momentarily illuminating the massive brass-and-iron refractor telescope.

Beneath her, warm amber tungsten desk lamps cast long shadows across star charts bolted to concrete walls.

Elena descends the metal stairs swiftly, clutching a leather satchel against her ribs.

INT. OBSERVATORY CONTROL CONSOLE - CONTINUOUS

MARCUS VANCE (52) leans over an analog oscilloscope, adjusting wire-rimmed brass spectacles as the green waveform spikes erratically.

Elena steps up beside him, breathing hard, and unbuckles her satchel. She lifts out the CELESTIAL BRASS ASTROLABE — its center retrofitted with a glowing amber vacuum tube humming softly.

ELENA
You said the 1873 calibration logs were forged. Look at the filament core, Marcus. It's answering the storm.

Marcus freezes. He lifts his hands cautiously, accepting the heavy brass astrolabe across the console desk. The warm amber glow reflects across his spectacles and weathered face.

MARCUS
(quietly)
Where did you pull this from?

ELENA
The sub-basement vault. Beneath the third meridian pier.

A sudden power surge dims the overhead fluorescents. Only the astrolabe's amber core and blue lightning through the skylights illuminate their faces as the astrolabe's outer rings begin rotating on their own.`,
  },
  {
    id: 'velvet-station',
    title: 'Last Train from Kowloon',
    genre: 'Neo-Noir Detective',
    summary: 'A rain-soaked midnight handoff on an empty elevated rail platform.',
    script: `TITLE: LAST TRAIN FROM KOWLOON

EXT. ELEVATED RAIL PLATFORM - NIGHT

Sodium-vapor streetlamps haze through heavy monsoon mist. Puddles ripple along cracked terrazzo tiles.

INSPECTOR LIN (41) leans against a rusted teal iron pillar, collar turned up, watching the empty tracks disappear into fog. He checks a cracked silver pocket watch.

Across the platform, SORA (29) steps out of the stairwell shadow carrying an aluminum film canister chained to her wrist.

SORA
You brought the transit papers?

LIN
Only if that reel hasn't been opened.

The distant headlight of an express freight train cuts through the rain, sweeping stark white beams across both of their faces as Lin crosses the yellow safety line toward her.`,
  },
  {
    id: 'glass-conservatory',
    title: 'Winter at Orangerie',
    genre: 'Period Chamber Drama',
    summary: 'A tense confrontation inside a frost-covered 1920s botanical conservatory.',
    script: `TITLE: WINTER AT ORANGERIE

INT. BOTANICAL CONSERVATORY - DAWN

Pale winter sunlight filters through frosted arched glass panes. Breath fogs in the frigid air among towering dark-green palms and marble busts.

CLARA VANE (28) walks slowly along the damp herringbone brick path, trailing gloved fingers over a silver pruning knife resting on a potting bench.

LORD HENDERSON (60) enters from the far iron doors, cane tapping sharply on brick.

HENDERSON
The estate trustees meet at noon, Clara. The deed must be signed before then.

Clara turns slowly toward him, lifting the sealed wax envelope from her coat pocket.

CLARA
Then they can read my father's second codicil first.`,
  },
];

export const INITIAL_PROJECT: StudioProject = {
  id: 'proj-meridian-glass',
  title: 'The Meridian Glass',
  logline:
    'During a violent alpine electrical storm, an astrophysicist and a veteran archivist discover a 19th-century brass astrolabe that responds to atmospheric anomalies.',
  genre: 'Atmospheric Sci-Fi Thriller',
  rawScript: SAMPLE_SCRIPTS[0].script,
  globalRenderMode: 'photorealistic',
  aspectRatio: '16:9',
  moodboard: {
    images: [
      {
        id: 'mb-1',
        label: 'Observatory Architecture & Storm Light',
        dataUrl: '/src/assets/images/loc_observatory_dome_1796247128578.jpg',
        notes: 'Cold slate-cyan rain skylights contrasted with tight pools of warm amber tungsten light.',
      },
      {
        id: 'mb-2',
        label: 'Brass Instrument Patina & Glow',
        dataUrl: '/src/assets/images/prop_brass_astrolabe_1796247129737.jpg',
        notes: 'Tactile oxidized bronze surfaces with warm vacuum-tube filament illumination.',
      },
    ],
    selectedPresets: ['anamorphic-35mm', 'deakins-naturalism', 'teal-amber-grade', 'wet-surface-reflections'],
    styleDnaPrompt:
      'High-contrast 35mm anamorphic nocturnal realism. Deep wet slate-blue architectural shadows pierced by localized 2700K amber practical tungsten lamps and storm lightning. Naturalistic skin texture, fine organic grain, grounded industrial textures.',
    colorGradingNotes: 'Crushed cool slate shadows (#0D1821), desaturated steel midtones, warm amber practical highlights (#F59E0B).',
    cameraStockNotes: 'Kodak Vision3 500T 5219 emulation · Panavision C-Series Anamorphic primes',
  },
  characters: [
    {
      id: 'char-elena',
      name: 'Dr. Elena Rostova',
      role: 'Lead Astrophysicist',
      scriptBaseline: 'Astrophysicist in her mid-30s, intensely focused, arriving from the storm.',
      attributes: {
        age: '34',
        height: '5\'9" (175 cm)',
        weight: '138 lbs (63 kg)',
        build: 'Lean, athletic posture',
        hairColor: 'Deep Auburn',
        hairstyle: 'Shoulder-length tousled waves, damp from rain',
        eyeColor: 'Hazel-green',
        skinTone: 'Fair with cool undertone',
        makeup: 'Minimal naturalistic; faintly smudged dark kohl eyeliner, tired under-eye shadows',
        distinguishingFeatures: 'Faint 1-inch pale diagonal scar just above the left eyebrow',
      },
      defaultCostumeId: 'costume-elena-trench',
      modifications: [
        {
          id: 'mod-elena-1',
          category: 'Hair & Weather',
          text: 'Fine rain droplets clinging to auburn hair strands and cheekbones',
          active: true,
          createdAt: '2026-12-02 10:14',
        },
        {
          id: 'mod-elena-2',
          category: 'Makeup',
          text: 'Keep lips natural and matte; slight sheen of cold mist on bridge of nose',
          active: true,
          createdAt: '2026-12-02 10:22',
        },
        {
          id: 'mod-elena-3',
          category: 'Distinguishing Mark',
          text: 'Keep the faint scar above left eyebrow visible in medium and close-up angles',
          active: true,
          createdAt: '2026-12-02 10:28',
        },
      ],
      referenceImageUrl: '/src/assets/images/char_elena_portrait_1796247129081.jpg',
      locked: true,
    },
    {
      id: 'char-marcus',
      name: 'Marcus Vance',
      role: 'Senior Observatory Archivist',
      scriptBaseline: 'Veteran archivist in his early 50s, meticulous and guarded.',
      attributes: {
        age: '52',
        height: '6\'0" (183 cm)',
        weight: '182 lbs (83 kg)',
        build: 'Broad-shouldered, slightly stooped from desk work',
        hairColor: 'Charcoal with silver temples',
        hairstyle: 'Short neat side-parted crop',
        eyeColor: 'Steel gray',
        skinTone: 'Weathered olive',
        makeup: 'No cosmetic makeup; natural crow\'s feet, subtle ink stain on right index knuckle',
        distinguishingFeatures: 'Trimmed salt-and-pepper beard and thin wire-rimmed antique brass spectacles',
      },
      defaultCostumeId: 'costume-marcus-tweed',
      modifications: [
        {
          id: 'mod-marcus-1',
          category: 'Eyewear',
          text: 'Brass wire-rimmed spectacles catch warm amber reflections from lamps and astrolabe',
          active: true,
          createdAt: '2026-12-02 10:30',
        },
        {
          id: 'mod-marcus-2',
          category: 'Grooming',
          text: 'Salt-and-pepper beard trimmed closely along jawline with silver streak at chin',
          active: true,
          createdAt: '2026-12-02 10:35',
        },
      ],
      referenceImageUrl: '/src/assets/images/char_marcus_portrait_1796247128625.jpg',
      locked: true,
    },
  ],
  locations: [
    {
      id: 'loc-observatory',
      name: 'High-Altitude Observatory Dome',
      intExt: 'INT.',
      timeOfDay: 'NIGHT — THUNDERSTORM',
      scriptBaseline: 'Cavernous steel dome housing an antique refractor telescope and analog control desks.',
      attributes: {
        architecturalStyle: '1930s Brutalist Industrial Scientific Dome',
        era: '1930s structure with 1970s analog instrumentation retrofits',
        primaryMaterials: 'Riveted oxidized dark steel plates, poured concrete piers, grated iron catwalks',
        colorPalette: 'Deep petrol slate, oxidized iron charcoal, warm brass highlights',
        lightingSources: 'Warm 2700K articulated tungsten desk lamps, dim amber gauge dials, cold 6500K storm lightning flashes through skylight',
        weatherAtmosphere: 'Heavy rain streaming down tall industrial skylight mullions, subtle cold mist near dome aperture',
        setDressing: 'Star charts pinned to metal boards, analog oscilloscopes, coiled heavy-duty power cables, brass caliper tools',
      },
      modifications: [
        {
          id: 'mod-loc-1',
          category: 'Lighting & Atmosphere',
          text: 'Add wet specular reflections along the steel catwalk grating and floor tiles',
          active: true,
          createdAt: '2026-12-02 10:40',
        },
        {
          id: 'mod-loc-2',
          category: 'Set Dressing',
          text: 'Keep modern LED screens completely absent — only CRT oscilloscopes and backlit analog meters',
          active: true,
          createdAt: '2026-12-02 10:42',
        },
      ],
      referenceImageUrl: '/src/assets/images/loc_observatory_dome_1796247128578.jpg',
      locked: true,
    },
  ],
  costumes: [
    {
      id: 'costume-elena-trench',
      name: 'Elena — Rain-Soaked Navy Field Trench',
      characterId: 'char-elena',
      scriptBaseline: 'Heavy dark navy trench coat worn in from the mountain storm.',
      attributes: {
        silhouette: 'Structured knee-length double-breasted military-cut trench with upturned high collar',
        primaryFabric: 'Heavyweight matte navy Melton wool with water-beaded shoulders',
        colorPalette: 'Midnight navy outer coat, charcoal ribbed merino knit underneath',
        conditionWear: 'Rain-darkened shoulders and lapels, worn leather strap scuffs across left shoulder',
        accessoriesFootwear: 'Dark brown oiled-leather messenger satchel, weathered lace-up field boots',
      },
      modifications: [
        {
          id: 'mod-cos-elena-1',
          category: 'Fabric & Weathering',
          text: 'Visible rain beading and damp darkening across the collar and upper shoulders',
          active: true,
          createdAt: '2026-12-02 10:45',
        },
        {
          id: 'mod-cos-elena-2',
          category: 'Hardware',
          text: 'Replace plastic buttons with dull tarnished horn and antique brass buckle clasps',
          active: true,
          createdAt: '2026-12-02 10:47',
        },
      ],
      referenceImageUrl: '/src/assets/images/char_elena_portrait_1796247129081.jpg',
      locked: true,
    },
    {
      id: 'costume-marcus-tweed',
      name: 'Marcus — Archivist Herringbone Tweed',
      characterId: 'char-marcus',
      scriptBaseline: 'Academic cold-weather layers suitable for an unheated observatory.',
      attributes: {
        silhouette: 'Relaxed tailored overcoat layered over chunky knit turtleneck',
        primaryFabric: 'Coarse charcoal herringbone Donegal tweed and heavy merino wool',
        colorPalette: 'Charcoal gray tweed over deep oxblood-burgundy turtleneck',
        conditionWear: 'Softly frayed cuffs, faint chalk dust on sleeves from archive handling',
        accessoriesFootwear: 'Vintage brass pocket chain, worn leather wristwatch with cracked crystal',
      },
      modifications: [
        {
          id: 'mod-cos-marcus-1',
          category: 'Color Balance',
          text: 'Keep burgundy turtleneck deep and muted so it harmonizes with warm tungsten shadows',
          active: true,
          createdAt: '2026-12-02 10:50',
        },
      ],
      referenceImageUrl: '/src/assets/images/char_marcus_portrait_1796247128625.jpg',
      locked: true,
    },
  ],
  props: [
    {
      id: 'prop-astrolabe',
      name: 'Celestial Brass Astrolabe Chronograph',
      category: 'Hero Mechanical Artifact',
      scriptBaseline: 'Antique 19th-century brass astrolabe retrofitted with a glowing amber vacuum tube core.',
      attributes: {
        dimensionsScale: '7.5 inches (19 cm) diameter, 2.2 inches thick — weighty two-handed palm size',
        materialFinish: 'Hand-engraved oxidized brass and bronze rings with knurled steel vernier pins',
        eraOrigin: '1873 London celestial instrument modified with early-20th-century glass thermionic tube',
        conditionPatina: 'Deep verdigris oxidation in engraved degree markings, polished thumb-wear on outer ring',
        actionState: 'Central glass vacuum tube glowing warm incandescent amber; concentric star rings slowly rotating',
      },
      modifications: [
        {
          id: 'mod-prop-1',
          category: 'Illumination',
          text: 'Warm filament glow casts distinct golden-amber light onto nearby hands and faces',
          active: true,
          createdAt: '2026-12-02 10:55',
        },
        {
          id: 'mod-prop-2',
          category: 'Engraving',
          text: 'Stamped "1873 A.G. LONDON" and fine stellar coordinate arcs along outer bevel',
          active: true,
          createdAt: '2026-12-02 10:58',
        },
      ],
      referenceImageUrl: '/src/assets/images/prop_brass_astrolabe_1796247129737.jpg',
      locked: true,
    },
  ],
  scenes: [
    {
      id: 'scene-1',
      sceneNumber: 1,
      slugline: 'INT. HIGH-ALTITUDE OBSERVATORY DOME - NIGHT',
      locationId: 'loc-observatory',
      synopsis: 'Elena enters the storm-swept observatory dome and gazes up at the lightning-lit telescope aperture before descending to the control console.',
      lightingNotes: 'Cool cyan storm lightning bursts from overhead skylight vs. warm tungsten amber control dials below.',
      shots: [
        {
          id: 'shot-1a',
          shotNumber: '1A',
          sceneId: 'scene-1',
          shotSize: 'Wide Shot',
          cameraAngle: 'Low Angle',
          cameraMovement: 'Slow Dolly In',
          lens: '24mm Anamorphic',
          locationId: 'loc-observatory',
          characterIds: ['char-elena'],
          costumeOverrides: { 'char-elena': 'costume-elena-trench' },
          propIds: [],
          actionDescription: 'Elena stands centered on the steel grating catwalk looking upward at the towering refractor telescope as lightning forks across the rain-lashed skylight behind her.',
          blockingNotes: 'Elena holds still on catwalk centerline; camera glides smoothly forward along railing toward her silhouette.',
          dialogue: '',
          speaker: '',
          durationSec: 4.5,
          renderMode: 'photorealistic',
          imageUrl: '/src/assets/images/shot_01_establishing_1796247128971.jpg',
          status: 'done',
        },
        {
          id: 'shot-1b',
          shotNumber: '1B',
          sceneId: 'scene-1',
          shotSize: 'Medium Two-Shot',
          cameraAngle: 'Eye Level',
          cameraMovement: 'Diagonal Tracking Left',
          lens: '35mm Anamorphic',
          locationId: 'loc-observatory',
          characterIds: ['char-elena', 'char-marcus'],
          costumeOverrides: {
            'char-elena': 'costume-elena-trench',
            'char-marcus': 'costume-marcus-tweed',
          },
          propIds: ['prop-astrolabe'],
          actionDescription: 'Beside the analog oscilloscope console, Elena steps forward and hands the glowing brass astrolabe across the desk to a stunned Marcus.',
          blockingNotes: 'Elena crosses frame-left to center extending the astrolabe; Marcus leans in from frame-right raising both hands to receive it.',
          dialogue: "You said the 1873 calibration logs were forged. Look at the filament core, Marcus. It's answering the storm.",
          speaker: 'ELENA',
          durationSec: 5.5,
          renderMode: 'sketch',
          imageUrl: '/src/assets/images/shot_02_sketch_two_shot_1796247128449.jpg',
          status: 'done',
        },
        {
          id: 'shot-1c',
          shotNumber: '1C',
          sceneId: 'scene-1',
          shotSize: 'Close-Up',
          cameraAngle: 'Slightly Low Angle',
          cameraMovement: 'Static Handheld',
          lens: '50mm Anamorphic',
          locationId: 'loc-observatory',
          characterIds: ['char-marcus'],
          costumeOverrides: { 'char-marcus': 'costume-marcus-tweed' },
          propIds: ['prop-astrolabe'],
          actionDescription: 'Tight close-up on Marcus holding the glowing astrolabe just below frame; warm amber filament light illuminates his wire-rimmed brass spectacles and salt-and-pepper beard.',
          blockingNotes: 'Marcus lowers his gaze to the rotating brass rings, then slowly raises his eyes to Elena off-camera left.',
          dialogue: 'Where did you pull this from?',
          speaker: 'MARCUS',
          durationSec: 3.5,
          renderMode: 'photorealistic',
          imageUrl: '/src/assets/images/char_marcus_portrait_1796247128625.jpg',
          status: 'done',
        },
        {
          id: 'shot-1d',
          shotNumber: '1D',
          sceneId: 'scene-1',
          shotSize: 'Extreme Close-Up',
          cameraAngle: 'High Angle Insert',
          cameraMovement: 'Slow Push In',
          lens: '85mm Macro',
          locationId: 'loc-observatory',
          characterIds: [],
          costumeOverrides: {},
          propIds: ['prop-astrolabe'],
          actionDescription: 'Insert shot of the antique celestial brass astrolabe resting on dark blueprint charts as its central vacuum tube pulses bright amber and outer engraved rings begin turning autonomously.',
          blockingNotes: 'Slow macro push-in toward the glowing glass filament core as lightning flashes reflect off the oxidized brass bevel.',
          dialogue: 'The sub-basement vault. Beneath the third meridian pier.',
          speaker: 'ELENA (O.S.)',
          durationSec: 4.0,
          renderMode: 'photorealistic',
          imageUrl: '/src/assets/images/prop_brass_astrolabe_1796247129737.jpg',
          status: 'done',
        },
      ],
    },
  ],
};
