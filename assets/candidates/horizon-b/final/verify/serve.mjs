import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5203,strictPort:true,watch:null,hmr:false}});
await server.listen();
