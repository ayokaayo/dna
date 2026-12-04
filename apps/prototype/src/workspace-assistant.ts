/** The pilot's bounded workspace script. It explains actions; it never silently edits settings. */
export function workspaceReply(text: string): { kind: "summary" } | { kind: "answer"; text: string } {
  if (/summary|overview|at a glance/i.test(text)) return { kind: "summary" }
  if (/save|saving|persist|reload|retry/i.test(text)) return { kind: "answer", text: "Choose **Save changes** to keep your name, URL and access settings for this session. If a save fails, your edits stay in the form so you can correct them and retry. **Discard changes** restores the last save. Reloading resets this demo." }
  if (/access|join|invite|member/i.test(text)) return { kind: "answer", text: "**Invite only** means people need an invitation to access a project. **Anyone in the workspace** lets existing workspace members access it. This is the default access for new projects; choose an option and save your changes." }
  if (/url|address|slug/i.test(text)) return { kind: "answer", text: "Your workspace address starts with **kaayo.example/**. Use lowercase letters, numbers and hyphens for the last part, then choose **Save changes**. If the address is taken, choose another; your other edits will stay." }
  return { kind: "answer", text: "I can add a summary of your saved workspace settings, explain access options, or help with saving and your workspace URL. This demo uses scripted responses." }
}
