// Query keys that only describe how a link was shared, never which page it is.
const tracking = /^(?:utm_.*|spm|from|share.*|xsec_.*|app_.*|track.*|scene|subscene|clicktime|enterid|ascene|devicetype|nettype|lang|exportkey|pass_ticket|wx_header|sessionid|ref|ref_src|fbclid|gclid|si|srcid|vd_source|xhsshare|apptime|author_share)$/i;

export function canonicalUrl(raw) {
  const url = new URL(String(raw).trim());
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw new Error('Unsupported library URL');
  url.hostname = url.hostname.toLowerCase();
  if (/^(?:mobile\.|www\.)?twitter\.com$|^(?:mobile\.|www\.)x\.com$/.test(url.hostname)) url.hostname = 'x.com';
  for (const key of [...url.searchParams.keys()]) if (tracking.test(key)) url.searchParams.delete(key);
  if (url.hostname === 'x.com') { url.searchParams.delete('s'); url.searchParams.delete('t'); }
  const arxiv = arxivId(url);
  if (arxiv) return `https://arxiv.org/abs/${arxiv}`;
  url.hash = '';
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '').replace(/\.git$/, '');
  url.protocol = 'https:';
  return url.href;
}

function arxivId(url) {
  const host = url.hostname.replace(/^www\./, '');
  if (!['arxiv.org', 'alphaxiv.org'].includes(host)) return null;
  return url.pathname.match(/^\/(?:abs|pdf|html|overview)\/(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?\/?$/)?.[1] || null;
}

// Two URLs share a key when they name the same work: an arXiv paper on any mirror, or a GitHub repository root.
export function resourceKey(raw) {
  const url = new URL(canonicalUrl(raw));
  // WeChat articles open more reliably with chksm, but it is a checksum, not part of the article's identity.
  if (url.hostname === 'mp.weixin.qq.com') url.searchParams.delete('chksm');
  // A repository page opened on a README or license tab is still the repository.
  if (url.hostname === 'github.com' && /-ov-file$/.test(url.searchParams.get('tab') || '')) url.searchParams.delete('tab');
  // Sorting also re-encodes the query, so the same parameters always give the same key.
  url.searchParams.sort();
  const arxiv = arxivId(url) || (url.hostname === 'huggingface.co' && url.pathname.match(/^\/papers\/(\d{4}\.\d{4,5})$/)?.[1]);
  if (arxiv) return `arxiv:${arxiv}`;
  if (url.hostname === 'github.com') {
    const [owner, repo, kind, , ...rest] = url.pathname.split('/').slice(1);
    if (owner && repo && !url.search && (!kind || kind === 'tree' && !rest.length || kind === 'blob' && /^readme(?:\.md)?$/i.test(rest.join('/')))) {
      return `github:${owner.toLowerCase()}/${repo.toLowerCase()}`;
    }
  }
  return url.href.replace(/\/$/, '');
}
