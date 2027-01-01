'use strict';
/* Rapport d'estimation : pages reprises des maquettes validées le 31/12/2026. Généré par gen.py — ne pas modifier à la main. */
window.RAPPORT = (function () {
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const num = v => parseFloat(String(v == null ? '' : v).replace(',', '.'));
const eur = n => { n = num(n); return isFinite(n) && n > 0 ? Math.round(n).toLocaleString('fr-BE').replace(/[\u202f\u00a0.]/g, '\u00a0') + '\u00a0€' : '—'; };
const dateFr = d => d ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '—';
function plusMois(d, n) { const x = new Date(d + 'T12:00:00'); x.setMonth(x.getMonth() + n); return x.toISOString().slice(0, 10); }
const BAREME_VENTE = [[7500, 4.56], [17500, 2.85], [30000, 2.28], [45495, 1.71], [64095, 1.14], [250095, 0.57], [Infinity, 0.057]];
function honorairesVente(p) { let h = 0, bas = 0; for (const [haut, t] of BAREME_VENTE) { if (p > bas) h += (Math.min(p, haut) - bas) * t / 100; bas = haut; } return h; }
// Capacité d'achat : prix affiché, apport en % du prix, droits 12,5 % avec abattement (200 000 € si prix <= 600 000 €), notaire au barème + TVA + 1 300 €, crédit 2 % + 500 €
function capacite(V) { const prix = num(V.v_presentation) || 0, taux = num(V.achat_taux) || 3.2, duree = num(V.achat_duree) || 25, apportPct = num(V.achat_apport) || 20; if (!prix) return { mensualite: 0 }; const droits = Math.max(0, prix - (prix <= 600000 ? 200000 : 0)) * 0.125, notaire = honorairesVente(prix) * 1.21 + 1300; let emprunt = Math.max(0, prix + droits + notaire - prix * apportPct / 100); emprunt += emprunt * 0.02 + 500; const i = taux / 100 / 12, n = duree * 12, m = i ? emprunt * i / (1 - Math.pow(1 + i, -n)) : emprunt / n; return { mensualite: m, revenu: m * 3, taux: String(taux).replace('.', ','), duree, apportPct }; }
// Points de contrôle : rendement locatif, capacité d'achat, évolution depuis l'achat (prix d'achat + travaux, 2 à 3 % par an)
function statut(v, a, b) {
  if (!(isFinite(v) && isFinite(a) && isFinite(b) && a > 0)) return { t: 'DONNÉES INCOMPLÈTES', c: '#8A97A1' };
  return v < a ? { t: 'AU-DESSOUS', c: '#22313F' } : v > b ? { t: 'AU-DESSUS', c: '#22313F' } : { t: 'CONCORDE', c: '#2E7A82' };
}
function controles(V, val, dateEstim, rdtBas, rdtHaut, rdtOn, achatOn) {
  const prixAchat = num(V.prix_achat), annee = parseInt(V.annee_achat, 10), travaux = num(V.travaux_montant) || 0;
  const pvMin = num(V.pv_min) || 2, pvMax = num(V.pv_max) || 3;
  const ans = isFinite(annee) ? Math.max(0, +dateEstim.slice(0, 4) - annee) : NaN, base = prixAchat + travaux;
  const pvOk = prixAchat > 0 && isFinite(ans), pvOn = V.pv_on !== 'Non';
  const pvBas = base * Math.pow(1 + pvMin / 100, ans), pvHaut = base * Math.pow(1 + pvMax / 100, ans);
  const rdt = statut(val, rdtBas, rdtHaut), pv = pvOk ? statut(val, pvBas, pvHaut) : { t: 'NON COMMUNIQUÉ', c: '#8A97A1' };
  let pvConclusion = '';
  if (pvOk && isFinite(val)) pvConclusion = pv.t === 'CONCORDE' ? 'Cette évolution confirme notre estimation.'
    : pv.t === 'AU-DESSUS' ? "Notre estimation dépasse cette fourchette : c'est possible si le bien a été acheté sous sa valeur, ou si le quartier a progressé plus vite que la moyenne. Nous en parlons ensemble."
    : "Notre estimation est sous cette fourchette : c'est possible si le bien a été acheté à un prix élevé pour l'époque, ou si des travaux sont à prévoir. Nous en parlons ensemble.";
  const liste = [rdtOn && 'rdt', achatOn && 'achat', pvOn && 'pv'].filter(Boolean), numero = {};
  liste.forEach((k, i) => { numero[k] = i + 1; });
  const verifies = [rdtOn && rdt, pvOn && pvOk && pv].filter(x => x && x.t !== 'DONNÉES INCOMPLÈTES');
  const ok = verifies.filter(x => x.t === 'CONCORDE').length, m = verifies.length;
  let conclusion = '';
  if (m) conclusion = ok === m ? (m > 1 ? 'Nos ' + m + ' contrôles chiffrés confirment notre estimation.' : 'Notre contrôle chiffré confirme notre estimation.')
    : ok + ' contrôle' + (ok > 1 ? 's' : '') + ' chiffré' + (ok > 1 ? 's' : '') + ' sur ' + m + (ok > 1 ? ' confirment' : ' confirme') + " notre estimation ; l'écart est expliqué ci-dessus.";
  const titres = [['', ''], ['NOTRE POINT', 'DE CONTRÔLE'], ['NOS DEUX POINTS', 'DE CONTRÔLE'], ['NOS TROIS POINTS', 'DE CONTRÔLE']][liste.length];
  return { on: liste.length > 0, num: numero, titre1: titres[0], titre2: titres[1], rdt, pv, pvOn, pvOk, pvBas, pvHaut,
    pvMin: String(pvMin).replace('.', ','), pvMax: String(pvMax).replace('.', ','), ans, annee, prixAchat, travaux, pvConclusion, conclusion };
}
function donnees(V, A, T, P) {
  const dateEstim = V.date_estim || new Date().toISOString().slice(0, 10);
  const refs = (V.refs || []).filter(r => r && (r.adr || r.prix));
  const ms = refs.map(r => num(r.prix) / num(r.surf)).filter(x => isFinite(x) && x > 0);
  const bas = num(V.v_rapide), haut = num(V.v_coeur), val = num(V.v_marche);
  const repere = isFinite(bas) && isFinite(haut) && isFinite(val) && haut > bas ? Math.max(18, Math.min(82, 18 + (val - bas) / (haut - bas) * 64)) : 50;
  const rdtBas = num(V.loyer_min) * 12 / (num(V.rdt_max) / 100), rdtHaut = num(V.loyer_max) * 12 / (num(V.rdt_min) / 100);
  const achat = capacite(V);
  let rdtConclusion = '';
  if (isFinite(rdtBas) && isFinite(rdtHaut) && isFinite(val)) rdtConclusion = val < rdtBas ? 'Notre estimation se situe sous cette fourchette.' : val > rdtHaut ? 'Notre estimation dépasse cette fourchette, ce qui est courant pour un bien recherché par des acheteurs occupants.' : 'Cette fourchette confirme notre estimation.';
  const ctrl = controles(V, val, dateEstim, rdtBas, rdtHaut, V.rdt_on !== 'Non', V.achat_on !== 'Non' && achat.mensualite > 0);
  return { ctrl, V, A: A || {}, T: T || [], P: P || {}, refs, dateEstim, validite: plusMois(dateEstim, 3), moyenne: ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : NaN, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn: V.rdt_on !== 'Non', achat, achatOn: V.achat_on !== 'Non' && achat.mensualite > 0,
    adresseComplete: [V.adresse, [V.cp, V.commune].filter(Boolean).join(' ')].filter(Boolean).join(', ') };
}
const PAGES = {
  couverture: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: center; padding-top: 52px">
    <img src="logo-grand.png" alt="Viabilis Immo" style="width: 250px; height: auto; display: block">
  </div>

  <div style="position: absolute; left: 0; top: 200px; width: 794px; height: 430px; clip-path: polygon(0 6%, 100% 0, 100% 94%, 0 100%)">
    ${P.photo ? `<img src="${P.photo}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block">` : `<div style="position:absolute;inset:0;background:#DCE3E8"></div>`}
  </div>

  <div style="position: absolute; left: 56px; right: 56px; top: 672px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px">
    <div style="font-size: 30px; font-weight: 600; letter-spacing: 3px">VOTRE ESTIMATION</div>
    <div style="font-size: 12px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">ET NOTRE PROPOSITION POUR LA VENTE</div>
  </div>

  <div style="position: absolute; left: 100px; right: 100px; top: 780px; border-top: 2px solid #22313F; padding-top: 22px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px 40px">
    <div><div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">BIEN ÉTUDIÉ</div><div style="font-size: 13px; margin-top: 4px">${E(adresseComplete)}</div></div>
    <div><div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">PRÉPARÉ POUR</div><div style="font-size: 13px; margin-top: 4px">${E([V.titre, V.nom].filter(Boolean).join(" "))}</div></div>
    <div><div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">DATE</div><div style="font-size: 13px; margin-top: 4px">${dateFr(dateEstim)}</div></div>
    <div><div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">VOTRE AGENT</div><div style="font-size: 13px; margin-top: 4px">${E(A.nom)}${A.ipi ? ", agent immobilier IPI n° " + E(A.ipi) : ""}</div></div>
  </div>

  <div style="position: absolute; left: 0; right: 0; bottom: 40px; text-align: center; display: flex; flex-direction: column; gap: 6px">
    <div style="font-family: Caveat, cursive; font-size: 34px; color: #D0143C; line-height: 1.1; margin-bottom: 24px">Une valeur argumentée. Une stratégie sur mesure.</div>
    <div style="font-size: 14px; font-weight: 700; letter-spacing: 3px; color: #D0143C">WWW.VIABILIS.BE</div>
    <div style="font-size: 12px; letter-spacing: 1px">Chaussée d'Alsemberg 127 · 1060 Saint-Gilles</div>
  </div>
</div>`; },
  valeur: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 96px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION</div>
  </div>
  <div style="padding: 34px 56px 0; display: flex; flex-direction: column; gap: 22px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">01</div>
      <h1 style="margin: 6px 0 0; font-size: 36px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">VOTRE BIEN<br><span style="font-weight: 800; color: #D0143C">VAUT ENVIRON</span></h1>
    </div>
    <div style="background: #D0143C; color: #ffffff; padding: 30px 36px; display: flex; flex-direction: column; gap: 10px">
      <div style="font-size: 12px; font-weight: 700; letter-spacing: 2px">VALEUR ESTIMÉE</div>
      <div style="font-size: 54px; font-weight: 800; line-height: 1">${eur(V.v_marche)}</div>
      <div style="font-size: 14px; line-height: 1.5">C'est le prix auquel nous pensons que votre bien peut réellement se vendre aujourd'hui.</div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 12px">
      <div style="font-size: 12px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">FOURCHETTE RÉALISTE</div>
      <div style="position: relative; height: 14px; background: #E3E9ED; border-radius: 7px"><div style="position: absolute; left: 18%; right: 18%; top: 0; bottom: 0; background: #2E7A82; border-radius: 7px"></div><div style="position: absolute; left: ${repere}%; top: -6px; width: 3px; height: 26px; background: #22313F"></div></div>
      <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: 700; color: #2E7A82"><span>${eur(V.v_rapide)}</span><span>${eur(V.v_coeur)}</span></div>
      <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #34434f">Selon l'acheteur et la négociation, la vente se fera probablement quelque part dans cette zone.</p>
    </div>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px">
      <div style="background: #22313F; color: #fff; padding: 24px"><div style="font-size: 12px; font-weight: 700; letter-spacing: 2px">PRIX AFFICHÉ CONSEILLÉ</div><div style="font-size: 32px; font-weight: 800; margin: 10px 0 8px">${eur(V.v_presentation)}</div><div style="font-size: 13px">Le prix que nous mettrions sur l'annonce.</div></div>
      <div style="background: #F1F4F6; padding: 24px"><div style="font-size: 12px; font-weight: 700; letter-spacing: 2px; color: #D0143C">BON À SAVOIR</div><div style="font-size: 13px; line-height: 1.55; color: #34434f; margin-top: 10px">Le prix affiché n'est pas forcément le prix de vente final. Il sert à attirer les bons acheteurs, au bon moment.</div></div>
    </div>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px">
      <div style="border: 1.5px solid #DCE3E8; padding: 18px 22px"><div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">DÉLAI DE VENTE PROBABLE</div><div style="font-size: 20px; font-weight: 700; margin-top: 6px">${E(V.delai || "—")}</div></div>
      <div style="border: 1.5px solid #DCE3E8; padding: 18px 22px"><div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">VALEUR ÉTABLIE LE</div><div style="font-size: 20px; font-weight: 700; margin-top: 6px">${dateFr(dateEstim)}</div><div style="font-size: 10px; margin-top: 4px; color: #5a6873">Valable 3 mois, jusqu'au ${dateFr(validite)}</div></div>
    </div>
    <div style="display: flex; align-items: center; gap: 22px; padding-top: 4px">
      <img src="${A.photo || "logo.png"}" alt="Portrait de l'agent" style="width: 96px; height: 96px; flex: none; border-radius: 50%; border: 2px solid #DCE3E8; box-sizing: border-box; background: #F7F7F7; object-fit: cover; object-position: 50% 22%; display: block">
      <div style="display: flex; flex-direction: column; gap: 4px">
        <div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">ESTIMATION RÉALISÉE PAR</div>
        <div style="font-size: 15px; font-weight: 800">${E(A.nom)} <span style="font-weight: 500; font-size: 12px; color: #4a5964">· Agent immobilier IPI</span></div>
        <div style="font-family: Caveat, cursive; font-size: 24px; line-height: 1.15; color: #D0143C">« ${E(V.phrase_agent || A.phrase || "")} »</div>
      </div>
    </div>
  </div>
  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · DOCUMENT CONFIDENTIEL · 01</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 24px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
  bien: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 96px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION</div>
  </div>
  <div style="padding: 34px 56px 0; display: flex; flex-direction: column; gap: 22px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">02</div>
      <h1 style="margin: 6px 0 0; font-size: 36px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">VOTRE BIEN<br><span style="font-weight: 800; color: #D0143C">EN QUELQUES MOTS</span></h1>
    </div>
    <div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px"><div style="background: #F1F4F6; padding: 16px 10px; text-align: center"><div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #4a5964">TYPE</div><div style="font-size: 16px; font-weight: 700; color: #2E7A82; margin-top: 6px">${E(V.type || "—")}</div></div><div style="background: #F1F4F6; padding: 16px 10px; text-align: center"><div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #4a5964">SURFACE</div><div style="font-size: 16px; font-weight: 700; color: #2E7A82; margin-top: 6px">${V.surface ? E(V.surface) + " m²" : "—"}</div></div><div style="background: #F1F4F6; padding: 16px 10px; text-align: center"><div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #4a5964">CHAMBRES</div><div style="font-size: 16px; font-weight: 700; color: #2E7A82; margin-top: 6px">${E(V.chambres || "—")}</div></div><div style="background: #F1F4F6; padding: 16px 10px; text-align: center"><div style="font-size: 10px; font-weight: 700; letter-spacing: 1.5px; color: #4a5964">PEB</div><div style="font-size: 16px; font-weight: 700; color: #2E7A82; margin-top: 6px">${E(V.peb || "—")}</div><div style="font-size: 9px; color: #5a6873; margin-top: 2px">${V.peb_src === "Estimé par l'agent" ? "estimé par l'agent" : ""}</div></div></div>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px">
      <div style="background: #2E7A82; color: #fff; padding: 24px; display: flex; flex-direction: column; gap: 12px; min-height: 230px"><div style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px">CE QUI JOUE EN VOTRE FAVEUR</div><div style="display: flex; gap: 10px; font-size: 13px; line-height: 1.45"><span style="font-weight: 800">—</span><span>${E(V.atout1 || "")}</span></div><div style="display: flex; gap: 10px; font-size: 13px; line-height: 1.45"><span style="font-weight: 800">—</span><span>${E(V.atout2 || "")}</span></div><div style="display: flex; gap: 10px; font-size: 13px; line-height: 1.45"><span style="font-weight: 800">—</span><span>${E(V.atout3 || "")}</span></div></div>
      <div style="background: #22313F; color: #fff; padding: 24px; display: flex; flex-direction: column; gap: 12px; min-height: 230px"><div style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px">CE QUI PEUT PESER SUR LE PRIX</div><div style="display: flex; gap: 10px; font-size: 13px; line-height: 1.45"><span style="font-weight: 800">—</span><span>${E(V.att1 || "")}</span></div><div style="display: flex; gap: 10px; font-size: 13px; line-height: 1.45"><span style="font-weight: 800">—</span><span>${E(V.att2 || "")}</span></div><div style="display: flex; gap: 10px; font-size: 13px; line-height: 1.45"><span style="font-weight: 800">—</span><span>${E(V.att3 || "")}</span></div></div>
    </div>
    ${P.plan || P.carte ? `<div style="width:100%;height:300px;display:grid;grid-template-columns:${P.plan && P.carte ? "1fr 1fr" : "1fr"};gap:14px">${P.plan ? `<div style="display:flex;align-items:center;justify-content:center;overflow:hidden"><img src="${P.plan}" alt="" style="max-width:100%;max-height:100%;object-fit:contain;display:block"></div>` : ""}${P.carte ? `<div style="position:relative;overflow:hidden"><img src="${P.carte}" alt="" style="width:100%;height:100%;object-fit:cover;display:block"><div style="position:absolute;left:0;bottom:0;background:#22313F;color:#fff;font-size:10px;font-weight:700;letter-spacing:1.5px;padding:6px 12px">LE QUARTIER</div></div>` : ""}</div>` : `<div data-picture-slot="contain" style="width: 100%; height: 300px; background: #DCE3E8; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 12px; font-weight: 600; letter-spacing: 2px; color: #4a5964"></div>`}
  </div>
  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · DOCUMENT CONFIDENTIEL · 02</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 44px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
  calcul: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 96px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION</div>
  </div>
  <div style="padding: 30px 56px 0; display: flex; flex-direction: column; gap: 18px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">03</div>
      <h1 style="margin: 6px 0 0; font-size: 36px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">COMMENT NOUS<br><span style="font-weight: 800; color: #D0143C">L'AVONS CALCULÉ</span></h1>
    </div>
    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #34434f">Comme expliqué lors de notre visite, nous avons comparé votre bien à des biens semblables vendus récemment près de chez vous, puis ajusté le prix selon les différences.</p>
    <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px"><div style="background: #F1F4F6; padding: 16px; display: flex; flex-direction: column; gap: 8px"><div style="width: 30px; height: 30px; border-radius: 50%; background: #D0143C; color: #fff; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center">1</div><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px">COMPARER</div><div style="font-size: 12px; line-height: 1.45; color: #34434f">Des biens proches, de même type et de taille similaire.</div></div><div style="background: #F1F4F6; padding: 16px; display: flex; flex-direction: column; gap: 8px"><div style="width: 30px; height: 30px; border-radius: 50%; background: #2E7A82; color: #fff; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center">2</div><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px">AJUSTER</div><div style="font-size: 12px; line-height: 1.45; color: #34434f">Plus ou moins cher selon l'état, l'étage, l'extérieur…</div></div><div style="background: #F1F4F6; padding: 16px; display: flex; flex-direction: column; gap: 8px"><div style="width: 30px; height: 30px; border-radius: 50%; background: #22313F; color: #fff; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center">3</div><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px">CONCLURE</div><div style="font-size: 12px; line-height: 1.45; color: #34434f">Nous retenons le prix le plus réaliste.</div></div></div>
    <div>
      <div style="display: grid; grid-template-columns: 2fr 1.2fr 0.8fr 0.6fr 1fr; gap: 12px; padding-bottom: 8px; border-bottom: 2px solid #22313F; font-size: 11px; font-weight: 700; letter-spacing: 1px; color: #2E7A82"><span>BIEN COMPARÉ</span><span>PRIX DE VENTE</span><span>SURFACE</span><span>PEB</span><span>PRIX / M²</span></div>
      ${refs.map(r => `<div style="display: grid; grid-template-columns: 2fr 1.2fr 0.8fr 0.6fr 1fr; gap: 12px; padding: 10px 0; border-bottom: 1px solid #DCE3E8; font-size: 13px"><span style="font-weight: 700">${E(r.adr || "")}</span><span>${eur(r.prix)}</span><span>${r.surf ? E(r.surf) + " m²" : ""}</span><span style="font-weight: 700">${E(r.peb && r.peb !== "?" ? r.peb : "")}</span><span>${eur(num(r.prix) / num(r.surf))}</span></div>`).join("")}
    </div>
    <div style="background: #D0143C; color: #fff; padding: 18px 24px; display: flex; justify-content: space-between; align-items: center"><span style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px">PRIX MOYEN AU M² DANS VOTRE SECTEUR</span><span style="font-size: 26px; font-weight: 800">${eur(moyenne)}</span></div>
    <div style="display: grid; grid-template-columns: 1fr; gap: 12px">
    <div style="background: #F1F4F6; padding: 18px 20px; display: flex; flex-direction: column; gap: 10px">
      <div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">VOTRE BIEN PAR RAPPORT À CES RÉFÉRENCES</div>
      <div style="font-size: 13px; line-height: 1.55; color: #34434f">${E(V.positionnement || "")}</div>
      <div style="font-size: 11px; line-height: 1.45; color: #4a5964">Nous avons le détail de chaque référence (photos, date, source) : demandez-le-nous. Nous vérifions ensuite ce prix par nos points de contrôle, page suivante.</div>
    </div>
    </div>
  </div>
  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · DOCUMENT CONFIDENTIEL · 03</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 44px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
  controles: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 96px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION</div>
  </div>
  <div style="padding: 30px 56px 0; display: flex; flex-direction: column; gap: 11px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">04</div>
      <h1 style="margin: 6px 0 0; font-size: 36px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">${ctrl.titre1}<br><span style="font-weight: 800; color: #D0143C">${ctrl.titre2}</span></h1>
    </div>
    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #34434f">Notre estimation repose d'abord sur les ventes comparables de la page précédente. Nous la vérifions ensuite sous d'autres angles, indépendants les uns des autres. Ces contrôles ne fixent pas le prix : ils confirment qu'il est réaliste.</p>
    <div style="background: #D0143C; color: #fff; padding: 14px 24px; display: flex; justify-content: space-between; align-items: center"><span style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px">NOTRE ESTIMATION</span><span style="font-size: 24px; font-weight: 800">${eur(V.v_marche)}</span></div>
    ${rdtOn ? `<div style="border: 1.5px solid #DCE3E8; padding: 13px 18px; display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 22px"><div style="display: flex; flex-direction: column; gap: 7px"><div style="display: flex; align-items: center; gap: 10px"><div style="width: 28px; height: 28px; border-radius: 50%; background: #2E7A82; color: #fff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex: none">${ctrl.num.rdt}</div><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px">LE RENDEMENT LOCATIF</div></div><div style="font-size: 12.5px; font-weight: 600; color: #22313F">Que paierait un investisseur, au vu des loyers du quartier ?</div><div style="font-size: 11.5px; line-height: 1.5; color: #34434f">Loyer annuel divisé par le rendement brut du secteur (avant charges, précompte et vide locatif). ${E(rdtConclusion)}</div></div><div style="display: flex; flex-direction: column; gap: 6px"><div style="align-self: flex-end; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; padding: 4px 10px; color: #fff; background: ${ctrl.rdt.c}">${ctrl.rdt.t}</div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Loyer estimé</span><span style="font-weight: 700; color: #22313F; text-align: right">${eur(V.loyer_min)} à ${eur(V.loyer_max)}/mois</span></div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Rendement brut du secteur</span><span style="font-weight: 700; color: #22313F; text-align: right">${E(V.rdt_min || "—")} à ${E(V.rdt_max || "—")} %</span></div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Valeur indiquée</span><span style="font-weight: 800; color: #D0143C; text-align: right">${eur(rdtBas)} à ${eur(rdtHaut)}</span></div></div></div>` : ""}
    ${achatOn ? `<div style="border: 1.5px solid #DCE3E8; padding: 13px 18px; display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 22px"><div style="display: flex; flex-direction: column; gap: 7px"><div style="display: flex; align-items: center; gap: 10px"><div style="width: 28px; height: 28px; border-radius: 50%; background: #22313F; color: #fff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex: none">${ctrl.num.achat}</div><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px">LA CAPACITÉ D'ACHAT</div></div><div style="font-size: 12.5px; font-weight: 600; color: #22313F">Un acheteur peut-il financer ce prix ?</div><div style="font-size: 11.5px; line-height: 1.5; color: #34434f">Mensualité sur ${E(achat.duree)} ans à ${E(achat.taux)} % avec ${E(achat.apportPct)} % d'apport, frais d'achat compris, abattement bruxellois appliqué s'il est possible. Une banque limite en général la mensualité au tiers du revenu net. C'est un repère : il vérifie que le prix affiché reste accessible aux acheteurs du secteur.</div></div><div style="display: flex; flex-direction: column; gap: 6px"><div style="align-self: flex-end; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; padding: 4px 10px; color: #22313F; background: #E3E9ED">REPÈRE</div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Prix affiché conseillé</span><span style="font-weight: 700; color: #22313F; text-align: right">${eur(V.v_presentation)}</span></div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Mensualité estimée</span><span style="font-weight: 700; color: #22313F; text-align: right">${eur(achat.mensualite)}/mois</span></div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Revenu net nécessaire</span><span style="font-weight: 800; color: #D0143C; text-align: right">${eur(achat.revenu)}/mois</span></div></div></div>` : ""}
    ${ctrl.pvOn ? `<div style="border: 1.5px solid #DCE3E8; padding: 13px 18px; display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 22px"><div style="display: flex; flex-direction: column; gap: 7px"><div style="display: flex; align-items: center; gap: 10px"><div style="width: 28px; height: 28px; border-radius: 50%; background: #D0143C; color: #fff; font-weight: 700; font-size: 13px; display: flex; align-items: center; justify-content: center; flex: none">${ctrl.num.pv}</div><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px">L'ÉVOLUTION DEPUIS L'ACHAT</div></div><div style="font-size: 12.5px; font-weight: 600; color: #22313F">Que donne votre prix d'achat, augmenté de l'évolution du marché ?</div><div style="font-size: 11.5px; line-height: 1.5; color: #34434f">${ctrl.pvOk ? `Prix d'achat et travaux, augmentés de ${E(ctrl.pvMin)} à ${E(ctrl.pvMax)} % par an pendant ${ctrl.ans} an${ctrl.ans > 1 ? "s" : ""}. Le marché n'évolue pas de façon régulière : c'est une fourchette, plus large quand l'achat est ancien. ${E(ctrl.pvConclusion)}` : `Votre prix d'achat ne nous a pas été communiqué. C'est une donnée factuelle, comme les ventes du quartier : avec lui, nous pourrions vérifier notre estimation sous un angle de plus.`}</div></div><div style="display: flex; flex-direction: column; gap: 6px"><div style="align-self: flex-end; font-size: 10px; font-weight: 800; letter-spacing: 1.5px; padding: 4px 10px; color: #fff; background: ${ctrl.pv.c}">${ctrl.pv.t}</div>${ctrl.pvOk ? `<div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Prix d'achat (${E(ctrl.annee)})</span><span style="font-weight: 700; color: #22313F; text-align: right">${eur(ctrl.prixAchat)}</span></div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Travaux déclarés</span><span style="font-weight: 700; color: #22313F; text-align: right">${ctrl.travaux > 0 ? eur(ctrl.travaux) : "—"}</span></div><div style="display: flex; justify-content: space-between; gap: 8px; font-size: 12px; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px"><span>Valeur indiquée</span><span style="font-weight: 800; color: #D0143C; text-align: right">${eur(ctrl.pvBas)} à ${eur(ctrl.pvHaut)}</span></div>` : `<div style="font-size: 12px; color: #4a5964; border-bottom: 1px solid #DCE3E8; padding-bottom: 5px">Non communiqué</div>`}</div></div>` : ""}
    ${ctrl.conclusion ? `<div style="background: #22313F; color: #fff; padding: 12px 20px; font-size: 12.5px; line-height: 1.45"><b>${E(ctrl.conclusion)}</b> La comparaison avec les ventes récentes reste la base de notre estimation ; les contrôles servent à la vérifier.</div>` : ""}
  </div>
  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · DOCUMENT CONFIDENTIEL · 04</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 44px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
  choisir: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 96px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION</div>
  </div>
  <div style="padding: 34px 56px 0; display: flex; flex-direction: column; gap: 22px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">${ctrl.on ? "05" : "04"}</div>
      <h1 style="margin: 6px 0 0; font-size: 36px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">L'ESTIMATION,<br><span style="font-weight: 800; color: #D0143C">PAS LE SEUL CRITÈRE</span></h1>
    </div>
    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #34434f">Une estimation fixe un point de départ. Mais ce n'est pas elle qui vend votre bien, et ce n'est pas elle qui devrait décider de votre agence.</p>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 24px"><div style="border-top: 3px solid #D0143C; padding-top: 12px"><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px"><span style="color: #D0143C">1</span>  UNE OPINION, PAS UNE PROMESSE</div><div style="font-size: 12.5px; line-height: 1.5; color: #34434f; margin-top: 6px">Une agence estime, mais ce sont les acheteurs qui fixent le prix final.</div></div><div style="border-top: 3px solid #D0143C; padding-top: 12px"><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px"><span style="color: #D0143C">2</span>  MÉFIEZ-VOUS DU CHIFFRE LE PLUS HAUT</div><div style="font-size: 12.5px; line-height: 1.5; color: #34434f; margin-top: 6px">Un prix trop élevé fait durer la vente, puis il faut baisser. Le bien se vend souvent moins bien qu'avec un prix juste dès le départ.</div></div><div style="border-top: 3px solid #D0143C; padding-top: 12px"><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px"><span style="color: #D0143C">3</span>  CE QUI FAIT VENDRE</div><div style="font-size: 12.5px; line-height: 1.5; color: #34434f; margin-top: 6px">Des photos soignées, un plan du bien, une visite virtuelle, une annonce claire, une bonne diffusion, des visites filtrées et une négociation solide.</div></div><div style="border-top: 3px solid #D0143C; padding-top: 12px"><div style="font-size: 12px; font-weight: 800; letter-spacing: 1px"><span style="color: #D0143C">4</span>  UN PRIX, ÇA SE JUSTIFIE</div><div style="font-size: 12.5px; line-height: 1.5; color: #34434f; margin-top: 6px">Une bonne agence explique son chiffre avec des ventes réelles, comme nous venons de le faire.</div></div></div>
    <div style="background: #22313F; color: #fff; padding: 24px 26px; display: flex; flex-direction: column; gap: 12px">
      <div style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px">5 QUESTIONS À POSER À CHAQUE AGENCE</div>
      <div style="display: flex; gap: 12px; align-items: flex-start; font-size: 13px; line-height: 1.45"><span style="width: 16px; height: 16px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Sur quelles ventes réelles repose votre estimation ?</div><div style="display: flex; gap: 12px; align-items: flex-start; font-size: 13px; line-height: 1.45"><span style="width: 16px; height: 16px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Que ferez-vous concrètement pour vendre mon bien ?</div><div style="display: flex; gap: 12px; align-items: flex-start; font-size: 13px; line-height: 1.45"><span style="width: 16px; height: 16px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Qui s'occupe de mon dossier au quotidien ?</div><div style="display: flex; gap: 12px; align-items: flex-start; font-size: 13px; line-height: 1.45"><span style="width: 16px; height: 16px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Quels sont vos honoraires et la durée du mandat ?</div><div style="display: flex; gap: 12px; align-items: flex-start; font-size: 13px; line-height: 1.45"><span style="width: 16px; height: 16px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>À quelle fréquence me tiendrez-vous informé ?</div>
    </div>
    <div style="display: flex; gap: 18px; align-items: center"><div style="font-family: Caveat, cursive; font-size: 30px; color: #D0143C; line-height: 1; flex: none">Notre conseil</div><div style="font-size: 13px; line-height: 1.5; color: #34434f">Choisissez l'agence qui explique clairement sa méthode et s'engage sur un plan d'action, pas celle qui annonce le chiffre le plus flatteur.</div></div>
  </div>
  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · DOCUMENT CONFIDENTIEL · ${ctrl.on ? "05" : "04"}</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 44px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
  agence: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 96px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION</div>
  </div>
  <div style="padding: 34px 56px 0; display: flex; flex-direction: column; gap: 22px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">${ctrl.on ? "06" : "05"}</div>
      <h1 style="margin: 6px 0 0; font-size: 36px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">QUI<br><span style="font-weight: 800; color: #D0143C">SOMMES-NOUS ?</span></h1>
    </div>
    <div style="display: grid; grid-template-columns: 1.1fr 1fr; gap: 20px; align-items: center">
      <img src="facade.jpg" alt="La vitrine de l'agence Viabilis Immo, chaussée d'Alsemberg" style="width: 100%; height: 200px; object-fit: cover; display: block">
      <div style="font-size: 13px; line-height: 1.6; color: #34434f">Depuis 2006, Viabilis Immo accompagne vendeurs et acquéreurs dans l'immobilier résidentiel bruxellois. Depuis 2020, notre agence vous accueille près de la place Albert, à Saint-Gilles. Un agent dédié suit chaque projet, du premier rendez-vous jusqu'à l'acte.</div>
    </div>
    <div>
      <div style="font-size: 12px; font-weight: 800; letter-spacing: 1.5px; margin-bottom: 12px">L'ÉQUIPE QUI S'OCCUPERA DE VOTRE BIEN</div>
      <div style="display: grid; grid-template-columns: repeat(${Math.max(4, T.length)}, minmax(0, 1fr)); gap: 14px">${T.map(a => `<div style="display: flex; flex-direction: column; gap: 8px; align-items: center; text-align: center"><div style="width: 100%; aspect-ratio: 1 / 1; border-radius: 50%; border: 2px solid #DCE3E8; box-sizing: border-box; background: #F7F7F7; overflow: hidden">${a.photo ? `<img src="${a.photo}" alt="" style="width: 100%; height: 100%; object-fit: cover; object-position: 50% 18%; mix-blend-mode: multiply; display: block">` : ""}</div><div style="font-size: 13px; font-weight: 700">${E(a.nom)}</div><div style="font-size: 10px; font-weight: 700; letter-spacing: 1px; color: #2E7A82">${E((a.fonction || "Agent immobilier").toUpperCase())}</div></div>`).join("")}</div>
    </div>
    <div>
      <div style="font-size: 12px; font-weight: 800; letter-spacing: 1.5px; margin-bottom: 12px">COMPRIS DANS NOTRE ACCOMPAGNEMENT</div>
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px"><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">PHOTO PROFESSIONNELLE SYSTÈME NODALVIEW</div><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">PLAN 2D</div><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">VISITE VIRTUELLE</div><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">VIDÉO</div><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">HOME STAGING</div><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">CAMPAGNE E-MAIL CIBLÉE</div><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">RÉSEAUX SOCIAUX, MÉDIAS ET SITE WEB</div><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">DISPONIBILITÉ 7J/7<br><span style="font-size: 9.5px; font-weight: 600; color: #4a5964">(RÉPONDEUR IA, PRISE DE RENDEZ-VOUS EN LIGNE)</span></div><div style="border: 1.5px solid #DCE3E8; padding: 10px 8px; text-align: center; font-size: 11px; font-weight: 700; letter-spacing: 0.5px">ACCOMPAGNEMENT JURIDIQUE ET CONSEILS FINANCIERS</div></div>
    </div>
    <div style="background: #D0143C; color: #fff; padding: 16px 22px; display: flex; gap: 18px; align-items: center"><div style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px; flex: none">NOS VALEURS</div><div style="font-size: 14px; font-weight: 600">Proactivité · Dynamisme · Communication · Transparence</div></div>
  </div>
  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · DOCUMENT CONFIDENTIEL · ${ctrl.on ? "06" : "05"}</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 44px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
  vendre: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 96px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION</div>
  </div>
  <div style="padding: 34px 56px 0; display: flex; flex-direction: column; gap: 22px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">${ctrl.on ? "07" : "06"}</div>
      <h1 style="margin: 6px 0 0; font-size: 36px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">ET SI NOUS VENDIONS<br><span style="font-weight: 800; color: #D0143C">VOTRE BIEN ENSEMBLE ?</span></h1>
    </div>
    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #34434f">Vous connaissez maintenant la valeur de votre bien et la façon dont nous l'avons établie. Voici comment nous le vendrions.</p>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 26px"><div style="display: flex; gap: 14px; align-items: flex-start"><div style="width: 32px; height: 32px; border-radius: 50%; background: #D0143C; color: #fff; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center; flex: none">1</div><div><div style="font-size: 13px; font-weight: 800; letter-spacing: 1px">ON PRÉPARE</div><div style="font-size: 13px; line-height: 1.5; color: #34434f; margin-top: 3px">Documents, photos professionnelles, plan 2D, visite virtuelle et annonce soignée.</div></div></div><div style="display: flex; gap: 14px; align-items: flex-start"><div style="width: 32px; height: 32px; border-radius: 50%; background: #D0143C; color: #fff; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center; flex: none">2</div><div><div style="font-size: 13px; font-weight: 800; letter-spacing: 1px">ON DIFFUSE</div><div style="font-size: 13px; line-height: 1.5; color: #34434f; margin-top: 3px">Portails, réseaux sociaux et acquéreurs déjà en recherche chez nous.</div></div></div><div style="display: flex; gap: 14px; align-items: flex-start"><div style="width: 32px; height: 32px; border-radius: 50%; background: #D0143C; color: #fff; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center; flex: none">3</div><div><div style="font-size: 13px; font-weight: 800; letter-spacing: 1px">ON FAIT VISITER</div><div style="font-size: 13px; line-height: 1.5; color: #34434f; margin-top: 3px">Nous organisons et filtrons les visites, et vous tenons informé.</div></div></div><div style="display: flex; gap: 14px; align-items: flex-start"><div style="width: 32px; height: 32px; border-radius: 50%; background: #D0143C; color: #fff; font-weight: 700; font-size: 14px; display: flex; align-items: center; justify-content: center; flex: none">4</div><div><div style="font-size: 13px; font-weight: 800; letter-spacing: 1px">ON NÉGOCIE ET ON SIGNE</div><div style="font-size: 13px; line-height: 1.5; color: #34434f; margin-top: 3px">Nous défendons votre dossier et nous facilitons la vente. Accompagnement de nos clients jusqu'à l'acte authentique de vente.</div></div></div></div>
    <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px">
      <div style="background: #F1F4F6; padding: 18px"><div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">PRIX DE LANCEMENT</div><div style="font-size: 20px; font-weight: 800; margin-top: 6px">${eur(V.v_presentation)}</div></div>
      <div style="background: #F1F4F6; padding: 18px"><div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">DÉLAI PROBABLE</div><div style="font-size: 20px; font-weight: 800; margin-top: 6px">${E(V.delai || "2 à 4 mois")}</div></div>
      <div style="background: #F1F4F6; padding: 18px"><div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">NOS HONORAIRES</div><div style="font-size: 20px; font-weight: 800; margin-top: 6px">3 % + TVA (21 %)</div></div>
    </div>
    <div style="background: #22313F; color: #fff; padding: 26px 28px; display: flex; flex-direction: column; gap: 10px">
      <div style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px">LA PROCHAINE ÉTAPE</div>
      <div style="font-size: 14px; line-height: 1.6">Si notre approche vous convient, nous pouvons parcourir ensemble la convention de vente aujourd'hui, point par point, et répondre à toutes vos questions. Vous pouvez aussi l'emporter pour y réfléchir.</div>
      <div style="font-family: Caveat, cursive; font-size: 30px; color: #ffffff; line-height: 1.1; margin-top: 4px">Merci pour votre confiance.</div>
    </div>
    <div style="display: flex; justify-content: space-between; align-items: flex-end; border-top: 2px solid #22313F; padding-top: 14px">
      <div style="font-size: 13px; line-height: 1.6"><div style="font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #2E7A82">VOTRE AGENT</div>${E(A.nom)}${A.ipi ? " · Agent immobilier IPI n° " + E(A.ipi) : ""}<br>${[A.gsm, A.email].filter(Boolean).map(E).join(" · ")}</div>
      <div style="font-size: 12px; line-height: 1.6; text-align: right; color: #4a5964">Estimation établie le ${dateFr(dateEstim)} :<br>une opinion professionnelle, sans garantie de prix ni de délai.</div>
    </div>
  </div>
  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · DOCUMENT CONFIDENTIEL · ${ctrl.on ? "07" : "06"}</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 44px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
  methode: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 112px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION · ÉTAPE 1</div>
  </div>

  <div style="padding: 36px 56px 0; display: flex; flex-direction: column; gap: 22px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">01</div>
      <h1 style="margin: 6px 0 0; font-size: 38px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">COMMENT NOUS ESTIMONS<br><span style="font-weight: 800; color: #D0143C">VOTRE BIEN</span></h1>
    </div>

    <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #34434f">Merci pour votre accueil. Aujourd'hui, nous avons visité votre bien et relevé les informations utiles. Voici comment nous allons maintenant déterminer sa valeur, avec une méthode que vous pourrez vérifier vous-même.</p>

    <div style="font-family: Caveat, cursive; font-size: 30px; color: #D0143C; line-height: 1">Une valeur argumentée, pas un chiffre au hasard.</div>

    <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px">
      <div style="background: #F1F4F6; padding: 20px 18px; display: flex; flex-direction: column; gap: 10px">
        <div style="width: 34px; height: 34px; border-radius: 50%; background: #D0143C; color: #fff; font-weight: 700; font-size: 15px; display: flex; align-items: center; justify-content: center">1</div>
        <div style="font-size: 13px; font-weight: 800; letter-spacing: 1px">COMPARER</div>
        <div style="font-size: 13px; line-height: 1.5; color: #34434f">Nous sélectionnons des biens semblables au vôtre (type, surface, quartier) réellement vendus récemment, et pas seulement des annonces.</div>
      </div>
      <div style="background: #F1F4F6; padding: 20px 18px; display: flex; flex-direction: column; gap: 10px">
        <div style="width: 34px; height: 34px; border-radius: 50%; background: #2E7A82; color: #fff; font-weight: 700; font-size: 15px; display: flex; align-items: center; justify-content: center">2</div>
        <div style="font-size: 13px; font-weight: 800; letter-spacing: 1px">AJUSTER</div>
        <div style="font-size: 13px; line-height: 1.5; color: #34434f">Chaque différence compte : état, étage, luminosité, extérieur, PEB, travaux à prévoir. Nous corrigeons le prix en conséquence.</div>
      </div>
      <div style="background: #F1F4F6; padding: 20px 18px; display: flex; flex-direction: column; gap: 10px">
        <div style="width: 34px; height: 34px; border-radius: 50%; background: #22313F; color: #fff; font-weight: 700; font-size: 15px; display: flex; align-items: center; justify-content: center">3</div>
        <div style="font-size: 13px; font-weight: 800; letter-spacing: 1px">CONCLURE</div>
        <div style="font-size: 13px; line-height: 1.5; color: #34434f">Nous retenons une valeur réaliste, une fourchette de prix et un prix d'affichage conseillé.</div>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px">
      <div style="background: #22313F; color: #ffffff; padding: 22px 22px 20px">
        <div style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px; margin-bottom: 14px">CE QUE NOUS AVONS RELEVÉ AUJOURD'HUI</div>
        <div style="display: flex; flex-direction: column; gap: 9px; font-size: 13px; line-height: 1.4">
          <div style="display: flex; gap: 10px; align-items: flex-start"><span style="width: 14px; height: 14px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Les surfaces et les mesures</div>
          <div style="display: flex; gap: 10px; align-items: flex-start"><span style="width: 14px; height: 14px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>L'état général et les équipements</div>
          <div style="display: flex; gap: 10px; align-items: flex-start"><span style="width: 14px; height: 14px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Les atouts de votre bien</div>
          <div style="display: flex; gap: 10px; align-items: flex-start"><span style="width: 14px; height: 14px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Les points qui peuvent peser sur le prix</div>
          <div style="display: flex; gap: 10px; align-items: flex-start"><span style="width: 14px; height: 14px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Les documents à rassembler (PEB, titre, copropriété…)</div>
          <div style="display: flex; gap: 10px; align-items: flex-start"><span style="width: 14px; height: 14px; border: 1.5px solid #ffffff; flex: none; margin-top: 1px"></span>Votre prix d'achat, son année et les travaux réalisés</div>
        </div>
      </div>
      <div style="background: #2E7A82; color: #ffffff; padding: 22px 22px 20px">
        <div style="font-size: 12px; font-weight: 700; letter-spacing: 1.5px; margin-bottom: 14px">POURQUOI PAS UNE ESTIMATION EN LIGNE ?</div>
        <div style="font-size: 13px; line-height: 1.55">Un outil en ligne ne voit ni la lumière, ni la vue, ni l'état de la cuisine, ni le calme de la rue. C'est pour cela que nous venons sur place : ces détails font souvent la différence de prix.</div>
      </div>
    </div>

    <div style="border-top: 2px solid #22313F; padding-top: 16px; display: flex; justify-content: space-between; align-items: flex-end; gap: 24px">
      <div style="font-size: 13px; line-height: 1.55; color: #34434f; max-width: 470px">Nous vérifions ensuite ce prix par trois contrôles : le rendement locatif, la capacité d'achat d'un acquéreur et l'évolution depuis votre achat. Votre prix d'achat est une donnée factuelle, comme les ventes du quartier : il nous aide à confirmer que le prix est réaliste. Il reste confidentiel.</div>
      <div style="font-size: 12px; font-weight: 700; letter-spacing: 1px; color: #D0143C; text-align: right">SUITE AU VERSO →</div>
    </div>
  </div>

  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · CHAUSSÉE D'ALSEMBERG 127 · 1060 SAINT-GILLES</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 44px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
  invitation: (d) => { const { V, A, T, P, refs, dateEstim, validite, moyenne, repere, rdtBas, rdtHaut, rdtConclusion, rdtOn, achat, achatOn, ctrl, adresseComplete } = d; return `<div style="width: 794px; height: 1123px; box-sizing: border-box; position: relative; overflow: hidden; background: #ffffff; font-family: Montserrat, sans-serif; color: #22313F">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 40px 56px 0">
    <img src="logo.png" alt="Viabilis Immo" style="width: 112px; height: auto; display: block">
    <div style="font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #2E7A82">VOTRE ESTIMATION · ÉTAPE 2</div>
  </div>

  <div style="padding: 36px 56px 0; display: flex; flex-direction: column; gap: 22px">
    <div>
      <div style="font-size: 13px; font-weight: 700; color: #D0143C; letter-spacing: 1px">02</div>
      <h1 style="margin: 6px 0 0; font-size: 38px; line-height: 1.12; font-weight: 500; letter-spacing: 0.5px">PARLONS DE<br><span style="font-weight: 800; color: #D0143C">VOTRE ESTIMATION</span></h1>
    </div>

    <p style="margin: 0; font-size: 15px; line-height: 1.6; color: #34434f">Une valeur se comprend mieux quand on peut la discuter. Nous vous invitons à notre agence pour vous présenter votre estimation, et surtout les biens de comparaison qui l'appuient.</p>

    <div style="background: #ffffff; border: 2px solid #D0143C; color: #22313F; padding: 24px 28px; display: flex; flex-direction: column; gap: 16px">
      <div style="font-size: 12px; font-weight: 700; letter-spacing: 2px; color: #D0143C">VOTRE RENDEZ-VOUS À L'AGENCE</div>
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px">
        <div><div style="font-size: 11px; font-weight: 600; letter-spacing: 1px; color: #4a5964">DATE</div><div style="border-bottom: 1.5px solid #22313F; height: 34px"></div></div>
        <div><div style="font-size: 11px; font-weight: 600; letter-spacing: 1px; color: #4a5964">HEURE</div><div style="border-bottom: 1.5px solid #22313F; height: 34px"></div></div>
        <div><div style="font-size: 11px; font-weight: 600; letter-spacing: 1px; color: #4a5964">AVEC</div><div style="border-bottom: 1.5px solid #22313F; height: 34px"></div></div>
      </div>
      <div style="font-size: 12px; line-height: 1.5; color: #34434f">Comptez environ 30 à 45 minutes. Un empêchement ? Appelez-nous au +32 2 646 5000.</div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; align-items: start">
      <div>
        <div style="font-size: 12px; font-weight: 800; letter-spacing: 1.5px; margin-bottom: 14px">CE QUE NOUS VOUS MONTRERONS</div>
        <div style="display: flex; flex-direction: column; gap: 12px; font-size: 13px; line-height: 1.45; color: #34434f">
          <div style="display: flex; gap: 10px"><span style="color: #D0143C; font-weight: 800">—</span><span>La valeur estimée de votre bien et une fourchette réaliste</span></div>
          <div style="display: flex; gap: 10px"><span style="color: #D0143C; font-weight: 800">—</span><span>Les biens comparés : où ils sont, à quel prix ils se sont vendus</span></div>
          <div style="display: flex; gap: 10px"><span style="color: #D0143C; font-weight: 800">—</span><span>Le prix d'affichage que nous conseillons et le délai probable</span></div>
          <div style="display: flex; gap: 10px"><span style="color: #D0143C; font-weight: 800">—</span><span>Si vous le souhaitez, notre plan pour vendre votre bien</span></div>
        </div>
      </div>
      <img src="facade.jpg" alt="La vitrine de l'agence Viabilis Immo, chaussée d'Alsemberg" style="width: 100%; height: 190px; object-fit: cover; display: block">
    </div>

    <div style="background: #F1F4F6; padding: 18px 22px; display: flex; gap: 20px; align-items: center">
      <div style="font-family: Caveat, cursive; font-size: 30px; color: #D0143C; line-height: 1; flex: none">Sans engagement</div>
      <div style="font-size: 13px; line-height: 1.5; color: #34434f">L'estimation vous est offerte, que vous nous confiiez la vente ou non. Venez avec vos questions : nous prendrons le temps d'y répondre.</div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; border-top: 2px solid #22313F; padding-top: 16px">
      <div style="font-size: 13px; line-height: 1.6"><div style="font-weight: 800; letter-spacing: 1px; font-size: 12px; margin-bottom: 4px">L'AGENCE</div>Chaussée d'Alsemberg 127<br>1060 Saint-Gilles, près de la place Albert</div>
      <div style="font-size: 13px; line-height: 1.6"><div style="font-weight: 800; letter-spacing: 1px; font-size: 12px; margin-bottom: 4px">NOUS JOINDRE</div>+32 2 646 5000<br>hello@viabilis.be</div>
    </div>
  </div>

  <div style="position: absolute; left: 56px; bottom: 30px; font-size: 10px; font-weight: 600; letter-spacing: 1.5px; color: #5a6873">VIABILIS IMMO · VOTRE IMMOBILIER VALORISÉ</div>
  <div style="position: absolute; right: 0; bottom: 0; width: 420px; height: 82px; background: #22313F; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></div>
  <div style="position: absolute; right: 44px; bottom: 26px; font-size: 13px; font-weight: 600; letter-spacing: 3px; color: #ffffff">WWW.VIABILIS.BE</div>
</div>`; },
};
return {
  rapport: (V, A, T, P) => { const d = donnees(V, A, T, P); return ['couverture', 'valeur', 'bien', 'calcul', d.ctrl.on && 'controles', 'choisir', 'agence', 'vendre'].filter(Boolean).map(k => PAGES[k](d)); },
  premierRdv: () => { const d = donnees({}, {}, [], {}); return ['methode', 'invitation'].map(k => PAGES[k](d)); }
};
})();
