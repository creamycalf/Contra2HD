// Compatibility entry: artwork samples only; full flow validation is deferred.
process.argv.splice(3,0,'2','output/stage-2-detail-review');
await import('./capture-art-review.mjs');
