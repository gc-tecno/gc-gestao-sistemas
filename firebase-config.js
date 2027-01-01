// Banco do app. Enquanto estiver vazio aqui E no aparelho, os dados ficam só neste aparelho.
// O jeito normal de ligar é pelo app: Ajustes > Banco e conta (fica guardado em cada aparelho).
// Para ligar de uma vez em todos os aparelhos, preencha FIXO com o bloco do Firebase antes de publicar.
export const CHAVE='gc-gestao-sistemas-banco';
const FIXO={apiKey:'AIzaSyA0ABNzLM3qZKFkh_zktTtgKBv9wNByH14',authDomain:'gc-gestao-sistemas.firebaseapp.com',projectId:'gc-gestao-sistemas',storageBucket:'gc-gestao-sistemas.firebasestorage.app',messagingSenderId:'463003024594',appId:'1:463003024594:web:12676056f4296c3e10810b'};
let salvo=null;try{salvo=JSON.parse(localStorage.getItem(CHAVE))}catch(e){}
export const fixo=!!FIXO.apiKey;
export const firebaseConfig=fixo?FIXO:(salvo||FIXO);
