// Lê o edital no próprio aparelho e aponta os trechos que mais pegam o lojista de surpresa.
const limpa=s=>{let o='';for(const c of s)o+=(c.normalize('NFD')[0]||' ').toLowerCase();return o};
const D='\\d+ ?(?:\\([^)]{1,30}\\))? ?(?:dias?|horas?)';
export const TEMAS=[
 ['atestado','Atestado de venda anterior',/atestados?\b/g,'Pode barrar quem nunca vendeu para o governo.'],
 ['balanco','Balanço da empresa',/balancos? patrimonia(?:l|is)/g,'Fale com o contador antes.'],
 ['amostra','Amostra do produto',/amostras?\b/g,'Você pode ter que enviar o produto antes.'],
 ['visita','Visita ao local',/vistoria|visita tecnica/g,'Pode exigir viagem.'],
 ['garantia','Garantia em dinheiro',/garantia (?:de|da|do) (?:proposta|execucao|contrato)|garantia contratual/g,'Pode exigir dinheiro parado.'],
 ['entrega','Prazo de entrega',new RegExp(`(?:entreg|forneciment)[^.;]{0,110}?${D}|${D}[^.;]{0,90}?(?:entrega|(?:ordem|autorizacao|solicitacao) de (?:fornecimento|compra)|empenho)`,'g'),'Veja se o seu fornecedor consegue.'],
 ['pagamento','Prazo de pagamento',new RegExp(`pagamento[^.;]{0,130}?${D}`,'g'),'Você precisa aguentar até receber.']];
const RUIM=/deixar de|desacordo|falsific|sanc|infrac|multa|recurso|impugna|intimac/,NAO=/nao (?:se |sera|serao|havera|e |ha )[^.;]{0,45}(?:exig|necess|obrigat|requer)|dispensad|sem (?:exigencia|necessidade)|facultativ/;
export function analisa(paginas){
 const r=[];
 for(const[id,nome,rx,dica]of TEMAS){
  let melhor=null;
  paginas.forEach((orig,i)=>{const t=limpa(orig);for(const m of t.matchAll(rx)){
   const a=Math.max(0,m.index-140),b=Math.min(t.length,m.index+m[0].length+170),v=t.slice(a,b);
   let n=0;if(RUIM.test(v))n-=4;if(/devera|exig|apresent|obrigat|comprov|prazo|sera/.test(v))n+=2;if(NAO.test(v))n+=3;if(id==='entrega'&&/entrega/.test(m[0]))n+=1;if(id==='entrega'&&/proposta|recurso|document/.test(m[0]))n-=3;
   if(!melhor||n>melhor.n)melhor={n,pagina:i+1,nao:NAO.test(v),trecho:(a?'…':'')+orig.slice(a,b).replace(/\s+/g,' ').trim()+(b<t.length?'…':'')}}});
  if(melhor&&melhor.n<=-2&&id!=='atestado')melhor=null;
  r.push({id,nome,dica,achou:!!melhor,...melhor});
 }
 return r;
}
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
export async function leEdital(arquivos,url,avisa){
 const ed=[...arquivos].sort((a,b)=>(/edital/i.test(b.tipoDocumentoNome)?1:0)-(/edital/i.test(a.tipoDocumentoNome)?1:0));
 avisa('Baixando o edital…');
 let pdfs=[],outro='';
 for(const x of ed.slice(0,3)){
  const r=await fetch(url(x),{signal:AbortSignal.timeout(90000)});if(!r.ok)continue;
  const b=new Uint8Array(await r.arrayBuffer());
  if(b[0]===0x25&&b[1]===0x50)pdfs.push([x.titulo||'Edital',b]);
  else if(b[0]===0x50&&b[1]===0x4b){
   if(!window.fflate)await script('/licita/lib/fflate.js');
   const z=window.fflate.unzipSync(b,{filter:f=>/\.pdf$/i.test(f.name)&&f.originalSize<4e7});
   pdfs.push(...Object.entries(z).sort((a,b)=>/edital/i.test(b[0])-/edital/i.test(a[0])).slice(0,3));
   if(!pdfs.length)outro='zip sem PDF';
  }else outro=b[0]===0x52&&b[1]===0x61?'RAR':'outro formato';
  if(pdfs.length)break;
 }
 if(!pdfs.length)throw Error(outro?'O edital está em '+outro+', que o app não abre. Baixe em Documentos.':'Não consegui baixar o edital agora.');
 const lib=await import('/licita/lib/pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc='/licita/lib/pdf.worker.min.mjs';
 const paginas=[],de=[];let letras=0;
 for(const[nome,b]of pdfs.slice(0,2)){
  const doc=await lib.getDocument({data:b,isEvalSupported:false}).promise,t=Math.min(doc.numPages,200);
  for(let i=1;i<=t;i++){if(i%4===1)avisa(`Lendo página ${i} de ${t}…`);const p=await doc.getPage(i),c=await p.getTextContent();const s=c.items.map(x=>x.str+(x.hasEOL?' ':'')).join(' ').replace(/ +/g,' ');letras+=s.length;paginas.push(s);de.push([nome.split('/').pop(),i]);p.cleanup()}
  doc.destroy();if(paginas.length>120)break;
 }
 if(letras/paginas.length<150)throw Error('Este edital é uma foto escaneada, e o app não consegue ler. Abra em Documentos.');
 return{total:paginas.length,achados:analisa(paginas).map(a=>a.achou?{...a,arquivo:de[a.pagina-1][0],pagina:de[a.pagina-1][1]}:a)};
}
