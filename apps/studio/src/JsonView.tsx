import { CodeBlock, Stack } from "@dna/web"

/** CodeBlock's contract caps each block at 20 KB; large specs stay inspectable. */
export function JsonView({ value, filename = "contract.json" }: { value: unknown; filename?: string }) {
  const code = JSON.stringify(value, null, 2)
  const chunks: string[] = []
  for (let offset = 0; offset < code.length; offset += 18000) chunks.push(code.slice(offset, offset + 18000))
  return <Stack gap="sm">{chunks.map((chunk, i) => <CodeBlock key={i} code={chunk} language="json" filename={chunks.length === 1 ? filename : `${filename} · part ${i + 1}/${chunks.length}`} wrap />)}</Stack>
}
