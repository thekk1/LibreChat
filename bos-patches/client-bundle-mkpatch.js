// Erzeugt die Patches am Client-Bundle von LibreChat v0.9.0 aus den Originaldateien des Images:
// - AnalyticsConsent (Fusszeile im Chat) und index (Anmeldeseite: Linkzeile und Zustimmungstext): Datenschutz
//   und Nutzungsbedingungen in einem neuen Tab (v0.9.0 uebergeht dort interface.*.openNewTab).
// - contentRenderer (ToolCall): der Anmeldeknopf eines MCP-Servers nennt das System ("Anmeldung an Trac") statt der
//   Domain der Anmeldeseite, die bei allen Servern mit Keycloak gleich ist.
// - ArtifactCodeEditor: Links in Markdown-Artefakten in einem neuen Tab; ohne target oeffnet der Klick im iframe der
//   Vorschau.
// - ToolMermaidArtifact: eine .svg aus der Codeausfuehrung oeffnet als Artefakt in der Vorschau (Typ image/svg+xml, den
//   es fuer Artefakte des Modells schon gibt) statt nur als Download-Karte.
// - chat-boot (MarkdownImage): ![Name](/images/....mp4) als Videospieler statt <img>, fuer Videos, die tool-files in die
//   Antwort setzt. Bilder fremder Server laedt LibreChat ab v0.9.0 selbst erst nach einem Klick.
// - index (Eingabefeld): ein Klick auf einen Link zu /mcp-zugang/ oeffnet den Zugangsdaten-Dialog von LibreChat
//   (MCPConfigDialog, den das Eingabefeld rendert) im Chat statt des Formulars in einem neuen Tab.
//   Dieselbe Komponente zeigt diese Links und den Login-Flow-Link von Nextcloud als Knopf und laesst im
//   Preset-Menue Zeilenumbrueche der Beschreibung gelten.
//   Dazu faellt auf der Startseite eines Chats die Zeile "Kontakt:" (AgentContact) unter der Beschreibung weg.
// sw.js gibt jedem geaenderten Chunk eine Revision, sonst liefert der Service Worker den alten aus.
// Aufruf: docker run --rm -v "$PWD/patches/client-bundle:/out" --entrypoint node \
//           ghcr.io/librechat-ai/librechat:v0.9.0 /out/mkpatch.js /out
const fs = require('fs');
const zlib = require('zlib');
const dist = '/app/client/dist';
const out = process.argv[2];
const REVISION = 'bos-15';

const swap = (text, from, to, count = 1) => {
  const found = text.split(from).length - 1;
  if (found !== count) throw new Error(`${found}x statt ${count}x: ${from}`);
  return text.split(from).join(to);
};
const write = (name, text, compressed = true) => {
  fs.writeFileSync(`${out}/${name}`, text);
  if (!compressed) return;
  fs.writeFileSync(`${out}/${name}.gz`, zlib.gzipSync(text, { level: 9 }));
  fs.writeFileSync(`${out}/${name}.br`, zlib.brotliCompressSync(text));
};

const MCP_BUTTON_LINKS = '.markdown a[href*="/mcp-zugang/index.html?server="],.markdown a[href*="/login/v2/flow/"]';
const PRESET_DESCRIPTION = '.break-words.text-xs.font-normal';
const MCP_BUTTON_CSS = `${MCP_BUTTON_LINKS}{display:inline-block;margin:.25rem 0;padding:.5rem 1rem;border-radius:.5rem;`
  + 'background-color:#047857;background-color:rgb(var(--surface-submit));color:#fff!important;font-weight:500;'
  + 'text-decoration:none!important;cursor:pointer}'
  + MCP_BUTTON_LINKS.split(',').map((link) => `${link}:hover`).join(',')
  + '{background-color:#065f46;background-color:rgb(var(--surface-submit-hover))}'
  + ['[role="option"]', '[role="menuitem"]', '[aria-setsize]'].map((item) => `${item} ${PRESET_DESCRIPTION}`).join(',')
  + '{white-space:pre-line}';
const MCP_DIALOG = 'function bosMcpDialog({manager:n}){let r=(0,Q.useRef)(n);r.current=n,(0,Q.useEffect)(()=>{'
  + 'let e=e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;'
  + 'let t=e.target?.closest?.(`a[href*="/mcp-zugang/index.html?server="]`);if(!t)return;'
  + 'let n=r.current?.getServerStatusIconProps?.(new URL(t.href).searchParams.get(`server`));n?.onConfigClick&&n.onConfigClick(e)};'
  + 'return document.addEventListener(`click`,e,!0),()=>document.removeEventListener(`click`,e,!0)},[]);'
  + 'return(0,$.jsx)(`style`,{children:`' + MCP_BUTTON_CSS + '`})}';
const VIDEO = '/\\.(mp4|m4v|webm|mov|ogv)([?#]|$)/i';

const VIDEO_TAG = '(0,Z.jsx)(`video`,{src:C,controls:!0,preload:`metadata`,title:t||n,className:s,style:{maxWidth:`100%`}})';

const chunks = {
  'index.GDWj_CAk.js': (js) => [
    ['href:n,rel:`noreferrer`,children:t(`com_ui_privacy_policy`)',
      'href:n,target:`_blank`,rel:`noopener noreferrer`,children:t(`com_ui_privacy_policy`)'],
    ['href:r,rel:`noreferrer`,children:t(`com_ui_terms_of_service`)',
      'href:r,target:`_blank`,rel:`noopener noreferrer`,children:t(`com_ui_terms_of_service`)'],
    ['href:r,rel:`noreferrer`,children:n(`com_ui_privacy_policy`)',
      'href:r,target:`_blank`,rel:`noopener noreferrer`,children:n(`com_ui_privacy_policy`)'],
    ['href:i,rel:`noreferrer`,children:n(`com_ui_terms_of_service`)',
      'href:i,target:`_blank`,rel:`noopener noreferrer`,children:n(`com_ui_terms_of_service`)'],
    ['function PT({index:e,disabled:t,agentId:n,', `${MCP_DIALOG}function PT({index:e,disabled:t,agentId:n,`],
    ['M&&(0,$.jsx)(Uv,{...M,conversationId:s,storageContextKey:C?.storageContextKey})]})}',
      '(0,$.jsx)(bosMcpDialog,{manager:C?.mcpServerManager}),M&&(0,$.jsx)(Uv,{...M,conversationId:s,storageContextKey:C?.storageContextKey})]})}'],
    [',!l&&ny(A)!=null&&(0,$.jsx)(ry,{agent:A,className:`animate-fadeIn mt-2 max-w-full min-w-0 justify-center text-center text-sm sm:max-w-md`})]', ']'],
  ].reduce((text, [from, to]) => swap(text, from, to), js),
  'AnalyticsConsent.BxW2MOxF.js': (js) => swap(swap(js,
    'href:s,rel:`noreferrer`,children:o(`com_ui_privacy_policy`)',
    'href:s,target:`_blank`,rel:`noopener noreferrer`,children:o(`com_ui_privacy_policy`)'),
    'href:c,rel:`noreferrer`,children:o(`com_ui_terms_of_service`)',
    'href:c,target:`_blank`,rel:`noopener noreferrer`,children:o(`com_ui_terms_of_service`)'),
  'contentRenderer.JLeMGl3R.js': (js) => swap(js,
    'children:D(`com_ui_sign_in_to_domain`,{0:_e})',
    'title:ge?_e:void 0,children:ge?`Anmeldung an ${ge.charAt(0).toUpperCase()+ge.slice(1)}`:D(`com_ui_sign_in_to_domain`,{0:_e})'),
  'ArtifactCodeEditor.BczQGT6b.js': (js) => swap(js,
    '}\\`);\n}\n<\\/script>',
    '}\\`);\ndocument.getElementById(\'content\').querySelectorAll(\'a\').forEach(function(a){a.target=\'_blank\';a.rel=\'noopener noreferrer\'});\n}\n<\\/script>'),
  'ToolMermaidArtifact.P-BALzoE.js': (js) => swap(swap(js,
    'PRESENTATION:`application/vnd.librechat.presentation-preview`},Sd=new Set(Object.values(Y))',
    'PRESENTATION:`application/vnd.librechat.presentation-preview`,SVG:`image/svg+xml`},Sd=new Set(Object.values(Y))'),
    'pptx:Y.PRESENTATION,potx:Y.PRESENTATION};',
    'pptx:Y.PRESENTATION,potx:Y.PRESENTATION,svg:Y.SVG};'),
  'chat-boot.Drlykxvo.js': (js) => swap(js,
    'return(0,Z.jsx)(`img`,{src:C,tabIndex:g?-1:void 0,ref:b,',
    `return ${VIDEO}.test(g??e??\`\`)?${VIDEO_TAG}:(0,Z.jsx)(\`img\`,{src:C,tabIndex:g?-1:void 0,ref:b,`),
};

let sw = fs.readFileSync(`${dist}/sw.js`, 'utf8');
for (const [name, patch] of Object.entries(chunks)) {
  write(name, patch(fs.readFileSync(`${dist}/assets/${name}`, 'utf8')));
  sw = swap(sw, `${name}",revision:null`, `${name}",revision:"${REVISION}"`);
}
write('sw.js', sw, false);
console.log('ok');
