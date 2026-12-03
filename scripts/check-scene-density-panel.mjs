import{createServer}from'vite';
const pw=process.argv[2],server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5189,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});await server.listen();
try{process.argv=['node','check-whole-scene-candidate.mjs',pw,'1','2721,2800,3000','--url=http://127.0.0.1:5189','--candidate-manifest=output/production-6/resolution/panels/candidate.json','--output=output/production-6/resolution/panels/gameplay','--layers'];await import('./check-whole-scene-candidate.mjs');}finally{await server.close();}
