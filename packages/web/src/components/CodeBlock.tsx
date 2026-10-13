import { CodeBlockContract, type InputPropsOf } from "@dna/contracts"
import { useId } from "react"
import { useCopy } from "../lib/copy.ts"
import { parseProps } from "../lib/contract.ts"
import { EnclosedContext } from "../lib/enclosure.ts"
import { Button } from "./Button.tsx"

export type CodeBlockProps = InputPropsOf<typeof CodeBlockContract> & { onCopy?: (code: string) => void }

/**
 * Code in a box with its language or file name and a copy button. Line numbers are drawn beside each line and
 * can't be selected, so a copy takes only the code.
 */
export function CodeBlock(props: CodeBlockProps) {
  const p = parseProps(CodeBlockContract, props)
  const id = useId()
  const [copied, copy] = useCopy()
  const lines = p.code.split("\n")
  const flow = p.wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre"
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col min-w-none bg-bg-surface stroke border-border-default rounded-md text-fg-default" data-dna="CodeBlock">
      <EnclosedContext value>
        <div className="flex items-center justify-between gap-sm ps-md pe-2xs py-2xs rule-bottom">
          <span id={id} className="font-code text-label-sm text-fg-muted truncate min-w-none">
            {p.filename ?? p.language ?? "Code"}
          </span>
          <Button
            label={copied ? "Copied" : "Copy code"}
            iconStart={copied ? "check" : "copy"}
            hideLabel
            variant="tertiary"
            size="sm"
            onPress={() => {
              copy(p.code)
              props.onCopy?.(p.code)
            }}
          />
        </div>
      </EnclosedContext>
      <pre
        // Scrolling code must be reachable from the keyboard to be scrolled.
        {...(!p.wrap && { tabIndex: 0 })}
        className={`code-scroll m-none p-md font-code text-code-md ${p.wrap ? "" : "overflow-x-auto"}`}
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
