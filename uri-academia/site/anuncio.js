// Anúncios, em quadros de outro endereço (sem acesso à conta nem ao progresso). Somem durante o estudo.
// Na Vercel não aparecem: o plano grátis de lá proíbe uso comercial.
if (typeof ANUNCIO !== "undefined" && ANUNCIO.ligado && !location.hostname.endsWith("vercel.app") && !location.hostname.includes("--")) {
  const quadro = (pagina, largura, altura) => `<iframe src="${ANUNCIO.origem}/${pagina}" title="Anúncio" width="${largura}" height="${altura}" scrolling="no" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>`;
  if (new URL(ANUNCIO.origem).origin !== location.origin) document.querySelector("#tela").insertAdjacentHTML("afterend", `<aside id="anuncio" aria-label="Publicidade">
    <p class="peq suave">Os anúncios financiam o projeto. Todo o lucro é destinado a ações sociais, movimentos marxistas, à KFL e à Uri Academia.</p>
    ${quadro("anuncio.html", ANUNCIO.largura, ANUNCIO.altura)}
    ${quadro("nativo.html", "100%", ANUNCIO.alturaNativo)}
  </aside>`);
}
