/**
 * The browser's Web Speech API is used in fr-FR mode (see InterviewSessionPage).
 * It handles French well but frequently mishears English technical terms as
 * similar-sounding French words or phrases (e.g. "numpy" -> "non pis").
 *
 * This table maps those known mis-transcriptions to the correct technical
 * term. It is intentionally a plain object so new entries can be added
 * easily as they're observed in real interview transcripts — add the exact
 * (lowercase) mis-heard phrase as the key and the correct term as the value.
 */
export const TECH_TERM_CORRECTIONS: Record<string, string> = {
  // API / JSON / IDs
  "a p i": "API",
  "happy": "API",
  "jason": "JSON",
  "j'ai son": "JSON",
  "chaisonne": "JSON",
  "je sonne": "JSON",
  "idée": "ID",
  "aïe dé": "ID",

  // Python data stack
  "pitonne": "Python",
  "pithon": "Python",
  "piton": "Python",
  "non pis": "numpy",
  "non pi": "numpy",
  "nombie": "numpy",
  "un pipi": "numpy",
  "pan das": "pandas",
  "pan da": "pandas",
  "pie torche": "PyTorch",
  "pytorche": "PyTorch",
  "tension flotte": "TensorFlow",
  "temps sort flotte": "TensorFlow",

  // Web / databases
  "es qu'elle": "SQL",
  "esse qu'elle": "SQL",
  "c'est es": "CSS",
  "cse": "CSS",
  "aime elle": "HTML",
  "heurle": "URL",
  "u r l": "URL",
  "front inde": "frontend",
  "backinde": "backend",
  "back inde": "backend",
  "nodgé s": "Node.js",
  "nodjiess": "Node.js",
  "réacte": "React",
  "ri act": "React",

  // Dev tooling
  "guitthube": "GitHub",
  "guit up": "GitHub",
  "guette": "Git",
  "gît": "Git",
  "doqueur": "Docker",
  "d'auteur": "Docker",
  "coubelnetesse": "Kubernetes",
  "kroubernetisse": "Kubernetes",
  "enpiem": "npm",
  "n p m": "npm",
  "clou": "cloud",
  "ji doubelvé té": "JWT",
  "linuxe": "Linux",
  "lignux": "Linux",
}

/**
 * Replaces known mis-heard technical phrases in a transcript with the
 * correct term. Matching is whole-word/phrase, case-insensitive.
 */
export function correctTechTerms(text: string): string {
  if (!text) return text

  let result = text

  const sortedKeys = Object.keys(TECH_TERM_CORRECTIONS).sort(
    (a, b) => b.length - a.length
  )

  for (const wrong of sortedKeys) {
    const escaped = wrong.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const pattern = new RegExp(`\\b${escaped}\\b`, "gi")
    result = result.replace(pattern, TECH_TERM_CORRECTIONS[wrong])
  }

  return result
}
