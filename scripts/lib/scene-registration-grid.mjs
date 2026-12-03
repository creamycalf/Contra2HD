// Shared X/Y landmarks preserve straight architectural axes across rows.
// This is texture registration only and cannot change native geometry.
export function registrationGrid(sourceX,targetX,sourceY,targetY){
 if(sourceX.length!==targetX.length||sourceY.length!==targetY.length||sourceX.length<2||sourceY.length<2)throw Error('Invalid registration grid');
 for(const values of [sourceX,targetX,sourceY,targetY])for(let i=0;i<values.length;i++)if(!Number.isFinite(values[i])||i&&values[i]<=values[i-1])throw Error('Registration axes must be finite and strictly increasing');
 const source=[],target=[];
 for(let y=0;y<sourceY.length;y++)for(let x=0;x<sourceX.length;x++){source.push([sourceX[x],sourceY[y]]);target.push([targetX[x],targetY[y]]);}
 return {source,target};
}
