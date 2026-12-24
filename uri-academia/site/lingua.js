// Escolhe a língua das explicações (português ou inglês) e carrega os dados certos. O coreano é o mesmo nos dois.
window.LINGUA = (() => { try { return localStorage.getItem("uri-lingua") || (/^pt/i.test(navigator.language) ? "pt" : "en"); } catch { return "pt"; } })();
document.write(`<script src="${window.LINGUA === "en" ? "dados-en.js" : "dados.js"}"><\/script>`);
