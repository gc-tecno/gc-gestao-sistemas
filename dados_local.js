// Camada de dados (modo OFFLINE): tudo fica guardado NESTE aparelho (localStorage), sem login e sem internet.
// Tem as MESMAS funções do dados.js online: para o app virar online depois, basta trocar este arquivo
// (e acrescentar firebase-config.js + firestore.rules). O index.html não muda.
// Limite prático: uns 5 MB de dados. Para mais que isso (fotos, milhares de registros), passar para IndexedDB.
const K='gc-gestao-sistemas-dados',ouvintes=[];
let B;try{B=JSON.parse(localStorage.getItem(K))}catch(e){}
if(!B||!B.c)B={c:{}};
function salvar(){
  try{localStorage.setItem(K,JSON.stringify(B))}
  catch(e){throw Object.assign(new Error('O aparelho ficou sem espaço para os dados. Baixe um backup e apague registros antigos.'),{code:'sem-espaco'})}
}
const copia=o=>JSON.parse(JSON.stringify(o));
const filtrar=(col,filtros)=>Object.entries(B.c[col]||{}).filter(([i,d])=>(filtros||[]).every(([c,op,v])=>op==='in'?v.includes(d[c]):d[c]===v)).map(([i,d])=>({id:i,...copia(d)}));

export const modo='offline';
export const configurado=()=>true;
export const aoErroFila=()=>{};
// Sem login: quem usa o aparelho é o dono de tudo.
const EU={uid:'local',email:''};
export async function iniciar(fn){setTimeout(()=>fn(EU),0)}
export async function perfil(){const e=(B.c.config||{}).perfil||{};return {id:'local',nome:e.nome||'',papel:'gestor',ativo:true}}
export async function sair(){}
export async function entrar(){}
export async function resetSenha(){}
export async function temDono(){return true}
export async function primeiroAcesso(){return EU}
// "Excluir todos os meus dados" (linha SAÚDE): apaga deste aparelho tudo o que o app guardou.
export async function limparAparelho(){localStorage.removeItem(K);B={c:{}}}
export async function criarLogin(){throw Object.assign(new Error('Este app funciona sem login.'),{code:'sem-login'})}

export function ouvir(col,filtros,cb){
  const o={dispara(){cb(filtrar(col,filtros),false)}};
  ouvintes.push(o);setTimeout(()=>o.dispara(),0);
  return ()=>{const i=ouvintes.indexOf(o);if(i>=0)ouvintes.splice(i,1)};
}
export async function consultar(col,filtros){return filtrar(col,filtros)}
export async function lote(ops){
  const antes=JSON.stringify(B);
  try{
    for(const o of ops){const c=B.c[o.col]||(B.c[o.col]={});
      if(o.op==='delete')delete c[o.id];
      else if(o.op==='update'){if(!c[o.id])throw {code:'not-found',message:'Não existe'};Object.assign(c[o.id],copia(o.data))}
      else c[o.id]=copia(o.data)}
    salvar();
  }catch(e){B=JSON.parse(antes);throw e}   // tudo ou nada, como no Firestore
  for(const o of ouvintes)o.dispara();
  return 'ok';
}
export const novoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
