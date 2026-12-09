import { runSmartPipeline } from '../src/lib/smart-pipeline';

async function main() {
    const assemblyId = parseInt(process.argv[2] || '18');
    console.log(`Starting Smart Pipeline for Assembly ID: ${assemblyId}...`);
    const res = await runSmartPipeline(assemblyId);
    console.log('PIPELINE RESULT:', res);
}

main().catch(err => {
    console.error('CRITICAL PIPELINE ERROR:', err);
    process.exit(1);
});
