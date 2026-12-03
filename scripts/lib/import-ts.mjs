import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
const cache=new Map();
export function tsUrl(file) {
 file=path.resolve(file);if(cache.has(file))return cache.get(file);
 let code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 code=code.replace(/from ['"](\.[^'"]+)['"]/g,(_,specifier)=>`from '${tsUrl(path.resolve(path.dirname(file),specifier.endsWith('.ts')?specifier:specifier+'.ts'))}'`);
 const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');cache.set(file,url);return url;
}
export const importTs=file=>import(tsUrl(file));
