export const ASPECT_RATIOS = ["1:1", "4:5", "9:16", "16:9", "3:4", "4:3"] as const;
export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export const graphicSize: Record<AspectRatio, [number, number]> = {
  "1:1": [1080, 1080],
  "4:5": [1080, 1350],
  "9:16": [1080, 1920],
  "16:9": [1920, 1080],
  "3:4": [1080, 1440],
  "4:3": [1440, 1080],
};

export const imageSize: Record<AspectRatio, `${number}x${number}`> = {
  "1:1": "1024x1024",
  "4:5": "1024x1536",
  "9:16": "1024x1536",
  "3:4": "1024x1536",
  "16:9": "1536x1024",
  "4:3": "1536x1024",
};

export const CREDITS = { image: 15, graphic: 15, voiceover: 5, copy: 2 } as const;
