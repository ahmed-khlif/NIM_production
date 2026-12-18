/* Isolated benchmark: original algorithm, no framework/DB. Run with source directory argument. */
const fs=require('fs'), path=require('path'), os=require('os'), {performance}=require('perf_hooks'), assert=require('assert/strict');
const ts=require('typescript');
const source=process.argv[2];if(!source)throw Error('Pass path to api/src/faconnage');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'nim-bench-'));
for(const name of ['cutting-optimizer','faconnage.types','highs-cutting-solver']){
 const text=fs.readFileSync(path.join(source,name+'.ts'),'utf8');
 fs.writeFileSync(path.join(tmp,name+'.js'),ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,experimentalDecorators:true}}).outputText);
}
// The only framework dependency is the decorator, irrelevant to this pure calculation.
fs.mkdirSync(path.join(tmp,'node_modules/@nestjs/common'),{recursive:true});fs.writeFileSync(path.join(tmp,'node_modules/@nestjs/common/index.js'),'exports.Injectable=()=>target=>target;');
const {CuttingOptimizer}=require(path.join(tmp,'cutting-optimizer.js'));
const {RawStockLimitError}=require(path.join(tmp,'faconnage.types.js'));
const cases=[
 ['I1',[6000],[[1997,3],[2997,2]],3],
 ['I2',[8000,10000],[[9000,1],[2000,4]],0],
 ['I3',[6000,7500],[[3200,5],[1800,4],[900,3]],3],
 ['I4',[6000,12000],[[2997,4]],3],
 ['I5',[6000,9000,12000],[[2700,8],[1850,6],[950,10]],3],
 ['I6',[6000,12000],[[5000,3]],3,[1,1]],
 ['I7',[6000],[[2400,6],[1800,6],[1200,6]],3],
 ['I8',[6000,9000],[[4100,4],[2900,4],[1800,4],[800,4]],3]
];
function validate(plan,input){assert(plan);const counts=new Map(),stock=new Map();let raw=0,used=0; for(const b of plan.bars){let u=0;for(const c of b.cuts){counts.set(c.lengthMm,(counts.get(c.lengthMm)||0)+c.quantity);u+=(c.lengthMm+input.kerfMm)*c.quantity;}assert(u<=b.rawLengthMm); assert.equal(b.usedLengthMm,u);raw+=b.rawLengthMm;used+=u;stock.set(b.rawLengthMm,(stock.get(b.rawLengthMm)||0)+1)}for(const r of input.requirements)assert.equal(counts.get(r.lengthMm),r.quantity);assert.equal([...counts.values()].reduce((a,b)=>a+b,0),input.requirements.reduce((a,b)=>a+b.quantity,0));for(const r of input.rawLengths){if(r.quantity!==undefined)assert((stock.get(r.lengthMm)||0)<=r.quantity)}assert.equal(plan.totalRawLengthMm,raw);assert.equal(plan.totalWasteMm,raw-used);assert.equal(plan.totalBars,plan.bars.length);}
function med(a){return a.sort((a,b)=>a-b)[Math.floor(a.length/2)]}
(async()=>{const opt=new CuttingOptimizer(); const results=[];for(const [id,lengths,req,kerf,limits] of cases){const input={profile:id,kerfMm:kerf,requirements:req.map(([lengthMm,quantity])=>({lengthMm,quantity})),rawLengths:lengths.map((lengthMm,i)=>({lengthMm,...(limits?{quantity:limits[i]}:{})}))}; const normalized=opt.normalizeRequirements(input.requirements);const stock=limits?new Map(input.rawLengths.map(x=>[x.lengthMm,x.quantity])):undefined;const bfd=()=>opt.bestFitDecreasing(normalized,lengths,kerf,stock);const hybrid=()=>opt.optimize(input);let a=bfd(),b=await hybrid();validate(a,input);validate(b,input);let at=[],bt=[];for(let i=0;i<21;i++){let t=performance.now();a=bfd();at.push(performance.now()-t);t=performance.now();b=await hybrid();bt.push(performance.now()-t);} validate(a,input);validate(b,input);assert(b.totalWasteMm<=a.totalWasteMm);results.push({id,input,bfd:a,hybrid:b,bfdMedianMs:med(at),hybridMedianMs:med(bt)});console.error(id,a.totalWasteMm,b.totalWasteMm,b.diagnostics.method);}
let negative=0;for(const input of [{profile:'stock',kerfMm:0,requirements:[{lengthMm:3000,quantity:3}],rawLengths:[{lengthMm:6000,quantity:1}]},{profile:'kerf',kerfMm:3,requirements:[{lengthMm:4000,quantity:3}],rawLengths:[{lengthMm:12000,quantity:1}]}]){try{await opt.optimize(input);throw Error('expected rejection')}catch(e){assert(e instanceof RawStockLimitError);negative++;}}
console.log(JSON.stringify({environment:{node:process.version,cpu:os.cpus()[0].model,platform:os.platform(),repetitions:21,highsAvailable:await opt.highs.available()},negative,results},null,2));fs.rmSync(tmp,{recursive:true,force:true});})().catch(e=>{console.error(e);process.exit(1)});
