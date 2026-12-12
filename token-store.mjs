import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';

function crypt(value,encrypt){
 if(process.platform!=='win32')throw Error('O armazenamento protegido requer Windows.');
 const operation=encrypt?'Protect':'Unprotect';
 const input=encrypt?'[Text.Encoding]::UTF8.GetBytes($payload)':'[Convert]::FromBase64String($payload)';
 const output=encrypt?'[Convert]::ToBase64String($result)':'[Text.Encoding]::UTF8.GetString($result)';
 const script=`$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $payload=[Console]::In.ReadToEnd(); $bytes=${input}; $result=[Security.Cryptography.ProtectedData]::${operation}($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write(${output})`;
 return new Promise((resolve,reject)=>{const proc=spawn(join(process.env.SystemRoot??'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),['-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:['pipe','pipe','pipe']});let result='';const timer=setTimeout(()=>{proc.kill();reject(Error('Tempo esgotado ao acessar a chave protegida.'));},15000);proc.stdout.setEncoding('utf8');proc.stdout.on('data',chunk=>{result+=chunk;});proc.stderr.resume();proc.stdin.on('error',()=>{});proc.on('error',()=>{clearTimeout(timer);reject(Error('Não foi possível acessar a proteção do Windows.'));});proc.on('close',code=>{clearTimeout(timer);if(code===0)resolve(result);else reject(Error('Não foi possível abrir ou salvar a chave neste usuário do Windows.'));});proc.stdin.end(value);});
}
export function createTokenStore({directory}={}){
 const root=directory??(process.env.LOCALAPPDATA?join(process.env.LOCALAPPDATA,'WizardsOnDeathMachines'):null);
 const path=()=>{if(!root)throw Error('Pasta local do Windows indisponível.');return join(root,'notion-token.dpapi');};
 return {
  async load(){let encrypted;try{encrypted=await readFile(path(),'utf8');}catch(e){if(e.code==='ENOENT')return '';throw e;}return crypt(encrypted,false);},
  async save(token){if(typeof token!=='string'||token.length<20||token.length>500)throw Error('Chave inválida.');const encrypted=await crypt(token,true);await mkdir(root,{recursive:true});const temp=path()+'.'+randomUUID()+'.tmp';try{await writeFile(temp,encrypted,{mode:0o600});await rename(temp,path());}finally{await rm(temp,{force:true});}}
 };
}
