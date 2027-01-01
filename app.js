'use strict';
/* Fiche de visite Viabilis — écran (aucune donnée de client dans ce dépôt).
   Les fiches sont gardées dans le téléphone (IndexedDB) et envoyées au moteur privé (Apps Script) dès que le réseau le permet. */
(function () {
const CLE = 'estimation_viabilis_cle', ETAT = 'estimation_viabilis_etat', AGENTS = 'estimation_viabilis_agents', BASE = 'estimation-viabilis';
const ETATS = ['Neuf', 'Bon', 'Moyen', 'Vétuste', 'Non vérifié'];
const ORIENT = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
const PEB = ['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'];
const range = { lire: c => { try { return localStorage.getItem(c); } catch (e) { return null; } }, ecrire: (c, v) => { try { localStorage.setItem(c, v); } catch (e) {} } };

/* ---------- Questions ---------- */
const S = [
 {t:'Le dossier',w:'visite',q:[
  {k:'agent',l:'Agent',ty:'chips',o:'AGENTS'},
  {k:'date_visite',l:'Date de la visite',ty:'date'},
  {k:'titre',l:'Titre',ty:'chips',o:['Madame','Monsieur','Madame, Monsieur']},
  {k:'nom',l:'Nom du propriétaire',ty:'text'},
  {k:'email',l:'E-mail du propriétaire',ty:'email'},
  {k:'tel',l:'Téléphone du propriétaire',ty:'tel'}]},
 {t:'Le bien',w:'visite',q:[
  {k:'adresse',l:'Adresse (rue et numéro)',ty:'text',rap:1},
  {ty:'row',q:[{k:'cp',l:'Code postal',ty:'num'},{k:'commune',l:'Commune',ty:'text'}]},
  {ty:'geo'},
  {k:'type',l:'Type de bien',ty:'chips',o:['Appartement','Rez-de-chaussée','Studio','Maison','Maison mixte','Villa','Immeuble','Commerce','Entrepôt'],rap:1},
  {k:'affectation',l:'Affectation',ty:'chips',o:['Logement','Commerce','Industrie','Atelier']},
  {k:'facades',l:'Nombre de façades',ty:'chips',o:['2','3','4']},
  {k:'chambres',l:'Chambres',ty:'stepper',rap:1},
  {ty:'row',q:[{k:'etage',l:'Étage du bien',ty:'num'},{k:'nb_etages',l:"Nombre d'étages",ty:'num'}]},
  {ty:'row',q:[{k:'surface',l:'Surface habitable',ty:'num',u:'m²',rap:1},{k:'terrain',l:'Terrain',ty:'num',u:'m²'}]},
  {k:'exterieur',l:'Surface extérieure (terrasse, jardin)',ty:'num',u:'m²'},
  {ty:'row',q:[{k:'annee_constr',l:'Année de construction',ty:'num'},{k:'annee_reno',l:'Année de rénovation',ty:'num'}]},
  {k:'annee_acq',l:"Année d'acquisition",ty:'num'},
  {k:'descriptif',l:'Descriptif sommaire',ty:'area'}]},
 {t:'Énergie et technique',w:'visite',q:[
  {k:'peb',l:'PEB',ty:'chips',o:PEB,cls:'peb',rap:1},
  {k:'peb_src',l:'Source du PEB',ty:'chips',o:['Certificat existant',"Estimé par l'agent"],rap:1},
  {k:'chauffage',l:'Chauffage',ty:'chips',o:['Chaudière indiv. gaz','Chaudière collective + calorimètres','Convecteurs gaz','Électrique','Cogénération','Mazout','Pompe à chaleur','Autre']},
  {k:'radiateurs',l:'Radiateurs',ty:'chips',o:['Tôle','Fonte','Autre']},
  {k:'chassis',l:'Châssis',ty:'chips',o:['PVC double','Bois double','Bois simple','Alu','Mélange','Autre']},
  {k:'elec',l:'Électricité (certificat)',ty:'chips',o:['Conforme RGIE','Non conforme','Non vérifié']},
  {k:'toit_iso',l:'Toiture isolée',ty:'chips',o:['Oui','Non','Non vérifié']},
  {k:'isolation',l:'Isolation du bâtiment',ty:'chips',o:['Basse','Moyenne','Haute']},
  {k:'humidite',l:'Humidité',ty:'chips',o:['Non','Oui']},
  {k:'decharge',l:'Décharges',ty:'chips',o:['PVC','Grès','Plomb','Divers','Non vérifié']},
  {k:'ascenseur',l:'Ascenseur',ty:'chips',o:["Pas d'ascenseur",'Oui, conforme','Oui, non conforme','Oui, non vérifié']},
  {k:'sols_analyse',l:'Analyse des sols',ty:'chips',o:['Oui','Non','Dispensé (appartement)']}]},
 {t:'État et confort',w:'visite',q:[
  {k:'etats',l:'État des éléments',ty:'grid',rows:['Toiture','Corniches, gouttières','Façade','Chaudière','Châssis','Radiateurs','Électricité','Murs','Sanitaires','Cuisine']},
  {k:'etat_general',l:'État général du bien',ty:'chips',o:['Neuf','Bon – qualité supérieure','Bon – qualité standard','À rafraîchir','À rénover']},
  {k:'cuisine_eq',l:'Cuisine',ty:'chips',o:['Full équipée','Semi-équipée','Non équipée','Pas de cuisine']},
  {k:'sols',l:'Type de sols',ty:'text'},
  {k:'luminosite',l:'Luminosité',ty:'chips',o:['Lumineux','Peu lumineux']},
  {k:'vue',l:'Vue',ty:'chips',o:['Vis-à-vis','Dégagée','Exceptionnelle','Pas de vue']},
  {k:'or_sejour',l:'Orientation du séjour',ty:'chips',o:ORIENT},
  {k:'or_ext',l:'Orientation jardin / terrasse',ty:'chips',o:ORIENT},
  {k:'confort',l:'Confort',ty:'chips',o:['Élevé','Standard','Faible']}]},
 {t:'Situation et administratif',w:'visite',q:[
  {k:'situation',l:'Situation',ty:'chips',o:['AAA – excellente','Bonne','Moyenne','Peu recherchée']},
  {k:'potentiel',l:'Potentiel de développement',ty:'chips',o:['Oui','Léger','Non']},
  {k:'urbanisme',l:'Infractions urbanistiques',ty:'chips',o:["Pas d'infraction (sous réserve)",'Remarques légères','Importantes','Infractions']},
  {ty:'row',q:[{k:'precompte',l:'Précompte / an',ty:'num',u:'€'},{k:'charges',l:'Charges / mois',ty:'num',u:'€'}]},
  {k:'occupation',l:'Occupation',ty:'chips',o:['Libre','Occupé par le propriétaire','Loué']},
  {k:'loyer_actuel',l:'Loyer actuel (si loué)',ty:'num',u:'€',s:'Sert aussi au contrôle par le rendement.'},
  {k:'bail',l:'Type de bail et échéance',ty:'text'},
  {k:'travaux',l:'Travaux faits et à faire (bien et copropriété)',ty:'area'}]},
 {t:'Le propriétaire',w:'visite',q:[
  {k:'prix_proprio',l:'Prix espéré par le propriétaire',ty:'num',u:'€',s:'Valeur donnée « à chaud », sans engagement.'},
  {ty:'row',q:[{k:'prix_achat',l:"Prix d'achat",ty:'num',u:'€',rap:1},{k:'annee_achat',l:"Année d'achat",ty:'num'}]},
  {k:'travaux_montant',l:"Travaux importants depuis l'achat (montant)",ty:'num',u:'€',s:"Donnée factuelle, confidentielle : elle sert au 3e point de contrôle du rapport. Vide = non communiqué."},
  {k:'motivation',l:'Motivation de la vente',ty:'chips',o:["Achat d'un autre bien",'Succession','Séparation','Mutation','Investissement','Autre']},
  {k:'delai_proprio',l:'Délai souhaité',ty:'chips',o:['Urgent','3 à 6 mois','Pas pressé']},
  {k:'agences',l:'Autres agences contactées',ty:'text'},
  {k:'remarques',l:'Remarques libres',ty:'area'},
  {ty:'note',l:"La visite est terminée ? Envoyez-la au bureau maintenant. Vous compléterez la comparaison et le rapport plus tard : il suffira de renvoyer la fiche."},
  {ty:'btn',id:'envoyer',l:'Fin de la visite : enregistrer et envoyer'}]},
 {t:'Comparaison',w:'bureau',q:[
  {k:'refs',ty:'refs'},
  {k:'positionnement',l:'Votre bien par rapport à ces références',ty:'area',rap:1,s:'Une phrase simple pour le client.'},
  {k:'rdt_on',l:'Afficher le contrôle par le rendement ?',ty:'chips',o:['Oui','Non'],rap:1},
  {ty:'row',q:[{k:'loyer_min',l:'Loyer estimé min',ty:'num',u:'€'},{k:'loyer_max',l:'Loyer estimé max',ty:'num',u:'€'}]},
  {ty:'row',q:[{k:'rdt_min',l:'Rendement brut min',ty:'num',u:'%'},{k:'rdt_max',l:'Rendement brut max',ty:'num',u:'%'}]},
  {ty:'rdt'},
  {k:'achat_on',l:'Afficher le contrôle par la capacité d\'achat ?',ty:'chips',o:['Oui','Non'],rap:1,s:"Mensualité d'un acquéreur au prix affiché et revenu nécessaire."},
  {ty:'row',q:[{k:'achat_apport',l:'Apport de l\'acquéreur',ty:'num',u:'%',s:'Vide = 20 %'},{k:'achat_taux',l:'Taux du crédit',ty:'num',u:'%',s:'Vide = 3,2 %'}]},
  {k:'pv_on',l:"Afficher le contrôle par l'évolution depuis l'achat ?",ty:'chips',o:['Oui','Non'],rap:1,s:"Prix d'achat + travaux, augmentés de 2 à 3 % par an. Sans prix d'achat, le rapport indique « non communiqué »."},
  {ty:'row',q:[{k:'pv_min',l:'Évolution min / an',ty:'num',u:'%',s:'Vide = 2 %'},{k:'pv_max',l:'Évolution max / an',ty:'num',u:'%',s:'Vide = 3 %'}]},
  {ty:'pv'}]},
 {t:'Le rapport',w:'bureau',q:[
  {ty:'btn',id:'voir',l:'Voir le rapport'},
  {k:'date_estim',l:"Date de l'estimation",ty:'date',rap:1,s:"Vide = date du jour. Le rapport est valable 3 mois."},
  {k:'photo',l:'Photo principale',ty:'photo',rap:1,s:'Choisissez-la parmi vos photos Nodalview.'},
  {k:'plan',l:'Plan du bien (ou 2e photo si maison / immeuble)',ty:'photo',rap:1},
  {ty:'row',q:[{k:'v_rapide',l:'Valeur rapide',ty:'num',u:'€',s:'= prix bas'},{k:'v_coeur',l:'Valeur coup de cœur',ty:'num',u:'€',s:'= prix haut'}]},
  {k:'v_marche',l:'Valeur du marché (valeur estimée)',ty:'num',u:'€',rap:1},
  {k:'v_presentation',l:'Prix de présentation (affiché)',ty:'num',u:'€',rap:1},
  {k:'delai',l:'Délai de vente probable',ty:'chips',o:['1 à 2 mois','2 à 4 mois','4 à 6 mois','+ de 6 mois'],rap:1},
  {k:'atout1',l:'Atout 1',ty:'text',rap:1},{k:'atout2',l:'Atout 2',ty:'text',rap:1},{k:'atout3',l:'Atout 3',ty:'text',rap:1},
  {k:'att1',l:"Point d'attention 1",ty:'text',rap:1},{k:'att2',l:"Point d'attention 2",ty:'text',rap:1},{k:'att3',l:"Point d'attention 3",ty:'text',rap:1},
  {k:'phrase_agent',l:'Votre phrase personnelle (facultatif)',ty:'area',rap:1,s:'Vide = votre phrase habituelle.'}]}
];

// Champs sans lesquels une fiche ne peut pas être envoyée (s = n° de la section)
const VERSION_APPLI = 22;
const OBLIGATOIRES = [{ k: 'agent', l: "l'agent", s: 0 }, { k: 'nom', l: 'le nom du propriétaire', s: 0 }, { k: 'adresse', l: "l'adresse du bien", s: 1 }, { k: 'commune', l: 'la commune', s: 1 }];

/* ---------- Stockage dans le téléphone (IndexedDB) ---------- */
let db = null;
function ouvrirBase() {
  return new Promise(ok => {
    try {
      const r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('dossiers', { keyPath: 'id' });
      r.onsuccess = () => { db = r.result; ok(); };
      r.onerror = () => ok();
    } catch (e) { ok(); }
  });
}
const tout = () => new Promise(ok => { if (!db) return ok([]); const r = db.transaction('dossiers').objectStore('dossiers').getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ok([]); });
const garder = d => new Promise(ok => { if (!db) return ok(); const t = db.transaction('dossiers', 'readwrite'); t.objectStore('dossiers').put(d); t.oncomplete = ok; t.onerror = ok; });
const effacer = id => new Promise(ok => { if (!db) return ok(); const t = db.transaction('dossiers', 'readwrite'); t.objectStore('dossiers').delete(id); t.oncomplete = ok; t.onerror = ok; });

/* ---------- Connexion au moteur : le lien personnel contient « identifiant.clé » ---------- */
let fiches = [], cle = null, etat = null, dossiers = [], cur = null, step = 0, view = 'home', ft = null, envoiEnCours = false, erreurEnvoi = '';
function lireCode(t) { const m = /([\w-]{30,})\.([0-9a-f]{40})\s*$/.exec(t || ''); return m && { s: m[1], k: m[2] }; }
async function appeler(action, d) {
  const r = await fetch('https://script.google.com/macros/s/' + cle.s + '/exec', { method: 'POST', body: JSON.stringify(Object.assign({ k: cle.k, action }, d || {})) });
  const j = await r.json();
  if (j.erreur) throw Object.assign(new Error(j.erreur), { metier: true });
  return j;
}
async function rafraichirEtat() {
  if (!online()) return;
  try { etat = await appeler('etat'); range.ecrire(ETAT, JSON.stringify(etat)); chargerAgents(); }
  catch (e) { if (e.metier && e.message === 'acces') { etat = null; range.ecrire(ETAT, ''); cle = null; range.ecrire(CLE, ''); view = 'login'; render(); } }
}

/* ---------- Fiches des agents (nom, IPI, GSM, photo, phrase) pour le rapport ---------- */
async function chargerAgents() {
  try { const r = await appeler('agents'); fiches = r.agents || []; range.ecrire(AGENTS, JSON.stringify(fiches)); } catch (e) {}
}

/* ---------- Rapport : les pages des maquettes, remplies avec la fiche ---------- */
let retourRapport = 'form';
function rapport() {
  const pages = cur === 'rdv1' ? RAPPORT.premierRdv() : RAPPORT.rapport(cur.v, fiches.find(a => a.nom === cur.v.agent) || { nom: cur.v.agent || '' }, fiches, { photo: cur.photos && cur.photos.photo && cur.photos.photo.data, plan: cur.photos && cur.photos.plan && cur.photos.plan.data, carte: cur.carte && cur.carte.data });
  const f = Math.min(1, (Math.min(window.innerWidth, 900) - 24) / 794);
  return '<div class="barre"><button class="b1" id="retour">← Retour</button><button class="b2" id="pdf">Créer le PDF</button></div>' +
    '<div class="info ecran">« Créer le PDF » fabrique le document : vous pouvez ensuite l\'enregistrer, l\'envoyer par e-mail ou l\'imprimer. <button class="del" id="imprimer">Imprimer directement</button></div>' +
    '<div id="pages">' + pages.map(p => '<div class="feuille" style="height:' + Math.round(1123 * f) + 'px"><div class="pg" style="transform:scale(' + f + ')">' + p + '</div></div>').join('') + '</div>';
}
/* PDF fabriqué dans le téléphone : chaque page est photographiée en haute définition, puis assemblée */
function chargerScript(src) { return new Promise((ok, ko) => { if (document.querySelector('script[src="' + src + '"]')) return ok(); const x = document.createElement('script'); x.src = src; x.onload = ok; x.onerror = ko; document.head.appendChild(x); }); }
function nomPdf() { return (cur === 'rdv1' ? 'Viabilis - Notre methode d estimation' : 'Estimation Viabilis - ' + (cur.v.adresse || 'bien') + (cur.v.commune ? ' ' + cur.v.commune : '')).replace(/[^\w\u00C0-\u017F .-]/g, '') + '.pdf'; }
async function creerPdf() {
  const voile = document.createElement('div'); voile.className = 'attente'; voile.textContent = 'Création du PDF…'; document.body.appendChild(voile);
  const zone = document.createElement('div'); zone.id = 'rendu'; document.body.appendChild(zone);
  try {
    await Promise.all([chargerScript('vendor/html-to-image.js'), chargerScript('vendor/jspdf.umd.min.js')]);
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const pages = [...document.querySelectorAll('#pages .pg')];
    const doc = new jspdf.jsPDF({ orientation: 'p', unit: 'mm', format: 'a4', compress: true });
    for (let i = 0; i < pages.length; i++) {
      voile.textContent = 'Création du PDF… page ' + (i + 1) + ' / ' + pages.length;
      zone.innerHTML = pages[i].innerHTML;
      const n = zone.firstElementChild, o = { width: 794, height: 1123, pixelRatio: 2, quality: 0.9, backgroundColor: '#ffffff' };
      await htmlToImage.toJpeg(n, o); // Safari : le premier passage charge les images
      const img = await htmlToImage.toJpeg(n, o);
      if (i) doc.addPage();
      doc.addImage(img, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }
    const blob = doc.output('blob'), nom = nomPdf(), f = new File([blob], nom, { type: 'application/pdf' });
    zone.remove();
    let copie = '';
    if (cur !== 'rdv1' && cur.id && online() && cle) {
      voile.textContent = 'Rangement de la copie dans le dossier du bien…';
      try { const b64 = await new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(',')[1]); fr.onerror = ko; fr.readAsDataURL(blob); });
        await appeler('rapport', { id: cur.id, nom, data: b64, annee: (cur.v.date_estim || cur.v.date_visite || new Date().toISOString()).slice(0, 4) }); copie = 'Copie rangée dans le dossier du bien et dans « Estimations ' + (cur.v.date_estim || cur.v.date_visite || new Date().toISOString()).slice(0, 4) + ' » du Drive partagé (elle remplace la précédente).'; }
      catch (x) { copie = "La copie n'a pas pu être rangée dans Drive."; }
    } else if (cur !== 'rdv1') copie = 'Pas de réseau : aucune copie dans Drive cette fois.';
    voile.innerHTML = '<div><div style="font-size:20px;margin-bottom:10px">PDF prêt ✓</div>' + (copie ? '<div style="font-size:13px;font-weight:500;margin-bottom:18px">' + esc(copie) + '</div>' : '') +
      '<button class="big" id="pdf-partager">Enregistrer ou envoyer le PDF</button><button class="big alt" id="pdf-fermer">Fermer</button></div>';
    voile.querySelector('#pdf-fermer').onclick = () => voile.remove();
    voile.querySelector('#pdf-partager').onclick = async () => {
      if (navigator.canShare && navigator.canShare({ files: [f] })) {
        try { await navigator.share({ files: [f], title: nom }); } catch (x) { if (x && x.name !== 'AbortError') telecharger(blob, nom); }
      } else telecharger(blob, nom);
    };
  } catch (x) {
    voile.remove(); zone.remove();
    alert("Le PDF n'a pas pu être créé" + (online() ? '.' : ' : ouvrez une fois l\'application avec du réseau pour qu\'elle garde ce qu\'il faut.'));
  }
}
function telecharger(blob, nom) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
function imprimer() {
  const t = document.title;
  document.title = cur === 'rdv1' ? 'Viabilis - methode d estimation' : 'Estimation Viabilis - ' + (cur.v.adresse || 'bien') + (cur.v.commune ? ' ' + cur.v.commune : '');
  window.print();
  setTimeout(() => { document.title = t; }, 1000);
}

/* ---------- Administrateur : toutes les visites de l'équipe ---------- */
let equipe = null, filtreAgent = '', erreurEquipe = '';
async function chargerEquipe() {
  erreurEquipe = ''; equipe = null; render();
  try { equipe = (await appeler('toutes')).fiches || []; } catch (x) { erreurEquipe = online() ? (x.message || 'Erreur') : 'Il faut du réseau pour voir les visites de l\'équipe.'; equipe = []; }
  if (view === 'toutes') render();
}
function toutes() {
  let h = header() + '<main><button class="del" id="home">← Mes visites</button><div class="list" style="margin-top:10px"><h2>TOUTES LES VISITES DE L\'ÉQUIPE</h2>';
  if (erreurEquipe) h += '<div class="err">' + esc(erreurEquipe) + '</div>';
  if (!equipe) return h + '<div class="empty">Chargement…</div></div></main>';
  const noms = [...new Set(equipe.map(f => f.v.agent || f.par).filter(Boolean))].sort();
  h += '<div class="chips" style="margin-bottom:14px">' + ['Tous'].concat(noms).map(n => '<button type="button" data-fa="' + esc(n === 'Tous' ? '' : n) + '" class="' + ((n === 'Tous' ? '' : n) === filtreAgent ? 'sel' : '') + '">' + esc(n) + '</button>').join('') + '</div>';
  const l = equipe.filter(f => !filtreAgent || (f.v.agent || f.par) === filtreAgent);
  if (!l.length) h += '<div class="empty">Aucune visite.</div>';
  l.forEach(f => {
    const st = f.archive ? ['d', 'ARCHIVÉE'] : f.termine ? ['s', 'ESTIMATION TERMINÉE'] : ['w', 'EN PRÉPARATION'];
    h += '<div class="item' + (f.archive ? ' archive' : '') + '" data-eq="' + esc(f.id) + '"><div><b>' + esc([f.v.adresse, f.v.commune].filter(Boolean).join(', ') || 'Adresse à compléter') + '</b><span>' + esc([f.v.agent || f.par, f.v.nom, f.v.date_visite].filter(Boolean).join(' · ')) + '</span></div><span class="st ' + st[0] + '">' + st[1] + '</span></div>';
  });
  return h + '</div><p class="note">Touchez une visite pour l\'ouvrir : vous pouvez la modifier, la renvoyer et voir son rapport. Elle est alors ajoutée à « Mes visites » sur ce téléphone.</p></main>';
}
/* Une fiche du classeur est rapatriée dans ce téléphone, pour être consultée ou modifiée */
async function importer(f) {
  let d = dossiers.find(x => x.id === f.id);
  if (d) return d;
  d = { id: f.id, v: f.v, status: f.archive ? 'a' : 's', avant: 's', envoye: f.recue, cree: f.recue, termine: f.termine, fichiers: Object.assign({}, f.fichiers), photos: {}, importe: true };
  for (const k of ['photo', 'plan']) if (f.fichiers && f.fichiers[k]) { try { d.photos[k] = { data: (await appeler('fichier', { fichier: f.fichiers[k] })).data, id: f.fichiers[k] }; } catch (x) {} }
  dossiers.push(d); dossiers.sort((a, b) => (b.cree || '').localeCompare(a.cree || '')); await garder(d);
  return d;
}
async function ouvrirEquipe(id) {
  const f = equipe.find(x => x.id === id); if (!f) return;
  const voile = document.createElement('div'); voile.className = 'attente'; voile.textContent = 'Ouverture de la fiche…'; document.body.appendChild(voile);
  try { cur = await importer(f); } finally { voile.remove(); }
  step = S.findIndex(x => x.w === 'bureau'); view = 'form'; render();
}
async function recuperer() {
  if (!online()) { alert('Il faut du réseau pour récupérer vos fiches.'); return; }
  const voile = document.createElement('div'); voile.className = 'attente'; voile.textContent = 'Récupération de vos fiches…'; document.body.appendChild(voile);
  let n = 0;
  try {
    let l;
    try { l = (await appeler('mesfiches')).fiches || []; }
    catch (x) { if (etat && etat.admin) l = ((await appeler('toutes')).fiches || []).filter(f => f.par === etat.moi); else throw x; } for (const f of l) if (!dossiers.some(x => x.id === f.id)) { await importer(f); n++; }
  }
  catch (x) { voile.remove(); alert(x.message || 'La récupération a échoué.'); return; }
  voile.remove(); render(); alert(n ? n + ' fiche(s) récupérée(s).' : 'Toutes vos fiches sont déjà sur cet appareil.');
}

/* ---------- Simulation d'achat pour un acquéreur (Bruxelles) ---------- */
// Barème des honoraires du notaire pour une vente (par tranches, hors TVA)
const BAREME_VENTE = [[7500, 4.56], [17500, 2.85], [30000, 2.28], [45495, 1.71], [64095, 1.14], [250095, 0.57], [Infinity, 0.057]];
function honorairesVente(p) { let h = 0, bas = 0; for (const [haut, t] of BAREME_VENTE) { if (p > bas) h += (Math.min(p, haut) - bas) * t / 100; bas = haut; } return h; }
let sim = { prix: '', apport: '', taux: '3.2', duree: '25', abattement: 'Oui', fraisNotaire: '1300', fraisCreditPct: '2', fraisBanque: '500' };
function calculSim() {
  const prix = num(sim.prix) || 0, apport = num(sim.apport) || 0;
  const avecAb = sim.abattement === 'Oui' && prix <= 600000;
  const droits = Math.max(0, prix - (avecAb ? 200000 : 0)) * 0.125;
  const notaire = honorairesVente(prix) * 1.21 + (num(sim.fraisNotaire) || 0);
  const fraisAchat = droits + notaire;
  let emprunt = Math.max(0, prix + fraisAchat - apport);
  const fraisCredit = emprunt > 0 ? emprunt * (num(sim.fraisCreditPct) || 0) / 100 + (num(sim.fraisBanque) || 0) : 0;
  emprunt = Math.max(0, emprunt + fraisCredit);
  const i = (num(sim.taux) || 0) / 100 / 12, n = (num(sim.duree) || 0) * 12;
  const mensualite = n ? (i ? emprunt * i / (1 - Math.pow(1 + i, -n)) : emprunt / n) : 0;
  return { prix, apport, avecAb, droits, droitsSans: prix * 0.125, notaire, fraisAchat, fraisCredit, emprunt, mensualite, total: prix + fraisAchat + fraisCredit, quotite: prix ? emprunt / prix * 100 : 0, plafond: sim.abattement === 'Oui' && prix > 600000 };
}
const eurS = n => isFinite(n) ? Math.round(n).toLocaleString('fr-BE') + ' €' : '—';
function simHtml() {
  const c = calculSim(), champ = (k, l, u, aide) => '<div class="q"><label>' + l + '</label>' + (aide ? '<small>' + aide + '</small>' : '') + '<div class="unit"><input type="number" inputmode="decimal" step="any" data-sim="' + k + '" value="' + esc(sim[k]) + '">' + (u ? '<em>' + u + '</em>' : '') + '</div></div>';
  const ligne = (l, v, fort) => '<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--line);font-size:14px' + (fort ? ';font-weight:800' : '') + '"><span>' + l + '</span><span>' + v + '</span></div>';
  return '<div id="simres">' +
    '<div class="res"><span>MENSUALITÉ ESTIMÉE</span><b>' + eurS(c.mensualite) + '</b></div>' +
    ligne('Prix du bien', eurS(c.prix)) +
    ligne('Droits d\'enregistrement (12,5 %)' + (c.avecAb ? ' avec abattement' : ''), eurS(c.droits)) +
    (c.avecAb ? ligne('<small style="color:var(--teal)">Économie grâce à l\'abattement</small>', '<small style="color:var(--teal)">' + eurS(c.droitsSans - c.droits) + '</small>') : '') +
    ligne('Notaire (honoraires TVAC + frais)', eurS(c.notaire)) +
    ligne('Frais du crédit (acte + banque)', eurS(c.fraisCredit)) +
    ligne('Coût total de l\'achat', eurS(c.total), true) +
    ligne('Apport', eurS(c.apport)) +
    ligne('Montant à emprunter', eurS(c.emprunt) + (c.prix ? ' (' + Math.round(c.quotite) + ' % du prix)' : ''), true) +
    (c.plafond ? '<div class="err" style="margin-top:10px">Prix supérieur à 600 000 € : pas d\'abattement possible.</div>' : '') +
    '</div>';
}
function simulation() {
  return header() + '<main><button class="del" id="home">← Retour</button><h2 style="font-size:20px;margin:10px 0 4px">Simulation d\'achat</h2><p class="note" style="margin:0 0 16px">Pour un acquéreur, bien situé à Bruxelles. Estimation indicative.</p>' +
    '<div class="q"><label>Prix du bien</label><div class="unit"><input type="number" inputmode="decimal" data-sim="prix" value="' + esc(sim.prix) + '"><em>€</em></div></div>' +
    '<div class="row">' + ['apport|Apport personnel|€', 'taux|Taux du crédit|%'].map(x => { const [k, l, u] = x.split('|'); return '<div class="q"><label>' + l + '</label><div class="unit"><input type="number" inputmode="decimal" step="any" data-sim="' + k + '" value="' + esc(sim[k]) + '"><em>' + u + '</em></div></div>'; }).join('') + '</div>' +
    '<div class="q"><label>Durée</label><div class="chips">' + ['15', '20', '25', '30'].map(d => '<button type="button" data-simc="duree" data-o="' + d + '" class="' + (sim.duree === d ? 'sel' : '') + '">' + d + ' ans</button>').join('') + '</div></div>' +
    '<div class="q"><label>Abattement (habitation propre et unique)</label><small>Premiers 200 000 € sans droits, si le prix ne dépasse pas 600 000 € et que l\'acquéreur y habitera.</small><div class="chips">' + ['Oui', 'Non'].map(o => '<button type="button" data-simc="abattement" data-o="' + o + '" class="' + (sim.abattement === o ? 'sel' : '') + '">' + (o === 'Oui' ? 'Avec abattement' : 'Sans abattement') + '</button>').join('') + '</div></div>' +
    simHtml() +
    '<div class="sep">RÉGLAGES DES FRAIS</div>' +
    '<div class="row">' + '<div class="q"><label>Frais du notaire hors honoraires</label><div class="unit"><input type="number" inputmode="decimal" data-sim="fraisNotaire" value="' + esc(sim.fraisNotaire) + '"><em>€</em></div></div>' +
    '<div class="q"><label>Acte de crédit</label><div class="unit"><input type="number" inputmode="decimal" step="any" data-sim="fraisCreditPct" value="' + esc(sim.fraisCreditPct) + '"><em>%</em></div></div></div>' +
    '<div class="q"><label>Frais de dossier de la banque</label><div class="unit"><input type="number" inputmode="decimal" data-sim="fraisBanque" value="' + esc(sim.fraisBanque) + '"><em>€</em></div></div>' +
    '<p class="note">Droits : 12,5 %, abattement de 200 000 € jusqu\'à 600 000 € (Région de Bruxelles-Capitale). Honoraires du notaire selon le barème légal + TVA 21 %. Les frais de l\'acte de crédit et de la banque sont des estimations réglables. Chiffres à confirmer avec le notaire et la banque (calculateurs sur notaire.be).</p></main>';
}

/* ---------- Envoi des fiches en attente ---------- */
async function envoyerTout() {
  if (envoiEnCours || !online() || !cle) return;
  const aEnvoyer = dossiers.filter(d => d.status === 'w'), aSignaler = dossiers.filter(d => d.archSignal != null);
  if (!aEnvoyer.length && !aSignaler.length) return;
  envoiEnCours = true; erreurEnvoi = '';
  try {
    for (const d of aEnvoyer) {
      d.fichiers = d.fichiers || {};
      for (const k of ['photo', 'plan']) {
        const p = d.photos && d.photos[k];
        if (p && !p.id) {
          const r = await appeler('photo', { id: d.id, champ: k, nom: p.nom || k + '.jpg', data: p.data.split(',')[1] });
          p.id = r.fichier; d.fichiers[k] = r.fichier; await garder(d);
        }
      }
      await appeler('envoyer', { id: d.id, v: d.v, fichiers: d.fichiers, termine: !!d.termine });
      d.status = 's'; d.envoye = new Date().toISOString(); await garder(d);
    }
    for (const d of aSignaler) { await appeler('archiver', { id: d.id, archive: d.archSignal }); delete d.archSignal; await garder(d); }
  } catch (e) { erreurEnvoi = e.metier ? e.message : 'Réseau trop faible : nouvel essai dans une minute.'; }
  envoiEnCours = false;
  if (view === 'home' || view === 'done') render();
}

/* ---------- Photos : réduites dans le téléphone avant d'être gardées ---------- */
function reduire(fichier) {
  return new Promise((ok, ko) => {
    const fr = new FileReader();
    fr.onload = () => {
      const im = new Image();
      im.onload = () => {
        const m = 1800, f = Math.min(1, m / Math.max(im.width, im.height));
        const c = document.createElement('canvas'); c.width = Math.round(im.width * f); c.height = Math.round(im.height * f);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        ok(c.toDataURL('image/jpeg', 0.85));
      };
      im.onerror = ko; im.src = fr.result;
    };
    fr.onerror = ko; fr.readAsDataURL(fichier);
  });
}

/* ---------- Outils ---------- */
const online = () => navigator.onLine !== false;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const fmt = n => isFinite(n) && n > 0 ? Math.round(n).toLocaleString('fr-BE') : '—';
const num = v => parseFloat(String(v || '').replace(',', '.'));
function flash() { const el = document.querySelector('.saved'); if (!el) return; el.textContent = 'Enregistré sur ce téléphone ✓'; clearTimeout(ft); ft = setTimeout(() => { el.textContent = ''; }, 1500); }
function modifie() { if (cur.status === 's' || cur.status === 'w') cur.status = 'd'; if (cur.status === 'a') { cur.status = 'd'; if (cur.envoye) cur.archSignal = false; } cur.modifie = new Date().toISOString(); garder(cur).then(flash); }
const agents = () => (etat && etat.agents && etat.agents.length) ? etat.agents : (etat && etat.moi ? [etat.moi] : []);

async function nouveau() {
  const d = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), status: 'd', cree: new Date().toISOString(),
    v: { agent: etat && etat.moi || '', date_visite: new Date().toISOString().slice(0, 10), refs: [{}, {}, {}, {}, {}], etats: {} }, photos: {} };
  dossiers.unshift(d); await garder(d); cur = d; step = 0; view = 'form'; render();
}

/* ---------- Écrans ---------- */
function pilule() { return online() ? '<span class="pill on"><i></i>En ligne</span>' : '<span class="pill off"><i></i>Hors ligne</span>'; }
function header() {
  let h = '<header><div class="top"><img src="logo.png" alt="Viabilis Immo">' + pilule() + '</div>';
  if (view === 'form') {
    h += '<div class="steps">' + S.map((s, i) => '<button data-go="' + i + '" class="' + (i < step ? 'done' : i === step ? 'cur' : '') + '" aria-label="' + esc(s.t) + '"></button>').join('') + '</div>';
    const s = S[step];
    h += '<button type="button" class="quitter" id="quitter">← Mes visites</button><div class="stitle"><b>' + esc(s.t) + '</b><span>' + (step + 1) + ' / ' + S.length + ' · ' + (s.w === 'visite' ? 'pendant la visite' : 'au bureau') + '</span></div>';
  }
  return h + '</header>';
}
function field(q) {
  const v = cur.v;
  if (q.ty === 'row') return '<div class="row">' + q.q.map(field).join('') + '</div>';
  if (q.ty === 'refs') return refs();
  if (q.ty === 'rdt') return rdt();
  if (q.ty === 'pv') return pv();
  if (q.ty === 'geo') return geo();
  if (q.ty === 'note') return '<div class="info">' + esc(q.l) + '</div>';
  if (q.ty === 'btn') return '<button type="button" class="big alt" id="' + q.id + '">' + esc(q.l) + '</button>';
  const tag = (OBLIGATOIRES.some(o => o.k === q.k) ? ' <span style="color:var(--red)">*</span>' : '') + (q.rap ? '<span class="tag">rapport</span>' : '');
  let h = '<div class="q"><label>' + esc(q.l) + tag + '</label>' + (q.s ? '<small>' + esc(q.s) + '</small>' : '');
  const val = v[q.k] == null ? '' : v[q.k];
  switch (q.ty) {
    case 'text': case 'email': case 'tel': case 'date':
      h += '<input type="' + q.ty + '" data-k="' + q.k + '" value="' + esc(val) + '">'; break;
    case 'num':
      h += '<div class="unit"><input type="number" inputmode="decimal" step="any" data-k="' + q.k + '" value="' + esc(val) + '">' + (q.u ? '<em>' + q.u + '</em>' : '') + '</div>'; break;
    case 'area': h += '<textarea data-k="' + q.k + '">' + esc(val) + '</textarea>'; break;
    case 'chips': {
      const o = q.o === 'AGENTS' ? agents() : q.o;
      h += '<div class="chips ' + (q.cls || '') + '">' + o.map(x => '<button type="button" data-c="' + q.k + '" data-o="' + esc(x) + '" class="' + (val === x ? 'sel' : '') + '">' + esc(x) + '</button>').join('') + '</div>'; break;
    }
    case 'stepper': h += '<div class="stepper"><button type="button" data-st="' + q.k + '" data-d="-1">−</button><b>' + (val || 0) + '</b><button type="button" data-st="' + q.k + '" data-d="1">+</button></div>'; break;
    case 'photo': {
      const p = cur.photos && cur.photos[q.k];
      h += '<label class="photo">' + (p ? '<img src="' + p.data + '" alt="">' : '<div class="ph">📷</div>') + '<span>' + (p ? 'Changer la photo' : 'Choisir une photo') + '</span><input type="file" accept="image/*" data-p="' + q.k + '"></label>'; break;
    }
    case 'grid': {
      const e = v.etats || {};
      h += '<div class="grid"><div class="gh"><span></span>' + ETATS.map(x => '<span>' + x.toUpperCase() + '</span>').join('') + '</div>' +
        q.rows.map(r => '<div class="gr"><span>' + esc(r) + '</span>' + ETATS.map((x, i) => '<button type="button" data-g="' + esc(r) + '" data-o="' + x + '" class="c' + (i + 1) + (e[r] === x ? ' sel' : '') + '" aria-label="' + esc(r) + ' : ' + x + '"><i></i></button>').join('') + '</div>').join('') + '</div>'; break;
    }
  }
  return h + '</div>';
}
const moyenne = R => { const ms = R.map(r => num(r.prix) / num(r.surf)).filter(x => isFinite(x) && x > 0); return ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : NaN; };
function refs() {
  const R = cur.v.refs; let h = '<div class="ql">5 biens comparés <span class="tag">rapport</span></div>';
  R.forEach((r, i) => {
    const m = num(r.prix) / num(r.surf);
    h += '<div class="card"><div class="n">RÉFÉRENCE ' + (i + 1) + '<em>' + (isFinite(m) && m > 0 ? fmt(m) + ' €/m²' : '') + '</em></div>' +
      '<input type="text" placeholder="Adresse" data-r="' + i + '" data-f="adr" value="' + esc(r.adr) + '">' +
      '<div class="row"><div class="unit"><input type="number" inputmode="decimal" placeholder="Prix" data-r="' + i + '" data-f="prix" value="' + esc(r.prix) + '"><em>€</em></div><div class="unit"><input type="number" inputmode="decimal" placeholder="Surface" data-r="' + i + '" data-f="surf" value="' + esc(r.surf) + '"><em>m²</em></div></div>' +
      '<div class="chips peb">' + PEB.concat(['?']).map(o => '<button type="button" data-rp="' + i + '" data-o="' + o + '" class="' + (r.peb === o ? 'sel' : '') + '">' + o + '</button>').join('') + '</div></div>';
  });
  return h + '<div class="res" id="avg"><span>PRIX MOYEN AU M²</span><b>' + fmt(moyenne(R)) + ' €</b></div>';
}
function rdt() {
  const v = cur.v, lo = num(v.loyer_min) * 12 / (num(v.rdt_max) / 100), hi = num(v.loyer_max) * 12 / (num(v.rdt_min) / 100);
  return '<div class="res alt" id="rdt"><span>VALEUR PAR LE RENDEMENT</span><b>' + fmt(lo) + ' – ' + fmt(hi) + ' €</b></div>';
}
function pv() {
  const v = cur.v, pa = num(v.prix_achat), an = parseInt(v.annee_achat, 10), base = pa + (num(v.travaux_montant) || 0);
  const n = Math.max(0, +(v.date_estim || new Date().toISOString()).slice(0, 4) - an), lo = base * Math.pow(1 + (num(v.pv_min) || 2) / 100, n), hi = base * Math.pow(1 + (num(v.pv_max) || 3) / 100, n);
  return '<div class="res alt" id="pv"><span>VALEUR PAR L\'ÉVOLUTION DEPUIS L\'ACHAT</span><b>' + (pa > 0 && isFinite(an) ? fmt(lo) + ' – ' + fmt(hi) + ' €' : 'Prix ou année d\'achat non communiqué') + '</b></div>';
}

/* ---------- Localisation, vérification de l'adresse, carte du quartier ---------- */
const cleAdr = v => [v.adresse, v.cp, v.commune].map(x => String(x || '').trim().toLowerCase()).join('|');
const propre = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
function geo() {
  const v = cur.v, g = cur.geo || {};
  let s = '';
  if (g.etat === 'enc') s = '<div class="geo">' + esc(g.msg) + '</div>';
  else if (g.etat === 'sugg') s = '<div class="geo sugg">Vouliez-vous dire <b>' + esc(g.sugg.adresse + ', ' + g.sugg.cp + ' ' + g.sugg.commune) + '</b> ? <button type="button" id="geo-ok">Utiliser</button></div>';
  else if (g.etat === 'ko') s = '<div class="geo ko">Adresse introuvable : vérifiez la rue et le numéro.</div>';
  else if (v.adr_ok && v.adr_ok === cleAdr(v)) s = '<div class="geo ok">✓ Adresse vérifiée</div>';
  else if (v.adresse && !online()) s = '<div class="geo">Adresse à vérifier au retour du réseau.</div>';
  return '<div id="geo" class="q"><button type="button" class="btgeo" id="geo-loc">📍 Me localiser</button>' + s + '</div>';
}
function majGeo() { const el = document.getElementById('geo'); if (el) el.outerHTML = geo(); }
async function verifierAdresse() {
  const v = cur.v;
  if (!v.adresse || !online() || (v.adr_ok && v.adr_ok === cleAdr(v))) return majGeo();
  cur.geo = { etat: 'enc', msg: "Vérification de l'adresse…" }; majGeo();
  try { appliquerGeo(await appeler('geo', { q: [v.adresse, v.cp, v.commune, 'Belgique'].filter(Boolean).join(', ') }), false); }
  catch (e) { cur.geo = {}; majGeo(); }
}
function appliquerGeo(r, remplir) {
  const v = cur.v;
  if (!r || !r.trouve) { cur.geo = { etat: 'ko' }; return majGeo(); }
  const meme = propre(r.adresse) === propre(v.adresse) && (!v.cp || String(r.cp) === String(v.cp));
  if (!remplir && !meme) { cur.geo = { etat: 'sugg', sugg: r }; return majGeo(); }
  v.adresse = r.adresse || v.adresse; v.cp = r.cp || v.cp; v.commune = r.commune || v.commune;
  v.lat = r.lat; v.lng = r.lng; v.adr_officielle = r.officielle;
  v.adr_ok = r.num ? cleAdr(v) : '';
  cur.geo = r.num ? {} : { etat: 'enc', msg: 'Numéro non trouvé : complétez-le, puis quittez le champ pour vérifier.' };
  modifie(); render(); chargerCarte();
}
function localiser() {
  if (!navigator.geolocation) { cur.geo = { etat: 'enc', msg: "Ce téléphone ne donne pas sa position." }; return majGeo(); }
  if (!online()) { cur.geo = { etat: 'enc', msg: 'Pas de réseau : tapez l\'adresse, elle sera vérifiée au retour du réseau.' }; return majGeo(); }
  cur.geo = { etat: 'enc', msg: 'Localisation en cours…' }; majGeo();
  navigator.geolocation.getCurrentPosition(async p => {
    try { appliquerGeo(await appeler('geo', { lat: p.coords.latitude, lng: p.coords.longitude }), true); }
    catch (e) { cur.geo = { etat: 'ko' }; majGeo(); }
  }, () => { cur.geo = { etat: 'enc', msg: 'Position indisponible : autorisez la localisation pour cette appli (Réglages du téléphone).' }; majGeo(); },
  { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
}
async function chargerCarte() {
  if (!cur || cur === 'rdv1') return;
  const v = cur.v;
  if (!(v.lat && v.lng) || !online()) return;
  if (cur.carte && cur.carte.lat === v.lat && cur.carte.lng === v.lng) return;
  try { const r = await appeler('carte', { lat: v.lat, lng: v.lng }); if (r.data) { cur.carte = { lat: v.lat, lng: v.lng, data: r.data }; await garder(cur); } } catch (e) {}
}
async function quitterFiche() {
  if (cur && cur.status === 'd' && !OBLIGATOIRES.some(o => !String(cur.v[o.k] || '').trim())) {
    cur.etape = step; cur.status = 'w'; await garder(cur); view = 'home'; render(); envoyerTout(); return;
  }
  if (cur) { cur.etape = step; await garder(cur); }
  view = 'home'; render();
}
function login() {
  return '<div class="login"><img src="logo.png" alt="Viabilis Immo"><h1>Fiche de visite</h1><p>Ouvrez le lien personnel reçu de Martin sur ce téléphone, ou collez-le ici.</p>' +
    '<textarea id="lien" placeholder="Votre lien personnel"></textarea><button class="big" id="valider">Valider</button></div>';
}
function home() {
  const ttl = { d: ['d', 'BROUILLON'], w: ['w', "EN ATTENTE D'ENVOI"], s: ['s', 'ENVOYÉE'], a: ['d', 'ARCHIVÉE'] };
  let h = header() + '<main><div class="hero"><h1>Fiche de visite</h1><p>' + (etat && etat.moi ? 'Bonjour ' + esc(etat.moi.split(' ')[0]) + '. ' : '') + 'Remplissez la fiche pendant la visite, même sans réseau. Elle est gardée sur ce téléphone et envoyée dès que la connexion revient.</p></div>';
  if (erreurEnvoi) h += '<div class="err">' + esc(erreurEnvoi) + '</div>';
  h += '<button class="big" id="new">+ Nouvelle visite</button><button class="big alt" id="rdv1">Documents du 1er rendez-vous</button><button class="big alt" id="sim">Simulation d\'achat (acquéreur)</button>' + (etat && etat.admin ? '<button class="big alt" id="equipe">Toutes les visites (équipe)</button>' : '') + '<div class="list"><h2>MES VISITES</h2>';
  if (!dossiers.length) h += '<div class="empty">Aucune visite pour l\'instant.</div>';
  dossiers.filter(d => d.status !== 'a').concat(dossiers.filter(d => d.status === 'a')).forEach(d => {
    const v = d.v, st = d.status === 's' ? (d.termine ? ['s', 'ESTIMATION TERMINÉE'] : ['w', 'EN PRÉPARATION']) : ttl[d.status];
    h += '<div class="item' + (d.status === 'a' ? ' archive' : '') + '" data-open="' + d.id + '"><div><b>' + esc(v.adresse || 'Adresse à compléter') + '</b><span>' + esc([v.nom, v.agent, v.date_visite].filter(Boolean).join(' · ')) + '</span></div><span class="st ' + st[0] + '">' + st[1] + '</span></div>';
  });
  return h + '</div><button class="del" id="recuperer">Récupérer mes fiches envoyées (autre appareil)</button><p class="note">Version ' + VERSION_APPLI + '. Les fiches restent aussi sur ce téléphone. Une fiche envoyée peut être corrigée puis renvoyée : elle remplace la précédente.</p></main>';
}
function form() {
  return header() + '<main>' + S[step].q.map(field).join('') + '<div class="actions">' + (cur.status === 'a' ? '<button class="del" id="restaurer">Restaurer cette visite</button>' : '<button class="del" id="archiver">Archiver cette visite</button>') + (etat && etat.admin ? '<button class="del rouge" id="del">Supprimer définitivement</button>' : '') + '</div></main><div class="saved"></div><footer><button class="b1" id="prev">' + (step === 0 ? 'Mes visites' : '← Préc.') + '</button><button class="b3" id="enregistrer">Enregistrer</button><button class="b2" id="next">' + (step === S.length - 1 ? 'Terminer' : 'Suivant →') + '</button></footer>';
}
function done() {
  const w = cur.status !== 's';
  return header() + '<main><div class="done"><div class="ic" style="background:' + (w ? '#e5a000' : 'var(--teal)') + '">' + (w ? '⏳' : '✓') + '</div><h2>' + (w ? (online() ? 'Envoi en cours…' : 'En attente de réseau') : (cur.termine ? 'Estimation terminée' : 'Fiche enregistrée')) + '</h2><p>' +
    (w ? (online() ? 'La fiche et ses photos partent vers le bureau.' : "Pas de connexion pour l'instant. La fiche est gardée sur ce téléphone et partira toute seule dès que le réseau revient.") : (cur.termine ? 'L\'estimation complète est bien arrivée au bureau.' : 'La fiche est au bureau, en préparation. Rouvrez-la plus tard pour la compléter, puis touchez « Terminer ».')) +
    '</p>' + (erreurEnvoi ? '<div class="err">' + esc(erreurEnvoi) + '</div>' : '') + '<button class="big alt" id="voir">Voir le rapport</button><button class="big" id="home">Retour à mes visites</button></div></main>';
}
function render() {
  const a = document.getElementById('app');
  document.body.classList.toggle('mode-rapport', view === 'rapport');
  a.innerHTML = view === 'simulation' ? simulation() : view === 'login' ? login() : view === 'home' ? home() : view === 'done' ? done() : view === 'rapport' ? rapport() : view === 'toutes' ? toutes() : form();
  if (view !== 'done') window.scrollTo(0, 0);
}

/* ---------- Événements ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button,[data-open],[data-eq]'); if (!t) return;
  if (t.id === 'valider') { const c = lireCode(document.getElementById('lien').value); if (!c) { alertBox('Ce lien ne semble pas complet.'); return; } return connecter(c); }
  if (t.id === 'new') return nouveau();
  if (t.id === 'geo-loc') return localiser();
  if (t.id === 'geo-ok') return appliquerGeo(cur.geo && cur.geo.sugg, true);
  if (t.id === 'voir') { await chargerCarte(); retourRapport = view; view = 'rapport'; return render(); }
  if (t.id === 'rdv1') { cur = 'rdv1'; retourRapport = 'home'; view = 'rapport'; return render(); }
  if (t.id === 'retour') { view = retourRapport; if (cur === 'rdv1') { cur = null; view = 'home'; } else if (cur && cur.remote) cur = null; return render(); }
  if (t.id === 'equipe') { view = 'toutes'; return chargerEquipe(); }
  if (t.id === 'recuperer') return recuperer();
  if (t.id === 'sim') { view = 'simulation'; return render(); }
  if (t.dataset.simc) { sim[t.dataset.simc] = t.dataset.o; t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.o === sim[t.dataset.simc])); document.getElementById('simres').outerHTML = simHtml(); return; }
  if (t.dataset.fa != null) { filtreAgent = t.dataset.fa; return render(); }
  if (t.dataset.eq) return ouvrirEquipe(t.dataset.eq);
  if (t.id === 'imprimer') return imprimer();
  if (t.id === 'pdf') return creerPdf();
  if (t.dataset.open) { cur = dossiers.find(d => d.id === t.dataset.open); step = cur.etape != null ? cur.etape : (cur.envoye ? S.findIndex(x => x.w === 'bureau') : 0); view = 'form'; return render(); }
  if (t.id === 'home') { view = 'home'; return render(); }
  if (t.id === 'quitter' || (t.id === 'prev' && step === 0)) return quitterFiche();
  if (t.id === 'prev') { step--; return render(); }
  if (t.id === 'next' && step < S.length - 1) { step++; return render(); }
  if (t.id === 'enregistrer') {
    const manque = OBLIGATOIRES.filter(o => !String(cur.v[o.k] || '').trim());
    if (manque.length) { alert('Pour enregistrer au bureau, complétez d\'abord : ' + manque.map(o => o.l).join(', ') + '.'); step = manque[0].s; return render(); }
    cur.termine = false; cur.etape = step; cur.status = 'w'; await garder(cur);
    const el = document.querySelector('.saved'); if (el) { el.textContent = online() ? 'Enregistré · envoyé au bureau (en préparation) ✓' : 'Enregistré · partira au retour du réseau'; clearTimeout(ft); ft = setTimeout(() => { el.textContent = ''; }, 2500); }
    envoyerTout(); return;
  }
  if (t.id === 'next' || t.id === 'envoyer') {
    const manque = OBLIGATOIRES.filter(o => !String(cur.v[o.k] || '').trim());
    if (manque.length) {
      alert('Avant d\'envoyer, complétez : ' + manque.map(o => o.l).join(', ') + '.');
      step = manque[0].s; return render();
    }
    cur.termine = t.id === 'next'; cur.etape = t.id === 'next' ? step : S.findIndex(x => x.w === 'bureau'); cur.status = 'w'; await garder(cur); view = 'done'; render(); await envoyerTout(); return;
  }
  if (t.id === 'archiver' || t.id === 'restaurer') {
    const a = t.id === 'archiver';
    if (a) { cur.avant = cur.status; cur.status = 'a'; } else cur.status = cur.avant && cur.avant !== 'a' ? cur.avant : 'd';
    if (cur.envoye) cur.archSignal = a;
    await garder(cur); view = 'home'; render(); envoyerTout(); return;
  }
  if (t.id === 'del') {
    if (!online()) { alert('Il faut du réseau pour supprimer définitivement une fiche.'); return; }
    if (!confirm('Supprimer définitivement cette visite ? Elle sera effacée de ce téléphone et du classeur, et ses photos iront à la corbeille Drive.')) return;
    try { await appeler('supprimer', { id: cur.id }); } catch (x) { alert(x.message || 'La suppression a échoué.'); return; }
    dossiers = dossiers.filter(d => d !== cur); await effacer(cur.id); view = 'home'; return render();
  }
  if (t.dataset.go != null) { step = +t.dataset.go; return render(); }
  const majBoutons = (val) => t.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.o === val));
  if (t.dataset.c) { const k = t.dataset.c, o = t.dataset.o; cur.v[k] = cur.v[k] === o ? '' : o; modifie(); return majBoutons(cur.v[k]); }
  if (t.dataset.g) { const e2 = cur.v.etats = cur.v.etats || {}, r = t.dataset.g; e2[r] = e2[r] === t.dataset.o ? '' : t.dataset.o; modifie(); return majBoutons(e2[r]); }
  if (t.dataset.rp != null) { const r = cur.v.refs[+t.dataset.rp]; r.peb = r.peb === t.dataset.o ? '' : t.dataset.o; modifie(); return majBoutons(r.peb); }
  if (t.dataset.st) { const k = t.dataset.st; cur.v[k] = Math.max(0, (+cur.v[k] || 0) + (+t.dataset.d)); modifie(); t.parentNode.querySelector('b').textContent = cur.v[k]; }
});
function alertBox(m) { const l = document.querySelector('.login'); if (!l) return; let e = l.querySelector('.err'); if (!e) { e = document.createElement('div'); e.className = 'err'; l.insertBefore(e, l.querySelector('textarea')); } e.textContent = m; }
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.sim) { sim[t.dataset.sim] = t.value; document.getElementById('simres').outerHTML = simHtml(); return; }
  if (t.dataset.k) { cur.v[t.dataset.k] = t.value; modifie(); if (/^(loyer|rdt)_/.test(t.dataset.k)) { const el = document.getElementById('rdt'); if (el) el.outerHTML = rdt(); } if (/^(pv_|prix_achat|annee_achat|travaux_montant|date_estim)/.test(t.dataset.k)) { const el = document.getElementById('pv'); if (el) el.outerHTML = pv(); } if (/^(adresse|cp|commune)$/.test(t.dataset.k)) { if (cur.geo && cur.geo.etat !== 'enc') cur.geo = {}; majGeo(); } return; }
  if (t.dataset.r != null) {
    const i = +t.dataset.r, r = cur.v.refs[i]; r[t.dataset.f] = t.value; modifie();
    const m = num(r.prix) / num(r.surf); t.closest('.card').querySelector('.n em').textContent = isFinite(m) && m > 0 ? fmt(m) + ' €/m²' : '';
    document.querySelector('#avg b').textContent = fmt(moyenne(cur.v.refs)) + ' €';
  }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset && /^(adresse|cp|commune)$/.test(t.dataset.k || '')) return verifierAdresse(); if (!t.dataset.p || !t.files || !t.files[0]) return;
  try { const data = await reduire(t.files[0]); cur.photos = cur.photos || {}; cur.photos[t.dataset.p] = { data, nom: t.files[0].name }; modifie(); render(); }
  catch (x) { alert("Cette photo n'a pas pu être lue."); }
});
function reseau() {
  const p = document.querySelector('.pill'); if (p) p.outerHTML = pilule();
  if (online()) { rafraichirEtat(); envoyerTout(); }
}
window.addEventListener('resize', () => { if (view === 'rapport') render(); });
window.addEventListener('online', reseau); window.addEventListener('offline', reseau);
setInterval(() => { if (online()) envoyerTout(); }, 60000);

async function connecter(c) {
  cle = c; range.ecrire(CLE, JSON.stringify(c));
  try { etat = await appeler('etat'); range.ecrire(ETAT, JSON.stringify(etat)); view = 'home'; render(); envoyerTout(); chargerAgents(); }
  catch (e) {
    if (e.metier && e.message === 'acces') { cle = null; range.ecrire(CLE, ''); view = 'login'; render(); alertBox("Ce lien n'est plus valable. Demandez-en un nouveau à Martin."); }
    else { view = 'home'; render(); } // hors ligne : on continue avec ce qui est gardé
  }
}

/* ---------- Démarrage ---------- */
(async function () {
  if ('serviceWorker' in navigator) {
    try {
      const avait = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
      // Nouvelle version installée : on recharge une fois pour l'afficher
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (avait && !window._recharge) { window._recharge = true; location.reload(); } });
    } catch (e) {}
  }
  await ouvrirBase();
  dossiers = (await tout()).sort((a, b) => (b.cree || '').localeCompare(a.cree || ''));
  try { etat = JSON.parse(range.lire(ETAT) || 'null'); } catch (e) { etat = null; }
  try { fiches = JSON.parse(range.lire(AGENTS) || '[]'); } catch (e) { fiches = []; }
  const duLien = lireCode(decodeURIComponent(location.hash.slice(1)));
  if (duLien) { history.replaceState(null, '', location.pathname); return connecter(duLien); }
  try { cle = JSON.parse(range.lire(CLE) || 'null'); } catch (e) { cle = null; }
  if (!cle) { view = 'login'; return render(); }
  view = 'home'; render();
  if (online()) { await rafraichirEtat(); if (view === 'home') render(); envoyerTout(); }
})();
})();
