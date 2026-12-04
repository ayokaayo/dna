import { CodeBlockContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { useCopy } from "../lib/copy.ts"
import { parseProps } from "../lib/contract.ts"
import { IconAction, IconActions } from "../lib/agent.tsx"

export type CodeBlockProps = InputPropsOf<typeof CodeBlockContract> & { onCopy?: (code: string) => void }

/**
 * Code on a sunken fill with its language or file name and a copy button. No stroke, so it sits inside an
 * approval or a tool call without nesting lines. Line numbers can't be selected, so a copy takes only the code.
 */
export function CodeBlock(props: CodeBlockProps) {
  const p = parseProps(CodeBlockContract, props)
  const id = useId()
  const [copied, copy] = useCopy()
  const lines = p.code.split("\n")
  const flow = p.wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre"
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col min-w-none bg-bg-sunken stroke border-border-default rounded-md text-fg-default" data-dna="CodeBlock">
      <div className="flex items-center justify-between gap-sm px-md pt-2xs">
        <span id={id} className="font-code text-label-sm text-fg-muted truncate min-w-none">
          {p.filename ?? p.language ?? "Code"}
        </span>
        <IconActions label="Code actions" align="end">
          <IconAction
            label={copied ? "Copied" : "Copy code"}
            icon={copied ? "check" : "copy"}
            onPress={() => {
              copy(p.code)
              props.onCopy?.(p.code)
            }}
          />
        </IconActions>
      </div>
      <pre
        // Scrolling code must be reachable from the keyboard to be scrolled.
        {...(!p.wrap && { tabIndex: 0 })}
        className={`code-scroll m-none px-md pt-2xs pb-md font-code text-code-md ${p.wrap ? "" : "overflow-x-auto"}`}
      >
        <code className={p.lineNumbers ? "flex flex-col" : flow}>
          {p.lineNumbers
            ? lines.map((line, i) => (
                <span key={i} className="flex">
                  <span aria-hidden className="shrink-0 w-[4ch] pe-md text-end select-none text-fg-subtle">{i + 1}</span>
                  <span className={`min-w-none ${flow}`}>{line || "\n"}</span>
                </span>
              ))
            : p.code}
        </code>
      </pre>
      {copied && <span role="status" className="sr-only">Copied</span>}
    </div>
  )
}
