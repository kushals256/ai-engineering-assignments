// Wraps untrusted text in a labelled tag. Any copy of the tag inside the text is
// neutralised so a user cannot "close" the block early and smuggle in instructions.
export function delimit(tag, text) {
  const safe = String(text ?? "").replace(new RegExp(`<\\s*/?\\s*${tag}\\s*>`, "gi"), `[${tag} tag removed]`);
  return `<${tag}>\n${safe}\n</${tag}>`;
}
