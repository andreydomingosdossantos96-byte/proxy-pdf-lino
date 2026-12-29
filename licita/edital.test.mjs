// node licita/edital.test.mjs
import{readFileSync}from'node:fs';import assert from'node:assert/strict';
const{analisa}=await import('data:text/javascript;base64,'+readFileSync(new URL('../public/licita/edital.js',import.meta.url)).toString('base64'));
const v=(t,id)=>{const a=analisa([t]).find(x=>x.id===id);return!a.achou?'nada':a.nao?'nao':'sim'};
for(const[t,id,e]of[
 ['Será admitida a apresentação de um ou mais atestados, permitindo-se o somatório para comprovação da capacidade técnica. Não serão exigidos quantitativos mínimos, prazos máximos ou locais específicos.','atestado','sim'],
 ['Não serão exigidos quantitativos mínimos nos atestados de capacidade técnica apresentados.','atestado','sim'],
 ['Não será exigido atestado de capacidade técnica.','atestado','nao'],
 ['A licitante deverá apresentar atestado de capacidade técnica. Fica dispensada a visita técnica.','atestado','sim'],
 ['A licitante deverá apresentar atestado de capacidade técnica. Fica dispensada a visita técnica.','visita','nao'],
 ['Vistoria 4.17. Não se faz necessária a realização de vistoria, uma vez que se trata de aquisição.','visita','nao'],
 ['Não será exigida garantia de execução contratual.','garantia','nao'],
 ['Será exigida garantia de execução de 5% do contrato.','garantia','sim'],
 ['Constitui infração deixar de apresentar amostra; multa.','amostra','nada'],
 ['O classificado em primeiro lugar deverá apresentar amostra em 5 dias.','amostra','sim'],
 ['A entrega ocorrerá em até 30 (trinta) dias corridos.','entrega','sim'],
 ['Texto sem nada.','balanco','nada'],
])assert.equal(v(t,id),e,`${id}: ${t}`);
console.log('12 casos ok');
