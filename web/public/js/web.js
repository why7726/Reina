// Reina ouverte dans un simple navigateur : les fichiers montent vers sa machine, et ce qu'elle crée se télécharge.
export function web(A, H) {
  A.depose = async f => { if (f.size > 6e7) { A.bulle('Ce fichier dépasse 60 Mo.'); return ''; } A.bulle('J’envoie ' + f.name + '.'); try { const r = await fetch('/api/depot', { method: 'POST', headers: { 'x-nom': encodeURIComponent(f.name) }, body: f }), j = await r.json(); if (!r.ok) throw new Error(j.erreur); return j.chemin; } catch (e) { A.bulle(e.message); return ''; } };
  A.telecharge = p => { const a = document.createElement('a'); a.href = '/api/telecharge?chemin=' + encodeURIComponent(p); a.download = ''; document.body.append(a); a.click(); a.remove(); };
  A.coupe = async () => { try { if ((await fetch('/api/etat', { cache: 'no-store' })).status === 401) location.reload(); } catch {} };
  addEventListener('online', H.relance); document.addEventListener('visibilitychange', () => { if (!document.hidden) H.relance(); });
}
