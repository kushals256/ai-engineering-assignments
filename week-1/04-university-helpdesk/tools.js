import { tool } from "langchain";
import { z } from "zod";
import { getUniversityInformation } from "./lookup.js";
import { KNOWN_TOPICS } from "./data.js";

export const universityInfoTool = tool(
  async ({ topic }) => {
    const result = getUniversityInformation(topic);
    console.log(`[tool] get_university_information topic="${topic}" found=${result.found}`);
    return JSON.stringify(result);
  },
  {
    name: "get_university_information",
    description:
      `Look up official university policy for ONE topic. Known topics: ${KNOWN_TOPICS.join(", ")}. ` +
      "Call it once per topic; call it several times for questions about several topics. " +
      "Returns found=false when the university has no information on the topic.",
    schema: z.object({
      topic: z.string().min(1).max(60).describe(`A single topic keyword, e.g. one of: ${KNOWN_TOPICS.join(", ")}`),
    }),
  },
);
