// Camada de dados (modo ONLINE): login (Firebase Authentication) e banco (Cloud Firestore).
// O index.html só fala com estas funções. O teste local troca este arquivo por teste/dados_falso.js,
// e o modo offline usa outro dados.js com as MESMAS funções.
import {firebaseConfig} from './firebase-config.js';
const B='https://www.gstatic.com/firebasejs/10.12.2/';
let fa,au,fs,app,db,auth,erroFila=null;

export const modo='online';
export const configurado=()=>!!(firebaseConfig&&firebaseConfig.apiKey&&!/^COLE/.test(firebaseConfig.apiKey));
export const aoErroFila=fn=>{erroFila=fn};

export async function iniciar(aoUsuario){
  [fa,au,fs]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-firestore.js')]);
  app=fa.initializeApp(firebaseConfig);
  // Cache no aparelho: abre rápido e aceita lançamentos sem internet (envia depois).
  try{db=fs.initializeFirestore(app,{localCache:fs.persistentLocalCache({tabManager:fs.persistentMultipleTabManager()})})}
  catch(e){db=fs.getFirestore(app)}
  auth=au.getAuth(app);auth.languageCode='pt';
  au.onAuthStateChanged(auth,u=>aoUsuario(u?{uid:u.uid,email:u.email}:null));
}
export const entrar=(email,senha)=>au.signInWithEmailAndPassword(auth,email,senha);
export const sair=()=>au.signOut(auth);
// "Excluir todos os meus dados" (linha SAÚDE): sai da conta e apaga deste aparelho o cache do banco (IndexedDB do Firestore).
// Chame depois de apagar na nuvem. Depois dela o banco fica fechado: recarregue a página.
export async function limparAparelho(){
  try{await au.signOut(auth)}catch(e){}
  try{await fs.terminate(db);await fs.clearIndexedDbPersistence(db)}catch(e){}
}
export const resetSenha=email=>au.sendPasswordResetEmail(auth,email);

export async function temDono(){const s=await fs.getDoc(fs.doc(db,'sistema','dono'));return s.exists()}
// Primeiro acesso: cria o login e, no mesmo lote, o perfil de gestor e a marca de "dono" (as regras só deixam uma vez).
export async function primeiroAcesso(nome,email,senha){
  const c=await au.createUserWithEmailAndPassword(auth,email,senha),uid=c.user.uid;
  const b=fs.writeBatch(db);
  b.set(fs.doc(db,'usuarios',uid),{nome,email,papel:'gestor',ativo:true,criadoEm:new Date().toISOString()});
  b.set(fs.doc(db,'sistema','dono'),{uid});
  // Se as regras recusarem, apaga o login recém-criado para não sobrar um login sem acesso ocupando o e-mail.
  // Ainda sem dono = a recusa foi o e-mail (não é o combinado em firestore.rules): devolve uma mensagem clara.
  // Já com dono = devolve o erro como veio, e a tela avisa "Já existe um gestor: use Entrar".
  try{await b.commit()}catch(e){
    await c.user.delete().catch(()=>{});
    if(e&&e.code==='permission-denied'&&!(await temDono().catch(()=>true)))
      throw Object.assign(new Error('este e-mail não é o do gestor combinado na instalação do app, então não pode fazer o Primeiro acesso. Use o e-mail combinado ou fale com quem instalou o app.'),{code:'gc/nao-e-o-gestor'});
    throw e;
  }
  return {uid,email};
}
export async function perfil(uid){const s=await fs.getDoc(fs.doc(db,'usuarios',uid));return s.exists()?{id:uid,...s.data()}:null}

// filtros: lista de [campo, '==' ou 'in', valor]. Só igualdades: assim o Firestore não pede índice composto.
const consulta=(col,filtros)=>{let q=fs.collection(db,col);for(const [c,op,v] of filtros||[])q=fs.query(q,fs.where(c,op,v));return q};
// Escuta uma coleção (ou parte dela) e chama cb a cada mudança. Devolve a função que para de escutar.
export function ouvir(col,filtros,cb,erro){
  return fs.onSnapshot(consulta(col,filtros),s=>cb(s.docs.map(d=>({id:d.id,...d.data()})),s.metadata.fromCache),erro);
}
// Lê uma vez (histórico antigo, backup, conferências).
export async function consultar(col,filtros){const s=await fs.getDocs(consulta(col,filtros));return s.docs.map(d=>({id:d.id,...d.data()}))}
// Grava várias mudanças juntas (tudo ou nada; até 500 por lote). ops: [{col,id,op:'set'|'update'|'delete',data}]
// Sem internet, o Firestore guarda na fila e envia depois: devolve 'fila' após 4 s e, se o servidor recusar depois, avisa por aoErroFila.
export async function lote(ops){
  const b=fs.writeBatch(db);
  for(const o of ops){const r=fs.doc(db,o.col,o.id);if(o.op==='delete')b.delete(r);else if(o.op==='update')b.update(r,o.data);else b.set(r,o.data)}
  const p=b.commit();
  const r=await Promise.race([p.then(()=>'ok'),new Promise(ok=>setTimeout(()=>ok('fila'),4000))]);
  if(r==='fila')p.catch(e=>erroFila&&erroFila(e));
  return r;
}
export const novoId=(col='itens')=>fs.doc(fs.collection(db,col)).id;
// O gestor cria o login de outra pessoa sem sair da própria conta: usa uma segunda instância do Firebase.
export async function criarLogin(email,senha){
  const sec=fa.getApps().find(a=>a.name==='cadastro')||fa.initializeApp(firebaseConfig,'cadastro');
  const a2=au.getAuth(sec);
  await au.setPersistence(a2,au.inMemoryPersistence);
  const c=await au.createUserWithEmailAndPassword(a2,email,senha);
  const uid=c.user.uid;await au.signOut(a2);return uid;
}
