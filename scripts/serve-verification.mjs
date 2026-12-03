import {createServer} from 'vite';
// Long power-on replays must not be reset by development hot reload.
const server=await createServer({configFile:false,server:{host:'127.0.0.1',port:5177,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/dist/**']}}});
await server.listen();console.log('Verification server http://127.0.0.1:5177; hot reload disabled.');
