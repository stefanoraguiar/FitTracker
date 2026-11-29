import type { Lang } from "../types";

export const repCopy = {
  en: {
    toggle: "Auto rep count (beta)",
    hint: "Beta. Counts reps from the phone’s motion. Best with the phone on an armband; a pocket works for squats.",
    start: "Start set",
    done: "Done",
    counting: "Counting",
    denied: "Motion permission denied. Enter reps by hand.",
    unavailable: "Motion sensors aren’t available. Enter reps by hand.",
  },
  pt: {
    toggle: "Contagem automática (beta)",
    hint: "Beta. Conta repetições pelo movimento do telemóvel. Melhor na braçadeira; o bolso serve para agachamentos.",
    start: "Iniciar série",
    done: "Feito",
    counting: "A contar",
    denied: "Permissão de movimento recusada. Introduz as repetições à mão.",
    unavailable: "Sensores de movimento indisponíveis. Introduz as repetições à mão.",
  },
} as const;

export function repText(lang: Lang) {
  return repCopy[lang];
}
