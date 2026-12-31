// Escolhe onde os dados ficam: sem banco cadastrado = neste aparelho; com banco = nuvem (Firebase).
// As telas usam as mesmas funções nos dois casos.
import {firebaseConfig,fixo,CHAVE} from './firebase-config.js';
import * as local from './dados_local.js';
const ligado=!!firebaseConfig.apiKey;
const M=ligado?await import('./dados_nuvem.js'):local;
export const {modo,configurado,aoErroFila,iniciar,entrar,sair,resetSenha,temDono,primeiroAcesso,perfil,ouvir,consultar,lote,novoId,criarLogin,limparAparelho}=M;
export const banco={projeto:firebaseConfig.projectId||'',fixo};
export function ligarBanco(cfg){localStorage.setItem(CHAVE,JSON.stringify(cfg));location.reload()}
export function desligarBanco(){localStorage.removeItem(CHAVE);location.reload()}
// O que foi lançado sem banco, para enviar à nuvem depois de ligar.
export const doAparelho=col=>local.consultar(col,[]);
