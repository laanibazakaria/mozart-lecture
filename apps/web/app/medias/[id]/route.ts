// Relais de l'audio : /medias/{mediaId} → GET /api/v1/medias/{mediaId} de la passerelle
// (seule route maison du BFF, comme le dit le skill). L'élément <audio> de /demandes la lit
// directement : le navigateur envoie le cookie de session et l'en-tête Range ; la route y
// ajoute le jeton et renvoie le flux, le statut et les en-têtes de la passerelle.
// proxy.ts ne la couvre pas : sans session, elle répond 401 elle-même (pas de redirection
// sous un élément audio).
import { cookies } from "next/headers";
import { GATEWAY_URL } from "@/lib/api/client";
import { NOM_COOKIE_SESSION } from "@/lib/session/protection";
import { relayerMedia, type EntreeJournalMedia } from "@/lib/medias/relais";

function journaliser(entree: EntreeJournalMedia) {
  const ligne = JSON.stringify({ service: "web", appel: "passerelle", ...entree });
  if (entree.niveau === "erreur") console.error(ligne);
  else console.info(ligne);
}

export async function GET(requete: Request, contexte: RouteContext<"/medias/[id]">) {
  const { id } = await contexte.params;
  const jeton = (await cookies()).get(NOM_COOKIE_SESSION)?.value || undefined;
  return relayerMedia({
    base: GATEWAY_URL,
    mediaId: id,
    jeton,
    plage: requete.headers.get("range"),
    requestId: requete.headers.get("x-request-id"),
    signal: requete.signal,
    journal: journaliser,
  });
}
