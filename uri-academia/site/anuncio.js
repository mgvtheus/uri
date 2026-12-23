// Banner de anúncio, num quadro isolado (sem acesso à conta nem ao progresso). Some durante o estudo.
// Na Vercel não aparece: o plano grátis de lá proíbe uso comercial.
if (typeof ANUNCIO !== "undefined" && ANUNCIO.ligado && !location.hostname.endsWith("vercel.app")) {
  document.querySelector("#tela").insertAdjacentHTML("afterend", `<aside id="anuncio" aria-label="Publicidade">
    <p class="peq suave">Os anúncios financiam o projeto. Todo o lucro é destinado a ações sociais, movimentos marxistas, à KFL e à Uri Academia.</p>
    <iframe src="anuncio.html" title="Anúncio" width="${ANUNCIO.largura}" height="${ANUNCIO.altura}" scrolling="no" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe>
  </aside>`);
}
