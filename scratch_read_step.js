const fs = require('fs');
const readline = require('readline');

async function search() {
  const fileStream = fs.createReadStream('C:/Users/creatiAV/.gemini/antigravity/brain/6fa16533-02c4-486b-bc5d-6172a662be8c/.system_generated/logs/transcript_full.jsonl');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  for await (const line of rl) {
    if (line.includes('2961') && line.includes('ReplacementContent')) {
      const obj = JSON.parse(line);
      for (const tc of obj.tool_calls) {
        console.log(tc.args.ReplacementContent.substring(7500, 10000));
      }
      break;
    }
  }
}
search();
