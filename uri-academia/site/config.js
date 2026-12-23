// O endereço é o do projeto no Supabase, https://xxxx.supabase.co, e não o do site.
// Endereço e chave pública do Supabase (Project Settings > API). A chave "publishable"/"anon" pode ficar aqui:
// quem protege os dados são as regras de supabase/esquema.sql. Nunca coloque a chave "service_role".
// Vazio = sem contas: o progresso fica só no aparelho.
const CONFIG = { url: "https://ftkcstjoialiwfzhqcvx.supabase.co", chave: "sb_publishable_DA7n87Gd0l5xsh_ocKCPQA_N7O481ma" };

// Banner: cole o código em anuncio.html e troque para true.
const ANUNCIO = { ligado: false, largura: 320, altura: 50 };
