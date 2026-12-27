/** Installé par le Dockerfile : programme, voix et versions y sont fixés. */
export const PIPER = '/opt/piper/bin/piper';
export const VOIX_PIPER = '/opt/piper/voix/fr_FR-siwis-medium.onnx';

/** Voix ralentie de 15 %, avec un silence de 0,4 s entre les phrases. */
export const optionsPiper = (fichier: string): string[] => [
  '--model',
  VOIX_PIPER,
  '--length-scale',
  '1.15',
  '--sentence-silence',
  '0.4',
  '--output-file',
  fichier,
];
