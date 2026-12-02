import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '35mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please attach a Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message:
        'Gemini API access was denied. Please verify your API key in Settings > Secrets and try again.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Gemini API quota reached for this model. If using a free tier key, image generation or burst requests may require a billing-enabled API key in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: `Requested Gemini model was not found: ${raw}`,
    };
  }
  return {
    status: 500,
    message: raw || 'An unexpected server error occurred while calling the Gemini API.',
  };
}

interface InlineImagePart {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

function resolveImageToInlinePart(imageUrlOrDataUrl: string): InlineImagePart | null {
  if (!imageUrlOrDataUrl || typeof imageUrlOrDataUrl !== 'string') return null;

  // Handle data URLs (e.g., uploaded moodboard/reference images or previously generated frames)
  const dataUrlMatch = imageUrlOrDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (dataUrlMatch) {
    return {
      inlineData: {
        mimeType: dataUrlMatch[1],
        data: dataUrlMatch[2],
      },
    };
  }

  // Handle local generated assets safely within src/assets/images or dist/src/assets/images
  if (imageUrlOrDataUrl.startsWith('/src/assets/images/')) {
    const allowedRoots = [
      path.resolve(process.cwd(), 'src/assets/images'),
      path.resolve(process.cwd(), 'dist/src/assets/images'),
    ];
    const filename = path.basename(imageUrlOrDataUrl);
    for (const root of allowedRoots) {
      const candidate = path.resolve(root, filename);
      if (candidate.startsWith(root + path.sep) && fs.existsSync(candidate)) {
        const ext = path.extname(candidate).toLowerCase();
        const mimeType =
          ext === '.png'
            ? 'image/png'
            : ext === '.webp'
            ? 'image/webp'
            : 'image/jpeg';
        const data = fs.readFileSync(candidate).toString('base64');
        return {
          inlineData: {
            mimeType,
            data,
          },
        };
      }
    }
  }

  return null;
}

// 1. Extract screenplay text from an uploaded PDF via Gemini multimodal input
app.post('/api/script/extract-pdf', async (req: Request, res: Response) => {
  try {
    const { base64Pdf, filename } = req.body as { base64Pdf?: string; filename?: string };
    if (!base64Pdf) {
      res.status(400).json({ error: 'Missing PDF payload.' });
      return;
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Pdf,
            },
          },
          {
            text: `Extract the full screenplay text from this PDF file (${filename || 'screenplay.pdf'}). Preserve standard screenplay formatting including scene headings (INT./EXT.), action lines, character cues, parentheticals, and dialogue cleanly as plain text without markdown code fences.`,
          },
        ],
      },
    });

    const extractedText = (response.text ?? '').trim();
    if (!extractedText) {
      res.status(422).json({ error: 'Could not extract readable text from the uploaded PDF.' });
      return;
    }

    res.json({ text: extractedText });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 2. Analyze screenplay and generate structured Scenes, Shots, Characters, Locations, Costumes & Props
app.post('/api/script/analyze', async (req: Request, res: Response) => {
  try {
    const { rawScript, renderMode } = req.body as {
      rawScript?: string;
      renderMode?: 'photorealistic' | 'sketch';
    };

    if (!rawScript || rawScript.trim().length < 20) {
      res.status(400).json({ error: 'Please provide screenplay text of at least 20 characters.' });
      return;
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze the following screenplay and produce a complete, production-ready pre-visualization breakdown.

Instructions:
1. Extract every recurring or featured CHARACTER with rich baseline physical attributes inferred cleanly from the script (and cinematic defaults where unspecified so the production designer has a complete starting point: age, height, weight, build, hairColor, hairstyle, eyeColor, skinTone, makeup, distinguishingFeatures).
2. Extract every distinct LOCATION with architectural style, era, primary materials, color palette, lighting sources, weather/atmosphere, and set dressing.
3. Extract distinct COSTUMES / WARDROBE outfits linked to specific characters (silhouette, primary fabric, color palette, condition/wear, accessories/footwear).
4. Extract IMPORTANT PROPS (hero objects handled or emphasized in the script) with dimensions/scale, material/finish, era/origin, condition/patina, and action state.
5. Break the screenplay into SCENES and granular visual SHOTS (aim for 3 to 6 distinct cinematic shots per scene, max 12 shots total for pacing). Every shot must specify shotSize, cameraAngle, cameraMovement, lens, concrete actionDescription, character blockingNotes (explicit movement/staging trajectories), dialogue, speaker, durationSec (between 2.5 and 7.0), and link to the exact IDs of characters, costumes, location, and props present in that shot.

SCREENPLAY:
${rawScript}`,
      config: {
        systemInstruction:
          'You are an award-winning film director, cinematographer, and production designer breaking down a screenplay into a structured visual pre-production bible and shot list. Ensure all cross-referenced IDs (characterIds, locationId, propIds, defaultCostumeId) match exactly between entities and shots.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            logline: { type: Type.STRING },
            genre: { type: Type.STRING },
            characters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  scriptBaseline: { type: Type.STRING },
                  defaultCostumeId: { type: Type.STRING },
                  attributes: {
                    type: Type.OBJECT,
                    properties: {
                      age: { type: Type.STRING },
                      height: { type: Type.STRING },
                      weight: { type: Type.STRING },
                      build: { type: Type.STRING },
                      hairColor: { type: Type.STRING },
                      hairstyle: { type: Type.STRING },
                      eyeColor: { type: Type.STRING },
                      skinTone: { type: Type.STRING },
                      makeup: { type: Type.STRING },
                      distinguishingFeatures: { type: Type.STRING },
                    },
                    required: [
                      'age',
                      'height',
                      'weight',
                      'build',
                      'hairColor',
                      'hairstyle',
                      'eyeColor',
                      'skinTone',
                      'makeup',
                      'distinguishingFeatures',
                    ],
                  },
                },
                required: ['id', 'name', 'role', 'scriptBaseline', 'attributes'],
              },
            },
            locations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  intExt: { type: Type.STRING },
                  timeOfDay: { type: Type.STRING },
                  scriptBaseline: { type: Type.STRING },
                  attributes: {
                    type: Type.OBJECT,
                    properties: {
                      architecturalStyle: { type: Type.STRING },
                      era: { type: Type.STRING },
                      primaryMaterials: { type: Type.STRING },
                      colorPalette: { type: Type.STRING },
                      lightingSources: { type: Type.STRING },
                      weatherAtmosphere: { type: Type.STRING },
                      setDressing: { type: Type.STRING },
                    },
                    required: [
                      'architecturalStyle',
                      'era',
                      'primaryMaterials',
                      'colorPalette',
                      'lightingSources',
                      'weatherAtmosphere',
                      'setDressing',
                    ],
                  },
                },
                required: ['id', 'name', 'intExt', 'timeOfDay', 'scriptBaseline', 'attributes'],
              },
            },
            costumes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  characterId: { type: Type.STRING },
                  scriptBaseline: { type: Type.STRING },
                  attributes: {
                    type: Type.OBJECT,
                    properties: {
                      silhouette: { type: Type.STRING },
                      primaryFabric: { type: Type.STRING },
                      colorPalette: { type: Type.STRING },
                      conditionWear: { type: Type.STRING },
                      accessoriesFootwear: { type: Type.STRING },
                    },
                    required: [
                      'silhouette',
                      'primaryFabric',
                      'colorPalette',
                      'conditionWear',
                      'accessoriesFootwear',
                    ],
                  },
                },
                required: ['id', 'name', 'scriptBaseline', 'attributes'],
              },
            },
            props: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  scriptBaseline: { type: Type.STRING },
                  attributes: {
                    type: Type.OBJECT,
                    properties: {
                      dimensionsScale: { type: Type.STRING },
                      materialFinish: { type: Type.STRING },
                      eraOrigin: { type: Type.STRING },
                      conditionPatina: { type: Type.STRING },
                      actionState: { type: Type.STRING },
                    },
                    required: [
                      'dimensionsScale',
                      'materialFinish',
                      'eraOrigin',
                      'conditionPatina',
                      'actionState',
                    ],
                  },
                },
                required: ['id', 'name', 'category', 'scriptBaseline', 'attributes'],
              },
            },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  sceneNumber: { type: Type.INTEGER },
                  slugline: { type: Type.STRING },
                  locationId: { type: Type.STRING },
                  synopsis: { type: Type.STRING },
                  lightingNotes: { type: Type.STRING },
                  shots: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        id: { type: Type.STRING },
                        shotNumber: { type: Type.STRING },
                        shotSize: { type: Type.STRING },
                        cameraAngle: { type: Type.STRING },
                        cameraMovement: { type: Type.STRING },
                        lens: { type: Type.STRING },
                        locationId: { type: Type.STRING },
                        characterIds: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        propIds: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        actionDescription: { type: Type.STRING },
                        blockingNotes: { type: Type.STRING },
                        dialogue: { type: Type.STRING },
                        speaker: { type: Type.STRING },
                        durationSec: { type: Type.NUMBER },
                      },
                      required: [
                        'id',
                        'shotNumber',
                        'shotSize',
                        'cameraAngle',
                        'cameraMovement',
                        'lens',
                        'characterIds',
                        'propIds',
                        'actionDescription',
                        'blockingNotes',
                        'dialogue',
                        'speaker',
                        'durationSec',
                      ],
                    },
                  },
                },
                required: ['id', 'sceneNumber', 'slugline', 'synopsis', 'lightingNotes', 'shots'],
              },
            },
          },
          required: ['title', 'logline', 'genre', 'characters', 'locations', 'costumes', 'props', 'scenes'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    const targetRenderMode = renderMode === 'sketch' ? 'sketch' : 'photorealistic';

    // Normalize entities with empty modifications ledgers and default shot fields
    const characters = (parsed.characters ?? []).map((c: Record<string, unknown>) => ({
      ...c,
      modifications: [],
      locked: false,
    }));
    const locations = (parsed.locations ?? []).map((l: Record<string, unknown>) => ({
      ...l,
      intExt:
        l.intExt === 'EXT.' || l.intExt === 'INT./EXT.' ? l.intExt : 'INT.',
      modifications: [],
      locked: false,
    }));
    const costumes = (parsed.costumes ?? []).map((cs: Record<string, unknown>) => ({
      ...cs,
      modifications: [],
      locked: false,
    }));
    const props = (parsed.props ?? []).map((p: Record<string, unknown>) => ({
      ...p,
      modifications: [],
      locked: false,
    }));

    const scenes = (parsed.scenes ?? []).map((sc: Record<string, unknown>) => ({
      ...sc,
      shots: Array.isArray(sc.shots)
        ? sc.shots.map((sh: Record<string, unknown>) => ({
            ...sh,
            sceneId: sc.id,
            locationId: sh.locationId || sc.locationId,
            costumeOverrides: {},
            renderMode: targetRenderMode,
            status: 'idle',
          }))
        : [],
    }));

    res.json({
      title: parsed.title || 'Untitled Screenplay',
      logline: parsed.logline || '',
      genre: parsed.genre || 'Drama',
      characters,
      locations,
      costumes,
      props,
      scenes,
    });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 3. Analyze Moodboard images + cinematography presets to synthesize Visual Style DNA
app.post('/api/moodboard/analyze', async (req: Request, res: Response) => {
  try {
    const { images, presetLabels, notes } = req.body as {
      images?: Array<{ label: string; dataUrl: string; notes?: string }>;
      presetLabels?: string[];
      notes?: string;
    };

    const ai = getAiClient();
    const parts: Array<InlineImagePart | { text: string }> = [];

    for (const img of (images ?? []).slice(0, 4)) {
      const part = resolveImageToInlinePart(img.dataUrl);
      if (part) {
        parts.push(part);
        parts.push({
          text: `Moodboard Reference "${img.label}": ${img.notes || 'Visual tone reference'}`,
        });
      }
    }

    parts.push({
      text: `Synthesize a cohesive cinematography Visual Style DNA from the provided moodboard reference images and selected presets (${(presetLabels ?? []).join(', ') || 'None'}). Additional notes: ${notes || 'None'}. Return JSON with styleDnaPrompt (3-4 crisp sentences governing lighting, atmosphere, texture, and framing), colorGradingNotes (palette/shadow/highlight direction), and cameraStockNotes (lens and film stock characteristics).`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            styleDnaPrompt: { type: Type.STRING },
            colorGradingNotes: { type: Type.STRING },
            cameraStockNotes: { type: Type.STRING },
          },
          required: ['styleDnaPrompt', 'colorGradingNotes', 'cameraStockNotes'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json(parsed);
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 4. Generate dedicated Reference Image for a Character, Location, Costume, or Prop
app.post('/api/asset/generate', async (req: Request, res: Response) => {
  try {
    const { prompt, aspectRatio, referenceImages } = req.body as {
      prompt?: string;
      aspectRatio?: '16:9' | '4:3' | '1:1' | '3:4';
      referenceImages?: Array<{ label: string; url: string }>;
    };

    if (!prompt || !prompt.trim()) {
      res.status(400).json({ error: 'Prompt is required to generate a reference image.' });
      return;
    }

    const ai = getAiClient();
    const parts: Array<InlineImagePart | { text: string }> = [];

    for (const ref of (referenceImages ?? []).slice(0, 3)) {
      const part = resolveImageToInlinePart(ref.url);
      if (part) {
        parts.push({ text: `Visual reference (${ref.label}):` });
        parts.push(part);
      }
    }

    parts.push({
      text: `Generate a high-fidelity production design reference plate adhering strictly to every physical attribute and modification listed below:\n\n${prompt}`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || '1:1',
        },
      },
    });

    let imageUrl: string | null = null;
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) {
      res.status(502).json({
        error: 'The image model returned a text response without an image. Try simplifying your prompt.',
      });
      return;
    }

    res.json({ imageUrl });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 5. Generate or refine a Storyboard Frame (Photorealistic Still or Illustrated Sketch)
app.post('/api/shot/generate', async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      aspectRatio,
      referenceImages,
      previousFrameUrl,
      directorEditInstruction,
    } = req.body as {
      prompt?: string;
      aspectRatio?: '16:9' | '4:3' | '1:1';
      referenceImages?: Array<{ label: string; url: string }>;
      previousFrameUrl?: string;
      directorEditInstruction?: string;
    };

    if (!prompt || !prompt.trim()) {
      res.status(400).json({ error: 'Compiled shot prompt is required.' });
      return;
    }

    const ai = getAiClient();
    const parts: Array<InlineImagePart | { text: string }> = [];

    // If refining an existing frame with a director instruction, include the previous frame first
    if (previousFrameUrl && directorEditInstruction?.trim()) {
      const prevPart = resolveImageToInlinePart(previousFrameUrl);
      if (prevPart) {
        parts.push({
          text: 'Current storyboard frame to refine while preserving subject continuity and applying the director refinement instruction:',
        });
        parts.push(prevPart);
      }
    }

    // Attach moodboard & locked character/location/costume/prop reference images
    for (const ref of (referenceImages ?? []).slice(0, 4)) {
      const part = resolveImageToInlinePart(ref.url);
      if (part) {
        parts.push({ text: `Continuity reference — ${ref.label}:` });
        parts.push(part);
      }
    }

    parts.push({
      text: `Create the exact storyboard frame specified below. Maintain strict fidelity to the moodboard color/lighting style and every physical attribute, costume detail, location material, prop detail, and active modification:\n\n${prompt}`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: aspectRatio || '16:9',
        },
      },
    });

    let imageUrl: string | null = null;
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) {
      res.status(502).json({
        error: 'The image model did not return an image frame. Please adjust the shot notes and retry.',
      });
      return;
    }

    res.json({ imageUrl });
  } catch (err) {
    const formatted = formatApiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CineFrame Studio server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
