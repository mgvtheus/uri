// O endereço é o do projeto no Supabase, https://xxxx.supabase.co, e não o do site.
// Endereço e chave pública do Supabase (Project Settings > API). A chave "publishable"/"anon" pode ficar aqui:
// quem protege os dados são as regras de supabase/esquema.sql. Nunca coloque a chave "service_role".
// Vazio = sem contas: o progresso fica só no aparelho.
const CONFIG = { url: "https://ftkcstjoialiwfzhqcvx.supabase.co", chave: "sb_publishable_DA7n87Gd0l5xsh_ocKCPQA_N7O481ma" };

// Anúncios: os códigos ficam em anuncio.html e nativo.html. "origem" é o endereço fixo de uma publicação
// do Netlify (https://ID--uri-academia.netlify.app); se mudar um código, publique e atualize o ID.
const ANUNCIO = { ligado: true, origem: "https://6b2b2253b8a6889ea4e28747--uri-academia.netlify.app", largura: 320, altura: 50, alturaNativo: 280 };
