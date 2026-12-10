// Step 2 and Step 4 of the guide: test the lookup and the tool without AI.
// Run: node 04-university-helpdesk/tool-check.js
import { getUniversityInformation } from "./lookup.js";
import { universityInfoTool } from "./tools.js";

console.log("lookup('  Library '):", getUniversityInformation("  Library "));
console.log("lookup('hostel wifi'):", getUniversityInformation("hostel wifi"));
console.log("tool.invoke({topic:'fees'}):", await universityInfoTool.invoke({ topic: "fees" }));
try {
  await universityInfoTool.invoke({ topic: 42 });
} catch (e) {
  console.log("tool.invoke({topic:42}) rejected by Zod:", e.name);
}
