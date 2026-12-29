// Copia as licitações da API de dados abertos do PNCP para o banco.
// modo "volta": percorre todas as abertas do Brasil, algumas páginas por minuto.
// modo "novas": busca o que mudou hoje, para novidades entrarem rápido.
import { createClient } from "jsr:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const API = "https://pncp.gov.br/api/consulta/v1/contratacoes";
const dia = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }).replaceAll("-", "");
const agora = () => new Date().toISOString();
const erro = (e: any) => String(e?.message ?? e);

async function pagina(caminho: string): Promise<any> {
  const r = await fetch(API + caminho, { signal: AbortSignal.timeout(70000) });
  if (r.status === 204) return { data: [], totalPaginas: 0, totalRegistros: 0 };
  if (!r.ok) { await r.body?.cancel(); throw new Error("PNCP " + r.status); }
  return await r.json();
}

function linha(x: any) {
  const s = x.linkSistemaOrigem;
  return {
    id: x.numeroControlePNCP, cnpj: x.orgaoEntidade.cnpj, ano: x.anoCompra, sequencial: x.sequencialCompra,
    numero: x.numeroCompra, processo: x.processo, objeto: x.objetoCompra ?? "", orgao: x.orgaoEntidade.razaoSocial,
    unidade: x.unidadeOrgao?.nomeUnidade, esfera: x.orgaoEntidade.esferaId, uf: x.unidadeOrgao?.ufSigla,
    municipio: x.unidadeOrgao?.municipioNome, ibge: x.unidadeOrgao?.codigoIbge, modalidade_id: x.modalidadeId,
    modalidade: x.modalidadeNome, situacao_id: Number(x.situacaoCompraId), situacao: x.situacaoCompraNome, srp: x.srp,
    valor: x.valorTotalEstimado, abertura: x.dataAberturaProposta, encerramento: x.dataEncerramentoProposta,
    publicada: x.dataPublicacaoPncp, atualizada: x.dataAtualizacaoGlobal ?? x.dataAtualizacao,
    link: /^https?:\/\//i.test(s ?? "") ? s : null, visto_em: agora(),
  };
}

async function grava(lista: any[]) {
  const corte = new Date(Date.now() - 30 * 864e5).toISOString();
  const m = new Map(lista.filter((x) => x.dataEncerramentoProposta > corte).map((x) => [x.numeroControlePNCP, linha(x)]));
  if (!m.size) return 0;
  const { error } = await db.from("licitacoes").upsert([...m.values()]);
  if (error) throw error;
  return m.size;
}

async function volta() {
  // reserva a vez: se a busca anterior ainda está rodando, esta não faz nada
  const { data: v, error: e0 } = await db.from("robo").update({ ocupado_ate: new Date(Date.now() + 100000).toISOString() })
    .eq("id", 1).lt("ocupado_ate", agora()).select();
  if (e0) throw e0;
  if (!v.length) return { modo: "volta", ocupado: true };
  const r = v[0], ini = r.pagina, n = r.ultima_volta ? 3 : 6;
  const upd: any = { ocupado_ate: agora() };
  try {
    const fim = dia(new Date(Date.now() + 5 * 365 * 864e5));
    const ps = Array.from({ length: n }, (_, i) => ini + i).filter((p) => p === ini || !r.total_paginas || p <= r.total_paginas);
    const res = await Promise.allSettled(ps.map(async (p) => {
      const d = await pagina(`/proposta?dataFinal=${fim}&pagina=${p}&tamanhoPagina=50`);
      return { d, n: await grava(d.data ?? []) };
    }));
    // avança só até a primeira página que falhou, para não pular nenhuma
    const falha = res.findIndex((x) => x.status === "rejected");
    const bons = falha < 0 ? res.length : falha;
    const ok = res.filter((x) => x.status === "fulfilled") as PromiseFulfilledResult<any>[];
    if (ok.length) {
      upd.ultima_busca = agora();
      const u = ok.find((x) => x.value.d.totalPaginas)?.value.d;
      if (u) { upd.total_paginas = u.totalPaginas; upd.total_registros = u.totalRegistros; }
    }
    const total = upd.total_paginas ?? r.total_paginas;
    upd.pagina = ini + bons;
    if (ini === 1 && bons) upd.volta_iniciada = agora();
    if (total && upd.pagina > total) { upd.pagina = 1; upd.ultima_volta = agora(); }
    return { modo: "volta", de: ini, gravadas: ok.reduce((s, x) => s + x.value.n, 0),
      falhas: res.filter((x) => x.status === "rejected").map((x: any) => erro(x.reason)) };
  } finally {
    await db.from("robo").update(upd).eq("id", 1);
  }
}

async function novas(modalidades: number[]) {
  const hoje = dia(new Date());
  const res = await Promise.allSettled(modalidades.map(async (m) => {
    const base = `/atualizacao?dataInicial=${hoje}&dataFinal=${hoje}&codigoModalidadeContratacao=${m}&tamanhoPagina=50&pagina=`;
    const a = await pagina(base + 1);
    let n = await grava(a.data ?? []);
    // a lista vem da mais antiga para a mais nova: o que acabou de mudar está no fim
    const t = a.totalPaginas ?? 0;
    for (const p of [t, t - 1].filter((p) => p > 1)) n += await grava((await pagina(base + p)).data ?? []);
    return n;
  }));
  const ok = res.filter((x) => x.status === "fulfilled") as PromiseFulfilledResult<number>[];
  if (ok.length) await db.from("robo").update({ ultima_busca: agora() }).eq("id", 1);
  return { modo: "novas", gravadas: ok.reduce((s, x) => s + x.value, 0),
    falhas: res.filter((x) => x.status === "rejected").map((x: any) => erro(x.reason)) };
}

Deno.serve(async (req) => {
  const { data: pode } = await db.rpc("confere_robo", { k: req.headers.get("x-robo") ?? "" });
  if (pode !== true) return new Response("negado", { status: 401 });
  try {
    const c = await req.json();
    const out = c.modo === "novas" ? await novas([6, 8, 4, 12]) : await volta();
    console.log(JSON.stringify(out));
    return Response.json(out);
  } catch (e) {
    console.error(erro(e));
    return Response.json({ erro: erro(e) }, { status: 500 });
  }
});
