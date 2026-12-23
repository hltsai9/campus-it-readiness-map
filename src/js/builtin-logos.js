// The sample logos in demologo/, for places that can't read that folder. Keep the two in step.
const BUILTIN_LOGOS = [
  ['sample-badge.svg', 'Sample badge', '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><circle cx="256" cy="256" r="240" fill="#1B2E4B"/><circle cx="256" cy="256" r="196" fill="none" stroke="#FFFFFF" stroke-width="16"/><path d="M256 128 L352 192 V320 L256 384 L160 320 V192 Z" fill="#FFFFFF"/><path d="M256 176 L312 212 V300 L256 336 L200 300 V212 Z" fill="#2F7D6D"/></svg>'],
  ['sample-wordmark.svg', 'Sample wordmark', '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="320" viewBox="0 0 1024 320"><rect x="0" y="0" width="1024" height="320" rx="24" fill="#FFFFFF"/><rect x="40" y="60" width="200" height="200" rx="16" fill="#C2410C"/><path d="M90 210 L140 110 L190 210 Z" fill="#FFFFFF"/><text x="280" y="196" font-family="Helvetica, Arial, sans-serif" font-size="120" font-weight="700" fill="#0E1726">SAMPLE</text></svg>']
].map(function (l) { return { file: l[0], name: l[1], url: 'data:image/svg+xml,' + encodeURIComponent(l[2]) }; });
// Not fetch(): the canvas may block fetching data: addresses.
function dataUrlBlob(url) {
  var i = url.indexOf(','), head = url.slice(5, i), body = url.slice(i + 1), type = head.split(';')[0];
  if (!/;base64$/.test(head)) return new Blob([decodeURIComponent(body)], { type: type });
  var bin = atob(body), a = new Uint8Array(bin.length);
  for (var k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k);
  return new Blob([a], { type: type });
}

