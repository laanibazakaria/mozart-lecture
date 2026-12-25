// Faux espeak-ng pour les tests : node faux-espeak.mjs <mode> [arguments d'espeak-ng].
// Le WAV produit contient, après son en-tête, les arguments et le texte reçus.
import { readFileSync, writeFileSync } from 'node:fs';

const [mode, ...args] = process.argv.slice(2);

if (args[0] === '--version') {
  console.log('eSpeak NG text-to-speech: 1.52 (faux)');
} else if (mode === 'code-1') {
  console.error('Error: The specified espeak-ng voice does not exist.');
  process.exitCode = 1;
} else {
  const fichier = args[args.indexOf('-w') + 1];
  if (mode === 'sans-fin') {
    writeFileSync(fichier, 'début de fichier');
    setInterval(() => undefined, 1000);
  } else if (mode === 'pas-un-wav') {
    writeFileSync(fichier, 'autre chose');
  } else if (mode !== 'aucun-fichier') {
    // Comme le code d'origine d'espeak-ng 1.52 (sans le correctif de Debian) avec --stdin :
    // le dernier octet reçu est perdu.
    const texte = readFileSync(0).subarray(0, -1).toString('utf8');
    const recu = JSON.stringify({ args, texte });
    writeFileSync(fichier, `RIFF0000WAVE${recu}`);
  }
}
