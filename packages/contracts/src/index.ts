export * from "./define.ts"
export * from "./tokens.ts"
export * from "./contracts/button.contract.ts"
export * from "./contracts/dialog-trigger.contract.ts"
export * from "./contracts/dialog.contract.ts"
export * from "./contracts/grid.contract.ts"
export * from "./contracts/icon.contract.ts"
export * from "./contracts/stack.contract.ts"
export * from "./contracts/surface.contract.ts"
export * from "./contracts/text-field.contract.ts"
export * from "./contracts/text.contract.ts"

import { ButtonContract } from "./contracts/button.contract.ts"
import { DialogTriggerContract } from "./contracts/dialog-trigger.contract.ts"
import { DialogContract } from "./contracts/dialog.contract.ts"
import { GridContract } from "./contracts/grid.contract.ts"
import { IconContract } from "./contracts/icon.contract.ts"
import { StackContract } from "./contracts/stack.contract.ts"
import { SurfaceContract } from "./contracts/surface.contract.ts"
import { TextFieldContract } from "./contracts/text-field.contract.ts"
import { TextContract } from "./contracts/text.contract.ts"

/** Every contract, keyed by component name. This is the catalog agents and spec validators read. */
export const catalog = {
  Stack: StackContract,
  Grid: GridContract,
  Surface: SurfaceContract,
  Text: TextContract,
  Icon: IconContract,
  Button: ButtonContract,
  TextField: TextFieldContract,
  Dialog: DialogContract,
  DialogTrigger: DialogTriggerContract,
} as const
