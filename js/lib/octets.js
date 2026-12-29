/** Lit un fichier binaire rangé en base64 dans du JSON : un modèle ou une foule se charge ainsi partout, même par un lien partagé. */
export async function octets(url) {
  const r = await fetch(url + '.json'); if (!r.ok) throw new Error(url + ' ' + r.status);
  const s = atob((await r.json()).join('')), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
  return a;
}
