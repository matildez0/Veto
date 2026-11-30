import fs from 'node:fs';
import { scoreVerifier } from '../local-llm-verifier-experiment.mjs';
try {
  const file=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  const report=await scoreVerifier(file);
  if(process.argv[3]) fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2));
  for(const key of ['keyword','model','guard','semantic','hybrid']) {
    const m=report[key]; const pct=x=>x==null?'n/a':`${(100*x).toFixed(1)}%`;
    console.log(`${key}: accuracy ${pct(m.accuracy)}, precision ${pct(m.suggestionPrecision)}, coverage ${pct(m.coverage)}, unknown FP ${pct(m.unknownFalsePositiveRate)}, invalid ${m.invalidOutputs}`);
  }
  console.log('Semantic vs keywords:',report.semanticVsKeyword,'Hybrid vs keywords:',report.hybridVsKeyword);
  console.log('Verifier requests:',report.attempted,'recorded milliseconds:',report.verifierLatencyMs);
} catch(e){console.error(e.message);process.exitCode=2;}
