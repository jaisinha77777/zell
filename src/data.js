// Success and latency come from Zelpi's public /api/eval endpoint (83 closed-loop simulator episodes per model).
export const MODELS = [
  { id: 'pi05-yam', name: 'π0.5', maker: 'Physical Intelligence', success: 68.7, unseen: 69.4, latency: 240,
    line: 'Starts from noise and refines it into a clean trajectory. The strongest all-round model in our cell.' },
  { id: 'groot-yam', name: 'GR00T N1.7', maker: 'NVIDIA', success: 43.4, unseen: 41.7, latency: 231,
    line: 'A foundation model built with humanoids in mind, fine-tuned here for two arms.' },
  { id: 'act-yam', name: 'ACT', maker: 'Action Chunking Transformer', success: 14.5, unseen: 11.1, latency: 98,
    line: 'Small and quick. It picks and places 60% of the time, and struggles once both arms must work together.' },
  { id: 'custom', name: 'Your model', maker: 'Any checkpoint or HTTPS endpoint',
    line: 'Bring a fine-tune from Hugging Face, or point Zelpi at a server you already run. Same API, same keys.' },
];

// One entry per presentation stop. pos/look are camera keyframes; shift moves the subject off the text.
export const STOPS = [
  { name: 'Intro', theme: 'light', bg: '#E4E6EA', pos: [4.0, 2.7, 6.0], look: [0, 0.42, 0], shift: 0.235 },
  { name: 'Observe', theme: 'blue', bg: '#2B2BE6', pos: [-3.3, 2.9, 6.0], look: [0, 0.6, 0], shift: 0.245 },
  { name: 'Route', theme: 'blue', bg: '#2B2BE6', pos: [4.8, 4.0, 1.8], look: [0.2, 0.35, -6.8], shift: 0.23 },
  { name: 'Plan', theme: 'blue', bg: '#2B2BE6', pos: [3.2, 3.8, 4.6], look: [0.5, 0.2, -11], shift: 0.245 },
  { name: 'Act', theme: 'blue', bg: '#2B2BE6', pos: [2.3, 1.5, 4.4], look: [0.25, 0.5, 0.1], shift: 0.25 },
  { name: 'π0.5', theme: 'ink', bg: '#0D0E14', pos: [1.6, 1.0, -31.2], look: [0, 0.1, -40], shift: 0.24 },
  { name: 'GR00T N1.7', theme: 'ink', bg: '#0D0E14', pos: [-2.4, 0.6, -32.2], look: [0, 0.25, -40], shift: 0.24 },
  { name: 'ACT', theme: 'ink', bg: '#0D0E14', pos: [2.4, 3.6, -31.8], look: [0, 0.05, -40], shift: 0.25 },
  { name: 'Your model', theme: 'ink', bg: '#0D0E14', pos: [2.6, 2.1, -32.2], look: [0, 0.1, -40], shift: 0.24 },
  { name: 'Deploy', theme: 'light', bg: '#E4E6EA', pos: [-3.9, 2.5, 6.0], look: [0, 0.4, 0], shift: -0.26 },
  { name: 'Console', theme: 'light', bg: '#E4E6EA', pos: [0, 7, 10], look: [0, 0, 8], shift: 0 },
  { name: 'Start', theme: 'blue', bg: '#2B2BE6', pos: [0, 2.0, 8.4], look: [0, 1.45, 0], shift: 0 },
];
