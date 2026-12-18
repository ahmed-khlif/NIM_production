/* NIM Production — reproducible comparison using the project's own optimizer.
 * Run from any folder: node run-comparison.cjs <api-directory> [--mode internal|full|both]
 * No database, no HTTP requests, no changes to the source. A temporary folder is removed.
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const { createRequire } = require('node:module');
const { performance } = require('node:perf_hooks');
const assert = require('node:assert/strict');
const args = process.argv.slice(2);
function option(name, fallback) { const i = args.indexOf(name); return i < 0 ? fallback : args[i + 1]; }
const api = path.resolve(args[0] || 'apps/api');
const mode = option('--mode', 'both');
const suite = option('--suite', 'reference');
const repetitions = Number(option('--reps', suite === 'extended' ? '3' : '21'));
const out = path.resolve(option('--out', `nim-bench-${mode}-${suite}`));
assert(['internal','full','both'].includes(mode), 'Invalid --mode');
assert(['reference','extended'].includes(suite), 'Invalid --suite');
assert(Number.isInteger(repetitions) && repetitions > 0 && repetitions <= 101, 'Invalid --reps');
const apiRequire = createRequire(path.join(api,'package.json'));
let ts;
try { ts = apiRequire('typescript'); } catch { ts = require('typescript'); }
const reference = [
 ['I1',[6000],[[1997,3],[2997,2]],3],
 ['I2',[8000,10000],[[9000,1],[2000,4]],0],
 ['I3',[6000,7500],[[3200,5],[1800,4],[900,3]],3],
 ['I4',[6000,12000],[[2997,4]],3],
 ['I5',[6000,9000,12000],[[2700,8],[1850,6],[950,10]],3],
 ['I6',[6000,12000],[[5000,3]],3,[1,1]],
 ['I7',[6000],[[2400,6],[1800,6],[1200,6]],3],
 ['I8',[6000,9000],[[4100,4],[2900,4],[1800,4],[800,4]],3],
];
// Separate stress cases, not part of the published eight-instance totals.
const extended = [
 ['E1',[6000,12000],[[2400,25],[1800,25],[1200,25]],3],
 ['E2',[6000,9000,12000],[[2700,40],[1850,30],[950,50]],3],
 ['E3',[6000,12000],Array.from({length:12},(_,i)=>[450+i*110,12]),3],
 ['E4',[6000,9000,12000],Array.from({length:16},(_,i)=>[300+i*95,20]),3],
];
const toInput = ([id,lengths,req,kerf,limits]) => ({profile:id,kerfMm:kerf,requirements:req.map(([lengthMm,quantity])=>({lengthMm,quantity})),rawLengths:lengths.map((lengthMm,i)=>({lengthMm,...(limits?{quantity:limits[i]}:{})}))});
function validate(plan,input) {
 assert(plan,'No plan'); const counts=new Map(), stock=new Map(), allowed=new Set(input.rawLengths.map(r=>r.lengthMm));
 const required=new Map(input.requirements.map(r=>[r.lengthMm,r.quantity])); let raw=0, used=0;
 for(const b of plan.bars){assert(allowed.has(b.rawLengthMm)); let u=0;
  for(const c of b.cuts){assert(required.has(c.lengthMm));assert(Number.isInteger(c.quantity)&&c.quantity>0);counts.set(c.lengthMm,(counts.get(c.lengthMm)||0)+c.quantity);u+=(c.lengthMm+input.kerfMm)*c.quantity;}
  assert(u<=b.rawLengthMm && u>0);assert.equal(b.usedLengthMm,u);assert.equal(b.wasteMm,b.rawLengthMm-u);raw+=b.rawLengthMm;used+=u;stock.set(b.rawLengthMm,(stock.get(b.rawLengthMm)||0)+1);
 }
 for(const [l,q] of required)assert.equal(counts.get(l),q,`Demand ${l}`);
 for(const r of input.rawLengths)if(r.quantity!==undefined)assert((stock.get(r.lengthMm)||0)<=r.quantity,'Stock exceeded');
 assert.equal(plan.totalRawLengthMm,raw);assert.equal(plan.totalUsedLengthMm,used);assert.equal(plan.totalWasteMm,raw-used);assert.equal(plan.totalBars,plan.bars.length);
}
function median(values){const a=[...values].sort((a,b)=>a-b),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2;}
async function measure(fn,input,allowNull=false){
 let plan=await fn(); if(plan)validate(plan,input); else if(!allowNull)throw Error('Unexpected infeasible plan');
 const times=[]; for(let i=0;i<repetitions;i++){let t=performance.now();const p=await fn();times.push(performance.now()-t);if(p)validate(p,input);else assert(allowNull);assert.equal(Boolean(p),Boolean(plan),'Feasibility changed during runs');if(p&&plan){assert.equal(p.totalWasteMm,plan.totalWasteMm,'Waste changed across repetitions');assert.equal(p.totalBars,plan.totalBars,'Bar count changed across repetitions');assert.equal(p.diagnostics?.method,plan.diagnostics?.method,'Solver path changed across repetitions');}}
 return {plan, medianMs:median(times),timesMs:times,feasible:!!plan};
}
async function main(){
 const dir=path.join(api,'src','faconnage');
 const tmp=fs.mkdtempSync(path.join(api,'.nim-bench-'));
 try{
  fs.writeFileSync(path.join(tmp,'package.json'),'{"type":"commonjs"}');
  const hashes={};
  for(const name of ['cutting-optimizer','faconnage.types','highs-cutting-solver']){
   const f=path.join(dir,name+'.ts'),text=fs.readFileSync(f,'utf8');hashes[name]=crypto.createHash('sha256').update(text).digest('hex');
   fs.writeFileSync(path.join(tmp,name+'.js'),ts.transpileModule(text,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,experimentalDecorators:true}}).outputText);
  }
  // Isolated archive can lack NestJS. Only its class decorator is neutralized.
  let decoratorStub=false;
  try{apiRequire.resolve('@nestjs/common');}catch{decoratorStub=true;const d=path.join(tmp,'node_modules','@nestjs','common');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,'index.js'),'exports.Injectable=()=>target=>target;');}
  const {CuttingOptimizer}=require(path.join(tmp,'cutting-optimizer.js'));
  const {RawStockLimitError}=require(path.join(tmp,'faconnage.types.js'));
  const normal=new CuttingOptimizer(), internal=new CuttingOptimizer();
  assert(internal.highs && typeof internal.highs.available==='function','Optimizer structure changed; review harness');
  const highsAvailable=mode==='internal'?null:await normal.highs.available();
  if(mode!=='internal'&&!highsAvailable)throw Error('HiGHS unavailable. Install the API workspace dependencies and verify its native/WASM loader. No result will be labelled HiGHS.');
  // Test-only switch: use the existing fallback path, never replace its algorithm.
  internal.highs.available=async()=>false;
  const methods={...(mode!=='full'?{internal}:{}),...(mode!=='internal'?{full:normal}:{})};
  const results=[];
  for(const tuple of (suite==='reference'?reference:extended)){
   const input=toInput(tuple);const norm=normal.normalizeRequirements(input.requirements);const lengths=input.rawLengths.map(r=>r.lengthMm).sort((a,b)=>a-b);const stock=new Map(input.rawLengths.filter(r=>r.quantity!==undefined).map(r=>[r.lengthMm,r.quantity]));
   const bfd=await measure(()=>normal.bestFitDecreasing(norm,lengths,input.kerfMm,stock.size?stock:undefined),input,true);
   const optimized={};for(const [name,opt] of Object.entries(methods)){
    optimized[name]=await measure(()=>opt.optimize(input),input);
    if(bfd.plan){const p=optimized[name].plan;assert(p.totalWasteMm<bfd.plan.totalWasteMm||(p.totalWasteMm===bfd.plan.totalWasteMm&&p.totalBars<=bfd.plan.totalBars),'Optimized plan worse than BFD');}
    console.error(tuple[0],name,optimized[name].plan.diagnostics.method,optimized[name].plan.status,optimized[name].plan.totalWasteMm,'mm');
   }
   results.push({id:tuple[0],input,bfd,optimized});
  }
  const negatives=[];
  for(const input of [{profile:'stock',kerfMm:0,requirements:[{lengthMm:3000,quantity:3}],rawLengths:[{lengthMm:6000,quantity:1}]},{profile:'kerf',kerfMm:3,requirements:[{lengthMm:4000,quantity:3}],rawLengths:[{lengthMm:12000,quantity:1}]}]){
   for(const [name,opt] of Object.entries(methods)){await assert.rejects(()=>opt.optimize(input),RawStockLimitError);negatives.push({id:input.profile,mode:name,result:'expected rejection'});}
  }
  const rows=[];for(const x of results){for(const [name,r] of Object.entries({bfd:x.bfd,...x.optimized})){const p=r.plan;rows.push([x.id,name,p?.diagnostics?.method||'BFD',p?.status|| (p?'HEURISTIC':'NO_PLAN'),p?.totalBars??'',p?.totalRawLengthMm??'',p?.totalWasteMm??'',p?.utilizationRate??'',r.medianMs.toFixed(6),p?.diagnostics?.generatedPatternCount??'',p?.diagnostics?.columnGenerationIterations??'',p?.diagnostics?.columnGenerationConverged??'',p?.diagnostics?.exhaustivePatternSet??'']);}}
  const environment={node:process.version,typescript:ts.version,cpu:os.cpus()[0]?.model,platform:os.platform(),repetitions,suite,mode,highsAvailable,decoratorStub,hashes,highsResolved:mode==='internal'?null:apiRequire.resolve('highs')};
  fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({environment,results,negatives},null,2));fs.writeFileSync(path.join(out,'summary.csv'),['instance,mode,method,status,bars,raw_mm,waste_mm,utilization_pct,median_ms,patterns,column_iterations,column_converged,exhaustive_patterns',...rows.map(r=>r.join(','))].join('\n')+'\n');
  const full=results.map(r=>r.optimized.full?.plan.diagnostics.method).filter(Boolean);console.log(`PASS: ${results.length} instances, ${negatives.length} expected rejections. Results: ${out}`);if(full.length)console.log('Actual full-engine methods:',[...new Set(full)].join(', '));
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
