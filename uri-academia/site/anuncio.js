// Anúncios, em quadros de outro endereço (sem acesso à conta nem ao progresso). Somem durante o estudo.
// Na Vercel não aparecem: o plano grátis de lá proíbe uso comercial.
if (typeof ANUNCIO !== "undefined" && ANUNCIO.ligado && !location.hostname.endsWith("vercel.app") && !location.hostname.includes("--")) {
  const quadro = (pagina, largura, altura) => `<iframe src="${ANUNCIO.origem}/${pagina}" title="Anúncio" width="${largura}" height="${altura}" scrolling="no" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"></iframe>`;
  if (new URL(ANUNCIO.origem).origin !== location.origin) document.querySelector("#tela").insertAdjacentHTML("afterend", `<aside id="anuncio" aria-label="Publicidade">
    <p class="peq suave">${window.LINGUA === "en" ? "Ads fund the project. Any profit the ads may generate will go to improving Uri Academia and the KFL, and to social movements that support the Brazilian people." : "Os anúncios financiam o projeto. Todo lucro que os anúncios eventualmente gerarem será destinado à melhoria da Uri Academia, da KFL e a movimentos sociais que apoiam o povo brasileiro."}</p>
    ${quadro("anuncio.html", ANUNCIO.largura, ANUNCIO.altura)}
  </aside>`);
}
